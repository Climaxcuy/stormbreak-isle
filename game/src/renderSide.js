// renderSide.js — 2D B: side-view cliff. Same world, same state, seen from the
// sea: layered cliff face, ledges, rain slanting past the rock.
import { ISLAND_R, isNight, phaseName } from './state.js';
import { drawRain, drawBolt } from './hud.js';

export function renderSide(ctx, w, W, H) {
  const p = w.player;
  const night = isNight(w);
  const t = w.t;

  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (night) { sky.addColorStop(0, '#070912'); sky.addColorStop(1, '#1a1430'); }
  else { sky.addColorStop(0, '#3a4158'); sky.addColorStop(0.6, '#5c5470'); sky.addColorStop(1, '#2a2f45'); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // sea at the bottom, waves hitting the cliff
  ctx.fillStyle = night ? '#0c1226' : '#1d2f4d';
  ctx.fillRect(0, H - 110, W, 110);
  ctx.strokeStyle = night ? 'rgba(140,160,220,0.4)' : 'rgba(200,220,250,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = H - 96 + Math.sin(x * 0.03 + t * 2.4 + i * 1.3) * 7 + i * 18;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // white spray where waves hit the cliff base
  ctx.fillStyle = 'rgba(220,230,255,0.55)';
  for (let i = 0; i < 8; i++) {
    const sx = 180 + i * 110 + Math.sin(t * 3 + i) * 14;
    ctx.beginPath(); ctx.arc(sx, H - 104 - ((i * 29) % 26), 5 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }

  // cliff face: layered rock from left, player ledge centre
  const baseY = H - 110;
  ctx.fillStyle = night ? '#262a3e' : '#454a63';
  ctx.beginPath();
  ctx.moveTo(0, 180); ctx.lineTo(240, 150); ctx.lineTo(430, 210); ctx.lineTo(640, 170);
  ctx.lineTo(860, 230); ctx.lineTo(1080, 180); ctx.lineTo(W, 220);
  ctx.lineTo(W, baseY); ctx.lineTo(0, baseY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = night ? '#2f3349' : '#515672';
  ctx.beginPath();
  ctx.moveTo(0, 300); ctx.lineTo(300, 270); ctx.lineTo(620, 330); ctx.lineTo(940, 290); ctx.lineTo(W, 340);
  ctx.lineTo(W, baseY); ctx.lineTo(0, baseY); ctx.closePath(); ctx.fill();
  // ledges
  ctx.fillStyle = night ? '#3a3f58' : '#5d6280';
  ctx.fillRect(120, 300, 260, 16); ctx.fillRect(760, 250, 300, 16); ctx.fillRect(480, 420, 320, 16);

  // stormwood trees on the clifftop (fixed seeded spots)
  for (let i = 0; i < 7; i++) {
    const tx = 60 + i * 180 + ((i * 53) % 40);
    const ty = 190 + ((i * 37) % 40);
    const sway = Math.sin(t * 2 + i) * 4;
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(tx, ty + 30); ctx.lineTo(tx + sway, ty - 18); ctx.stroke();
    ctx.fillStyle = '#6e688c';
    ctx.beginPath(); ctx.arc(tx + sway, ty - 28, 22, 0, Math.PI * 2); ctx.fill();
  }
  // ore crystals embedded in the cliff
  for (let i = 0; i < 5; i++) {
    const ox = 200 + i * 210, oy = 380 + (i % 2) * 60;
    ctx.fillStyle = '#7c5cff';
    ctx.beginPath(); ctx.moveTo(ox, oy - 18); ctx.lineTo(ox + 9, oy + 4); ctx.lineTo(ox - 9, oy + 4); ctx.closePath(); ctx.fill();
  }
  // shelter on the middle ledge (right of the player, no overlap)
  ctx.fillStyle = '#5d4630';
  ctx.fillRect(700, 356, 120, 64);
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath(); ctx.moveTo(690, 358); ctx.lineTo(760, 312); ctx.lineTo(830, 358); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(752, 384, 16, 36);
  ctx.fillStyle = '#e8e6df'; ctx.font = 'bold 12px monospace'; ctx.fillText('SHELTER', 708, 448);
  // lightning rod on the right ledge
  ctx.strokeStyle = '#c9c2d8'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(880, 250); ctx.lineTo(880, 196); ctx.stroke();
  ctx.fillStyle = '#b388ff'; ctx.beginPath(); ctx.arc(880, 192, 8, 0, Math.PI * 2); ctx.fill();
  // lantern glow on the ledge
  const g = ctx.createRadialGradient(760, 400, 4, 760, 400, 120);
  g.addColorStop(0, 'rgba(255,190,80,0.5)'); g.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(760, 400, 120, 0, Math.PI * 2); ctx.fill();

  // player standing on the centre ledge (world x maps to screen x)
  const px = W / 2 + Math.max(-420, Math.min(420, p.x * 0.9));
  const py = 420 - 52;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(px, py + 52, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f5a524';
  ctx.beginPath(); ctx.arc(px, py + 18, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a00';
  ctx.beginPath(); ctx.arc(px, py + 12, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffe1a1';
  ctx.beginPath(); ctx.arc(px + p.facing * 4, py + 16, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2f16'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px, py + 32); ctx.lineTo(px + p.facing * 14, py + 46); ctx.stroke();
  if (p.gatherTarget && p.gatherT > 0) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(px, py - 8, 20, -Math.PI / 2, -Math.PI / 2 + (p.gatherT / 1.1) * Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px monospace'; ctx.fillText('GATHERING…', px - 46, py - 34);
  }

  // storm-crows flying across the cliff face
  for (const c of w.crows) {
    const cx = W / 2 + Math.max(-560, Math.min(560, (c.x - p.x) * 0.9));
    const cy = 300 + Math.sin(c.flap) * 14 - ((c.y - p.y) * 0.2);
    const flap = Math.sin(c.flap) * 9;
    ctx.fillStyle = '#0c0c14';
    ctx.beginPath(); ctx.ellipse(cx, cy, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 13, cy - 8 - flap, 16, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 13, cy - 8 + flap, 16, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(cx + 14, cy - 2, 3, 0, Math.PI * 2); ctx.fill();
  }

  // lightning over the cliff
  for (const s of w.strikesFx) {
    const sx = W / 2 + Math.max(-560, Math.min(560, (s.x - p.x) * 0.9));
    drawBolt(ctx, sx + 30, 0, sx, 330, s.x * 0.01);
    ctx.fillStyle = 'rgba(255,255,240,' + (s.ttl / s.max * 0.4) + ')';
    ctx.beginPath(); ctx.arc(sx, 330, 30, 0, Math.PI * 2); ctx.fill();
  }
  if (night) { ctx.fillStyle = 'rgba(6,8,22,0.35)'; ctx.fillRect(0, 0, W, H); }
  else if (phaseName(w) === 'DUSK') { ctx.fillStyle = 'rgba(40,30,70,0.15)'; ctx.fillRect(0, 0, W, H); }
  if (w.flash > 0) { ctx.fillStyle = 'rgba(230,225,255,' + Math.min(0.4, w.flash) + ')'; ctx.fillRect(0, 0, W, H); }
  drawRain(ctx, w, W, H, w.t);
}
