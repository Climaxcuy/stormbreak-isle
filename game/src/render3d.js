// render3d.js — 3D A (island, oblique projector written here) and 3D B (cliff,
// low camera looking up the rock face). No library: the projector below is
// ours, fixed yaw, fixed scale, deterministic.
import { ISLAND_R, isNight, phaseName } from './state.js';
import { drawRain, drawBolt } from './hud.js';

function terrainH(x, y) {
  const r = Math.hypot(x, y);
  if (r > ISLAND_R) return -14;
  const dome = (1 - (r / ISLAND_R) * (r / ISLAND_R)) * 52;
  return dome + Math.sin(x * 0.02) * 5 + Math.cos(y * 0.025) * 5;
}

// Oblique projector: yaw rotates the island, z lifts the point.
function proj(x, y, z, W, H, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const xr = x * c - y * s;
  const yr = x * s + y * c;
  return [W / 2 + xr * 0.62, H * 0.62 + yr * 0.34 - z * 0.9, yr];
}

export function renderIsland3d(ctx, w, W, H) {
  const night = isNight(w);
  const t = w.t;
  const yaw = -0.65;
  // sky + sea
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (night) { sky.addColorStop(0, '#070912'); sky.addColorStop(1, '#1a1430'); }
  else { sky.addColorStop(0, '#39415c'); sky.addColorStop(1, '#232838'); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = night ? '#0c1226' : '#1d2f4d';
  ctx.fillRect(0, H * 0.72, W, H * 0.28);
  ctx.strokeStyle = night ? 'rgba(140,160,220,0.35)' : 'rgba(200,220,250,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 20) {
      const y = H * 0.74 + i * 22 + Math.sin(x * 0.02 + t * 2 + i) * 5;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // terrain grid, painter order by depth
  const cells = [];
  const N = 22, step = (ISLAND_R * 2) / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x0 = -ISLAND_R + i * step, y0 = -ISLAND_R + j * step;
    const cx = x0 + step / 2, cy = y0 + step / 2;
    if (Math.hypot(cx, cy) > ISLAND_R) continue;
    const [, , depth] = proj(cx, cy, 0, W, H, yaw);
    cells.push({ x0, y0, depth });
  }
  cells.sort((a, b) => b.depth - a.depth);
  for (const c of cells) {
    const pts = [
      proj(c.x0, c.y0, terrainH(c.x0, c.y0), W, H, yaw),
      proj(c.x0 + step, c.y0, terrainH(c.x0 + step, c.y0), W, H, yaw),
      proj(c.x0 + step, c.y0 + step, terrainH(c.x0 + step, c.y0 + step), W, H, yaw),
      proj(c.x0, c.y0 + step, terrainH(c.x0, c.y0 + step), W, H, yaw),
    ];
    const h = terrainH(c.x0 + step / 2, c.y0 + step / 2);
    const shade = Math.max(0, Math.min(1, 0.35 + h / 90));
    const r = Math.round((night ? 34 : 62) * shade + 14);
    const g = Math.round((night ? 38 : 66) * shade + 14);
    const b = Math.round((night ? 58 : 92) * shade + 20);
    ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < 4; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.closePath(); ctx.fill();
  }

  const items = [];
  const push = (x, y, z, kind, ref) => { const [, , d] = proj(x, y, z, W, H, yaw); items.push({ d, x, y, z, kind, ref }); };
  for (const tr of w.trees) if (tr.hp > 0) push(tr.x, tr.y, terrainH(tr.x, tr.y), 'tree', tr);
  for (const o of w.ores) if (o.hp > 0) push(o.x, o.y, terrainH(o.x, o.y), 'ore', o);
  for (const b of w.bushes) if (b.hp > 0) push(b.x, b.y, terrainH(b.x, b.y), 'bush', b);
  if (w.shelter) push(w.shelter.x, w.shelter.y, terrainH(w.shelter.x, w.shelter.y), 'shelter', w.shelter);
  for (const r of w.rods) push(r.x, r.y, terrainH(r.x, r.y), 'rod', r);
  for (const l of w.lanterns) push(l.x, l.y, terrainH(l.x, l.y), 'lantern', l);
  for (const c of w.crows) push(c.x, c.y, 60 + Math.sin(c.flap) * 8, 'crow', c);
  push(w.player.x, w.player.y, terrainH(w.player.x, w.player.y), 'player', w.player);
  items.sort((a, b) => b.d - a.d);

  for (const it of items) {
    const [sx, sy] = proj(it.x, it.y, it.z, W, H, yaw);
    if (it.kind === 'tree') {
      ctx.strokeStyle = '#241a12'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 34); ctx.stroke();
      ctx.fillStyle = '#6e688c';
      ctx.beginPath(); ctx.arc(sx, sy - 44, 20, 0, Math.PI * 2); ctx.fill();
    } else if (it.kind === 'ore') {
      ctx.fillStyle = '#7c5cff';
      ctx.beginPath(); ctx.moveTo(sx, sy - 20); ctx.lineTo(sx + 10, sy); ctx.lineTo(sx - 10, sy); ctx.closePath(); ctx.fill();
    } else if (it.kind === 'bush') {
      ctx.fillStyle = '#2c4a2e';
      ctx.beginPath(); ctx.arc(sx, sy - 6, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff5d7a';
      ctx.beginPath(); ctx.arc(sx - 4, sy - 8, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + 4, sy - 4, 3, 0, Math.PI * 2); ctx.fill();
    } else if (it.kind === 'shelter') {
      ctx.fillStyle = '#5d4630'; ctx.fillRect(sx - 34, sy - 44, 68, 44);
      ctx.fillStyle = '#3a2c1c';
      ctx.beginPath(); ctx.moveTo(sx - 40, sy - 42); ctx.lineTo(sx, sy - 70); ctx.lineTo(sx + 40, sy - 42); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.fillRect(sx - 7, sy - 22, 14, 22);
      ctx.fillStyle = '#e8e6df'; ctx.font = 'bold 12px monospace'; ctx.fillText('SHELTER', sx - 30, sy + 16);
    } else if (it.kind === 'rod') {
      ctx.strokeStyle = '#c9c2d8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 48); ctx.stroke();
      ctx.fillStyle = '#b388ff'; ctx.beginPath(); ctx.arc(sx, sy - 52, 7, 0, Math.PI * 2); ctx.fill();
    } else if (it.kind === 'lantern') {
      const g = ctx.createRadialGradient(sx, sy - 16, 3, sx, sy - 16, 70);
      g.addColorStop(0, 'rgba(255,190,80,0.5)'); g.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - 16, 70, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.fillRect(sx - 3, sy - 22, 6, 12);
    } else if (it.kind === 'crow') {
      ctx.fillStyle = '#0c0c14';
      ctx.beginPath(); ctx.ellipse(sx, sy, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(sx + 12, sy - 2, 3, 0, Math.PI * 2); ctx.fill();
    } else if (it.kind === 'player') {
      ctx.fillStyle = '#f5a524';
      ctx.beginPath(); ctx.arc(sx, sy - 14, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a4a00';
      ctx.beginPath(); ctx.arc(sx, sy - 18, 10, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffe1a1';
      ctx.beginPath(); ctx.arc(sx + 4, sy - 16, 4, 0, Math.PI * 2); ctx.fill();
      if (w.player.gatherTarget && w.player.gatherT > 0) {
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(sx, sy - 40, 18, -Math.PI / 2, -Math.PI / 2 + (w.player.gatherT / 1.1) * Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 13px monospace'; ctx.fillText('GATHERING…', sx - 44, sy - 66);
      }
    }
  }

  for (const s of w.strikesFx) {
    const [sx, sy] = proj(s.x, s.y, terrainH(s.x, s.y), W, H, yaw);
    drawBolt(ctx, sx + 40, sy - 240, sx, sy, s.x * 0.01);
  }
  if (night) { ctx.fillStyle = 'rgba(6,8,22,0.35)'; ctx.fillRect(0, 0, W, H); }
  else if (phaseName(w) === 'DUSK') { ctx.fillStyle = 'rgba(40,30,70,0.15)'; ctx.fillRect(0, 0, W, H); }
  if (w.flash > 0) { ctx.fillStyle = 'rgba(230,225,255,' + Math.min(0.4, w.flash) + ')'; ctx.fillRect(0, 0, W, H); }
  drawRain(ctx, w, W, H, w.t);
}

// 3D B: vertical cliff — camera low, looking up. World y becomes depth,
// world x spreads along the face, terrain height becomes cliff height.
export function renderCliff3d(ctx, w, W, H) {
  const night = isNight(w);
  const t = w.t;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (night) { sky.addColorStop(0, '#070912'); sky.addColorStop(1, '#241a3e'); }
  else { sky.addColorStop(0, '#39415c'); sky.addColorStop(1, '#4c4666'); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // sea
  ctx.fillStyle = night ? '#0c1226' : '#1d2f4d';
  ctx.fillRect(0, H - 90, W, 90);
  ctx.strokeStyle = 'rgba(200,220,250,0.45)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 20) {
      const y = H - 78 + i * 24 + Math.sin(x * 0.02 + t * 2 + i) * 5;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // cliff wall: vertical strata, perspective lean by world y (depth)
  const wallTop = 120;
  for (let i = 0; i < 9; i++) {
    const y0 = wallTop + i * ((H - 90 - wallTop) / 9);
    const shade = 0.75 + (i % 2) * 0.18;
    const r = Math.round((night ? 38 : 70) * shade), g = Math.round((night ? 42 : 74) * shade), b = Math.round((night ? 60 : 100) * shade);
    ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
    ctx.fillRect(0, y0, W, (H - 90 - wallTop) / 9 + 1);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, y0, W, 3);
  }
  // vertical cracks
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 10; i++) {
    const x = 90 + i * 125;
    ctx.beginPath(); ctx.moveTo(x, wallTop + 10);
    ctx.lineTo(x + ((i * 31) % 40) - 20, H - 100); ctx.stroke();
  }
  // ledges at three heights, with trees / ore / shelter / rod on them
  const ledges = [
    { y: 300, x0: 90, x1: 420, label: 'STORMWOOD LEDGE' },
    { y: 430, x0: 480, x1: 900, label: 'SHELTER LEDGE' },
    { y: 560, x0: 180, x1: 700, label: 'ORE LEDGE' },
  ];
  for (const L of ledges) {
    ctx.fillStyle = night ? '#3a3f58' : '#5d6280';
    ctx.fillRect(L.x0, L.y, L.x1 - L.x0, 16);
    ctx.fillStyle = '#b9b4c9'; ctx.font = 'bold 11px monospace';
    ctx.fillText(L.label, L.x0 + 8, L.y + 32);
  }
  // trees on top ledge
  for (let i = 0; i < 4; i++) {
    const tx = 130 + i * 90, ty = 300;
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + Math.sin(t * 2 + i) * 4, ty - 40); ctx.stroke();
    ctx.fillStyle = '#6e688c';
    ctx.beginPath(); ctx.arc(tx, ty - 50, 22, 0, Math.PI * 2); ctx.fill();
  }
  // shelter on middle ledge
  ctx.fillStyle = '#5d4630'; ctx.fillRect(600, 386, 120, 44);
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath(); ctx.moveTo(592, 388); ctx.lineTo(660, 348); ctx.lineTo(728, 388); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(652, 406, 16, 24);
  ctx.fillStyle = '#e8e6df'; ctx.font = 'bold 12px monospace'; ctx.fillText('SHELTER', 606, 452);
  // rod on middle ledge right
  ctx.strokeStyle = '#c9c2d8'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(860, 430); ctx.lineTo(860, 376); ctx.stroke();
  ctx.fillStyle = '#b388ff'; ctx.beginPath(); ctx.arc(860, 372, 8, 0, Math.PI * 2); ctx.fill();
  // ore on bottom ledge
  for (let i = 0; i < 3; i++) {
    const ox = 260 + i * 150;
    ctx.fillStyle = '#7c5cff';
    ctx.beginPath(); ctx.moveTo(ox, 542); ctx.lineTo(ox + 10, 560); ctx.lineTo(ox - 10, 560); ctx.closePath(); ctx.fill();
  }
  // lantern glow middle ledge
  const g = ctx.createRadialGradient(660, 410, 4, 660, 410, 110);
  g.addColorStop(0, 'rgba(255,190,80,0.5)'); g.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(660, 410, 110, 0, Math.PI * 2); ctx.fill();

  // player on middle ledge
  const px = 560, py = 430;
  ctx.fillStyle = '#f5a524';
  ctx.beginPath(); ctx.arc(px, py - 20, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a00';
  ctx.beginPath(); ctx.arc(px, py - 26, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffe1a1';
  ctx.beginPath(); ctx.arc(px + 4, py - 22, 4, 0, Math.PI * 2); ctx.fill();
  if (w.player.gatherTarget && w.player.gatherT > 0) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(px, py - 46, 18, -Math.PI / 2, -Math.PI / 2 + (w.player.gatherT / 1.1) * Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px monospace'; ctx.fillText('GATHERING…', px - 46, py - 72);
  }
  // crows wheeling in front of the wall
  for (const c of w.crows) {
    const cx = W / 2 + Math.max(-500, Math.min(500, (c.x - w.player.x) * 0.9));
    const cy = 330 + Math.sin(c.flap) * 16;
    const flap = Math.sin(c.flap) * 9;
    ctx.fillStyle = '#0c0c14';
    ctx.beginPath(); ctx.ellipse(cx, cy, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 13, cy - 8 - flap, 16, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 13, cy - 8 + flap, 16, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(cx + 14, cy - 2, 3, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of w.strikesFx) {
    const sx = W / 2 + Math.max(-500, Math.min(500, (s.x - w.player.x) * 0.9));
    drawBolt(ctx, sx + 30, 0, sx, 300, s.x * 0.01);
  }
  if (night) { ctx.fillStyle = 'rgba(6,8,22,0.35)'; ctx.fillRect(0, 0, W, H); }
  else if (phaseName(w) === 'DUSK') { ctx.fillStyle = 'rgba(40,30,70,0.15)'; ctx.fillRect(0, 0, W, H); }
  if (w.flash > 0) { ctx.fillStyle = 'rgba(230,225,255,' + Math.min(0.4, w.flash) + ')'; ctx.fillRect(0, 0, W, H); }
  drawRain(ctx, w, W, H, w.t);
}
