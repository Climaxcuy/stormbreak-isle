// renderTop.js — 2D A: top-down island view. Camera follows the player;
// world drawn in storm grey/violet with amber lantern light.
import { ISLAND_R, isNight, phaseName } from './state.js';
import { drawRain, drawBolt, roundRect } from './hud.js';

export function renderTop(ctx, w, W, H) {
  const p = w.player;
  const camX = p.x - W / 2, camY = p.y - H / 2;
  const night = isNight(w);
  const t = w.t;

  // sky/sea background
  const sea = ctx.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, night ? '#070a18' : '#14213c');
  sea.addColorStop(1, night ? '#0d1124' : '#1e2f52');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);

  // waves around the island
  ctx.save();
  ctx.strokeStyle = night ? 'rgba(120,140,200,0.25)' : 'rgba(190,210,240,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const r = ISLAND_R + 26 + i * 26 + Math.sin(t * 0.8 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.arc(W / 2 - camX, H / 2 - camY, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  const ix = W / 2 - camX, iy = H / 2 - camY; // island centre on screen

  // island ground
  ctx.fillStyle = night ? '#1e2138' : '#4d5478';
  ctx.beginPath(); ctx.arc(ix, iy, ISLAND_R, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = night ? '#262a44' : '#5d6488';
  ctx.beginPath(); ctx.arc(ix, iy, ISLAND_R - 34, 0, Math.PI * 2); ctx.fill();
  // cliff rim
  ctx.strokeStyle = night ? '#454a68' : '#6d7390'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(ix, iy, ISLAND_R - 8, 0, Math.PI * 2); ctx.stroke();
  // grass tufts / rock speckles (seeded, fixed positions)
  ctx.fillStyle = night ? '#33374e' : '#565b74';
  for (let i = 0; i < 60; i++) {
    const a = i * 2.39996, r = ((i * 137.5) % ISLAND_R) * 0.92;
    const sx = ix + Math.cos(a) * r, sy = iy + Math.sin(a) * r * 0.9;
    ctx.fillRect(sx, sy, 7, 4);
  }

  const S = (x, y) => [x - camX, y - camY];

  // ore nodes — violet crystals
  for (const o of w.ores) {
    if (o.hp <= 0) continue;
    const [sx, sy] = S(o.x, o.y);
    ctx.fillStyle = '#7c5cff';
    ctx.beginPath(); ctx.moveTo(sx, sy - 22); ctx.lineTo(sx + 11, sy + 4); ctx.lineTo(sx - 11, sy + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b9a5ff';
    ctx.beginPath(); ctx.moveTo(sx - 4, sy - 14); ctx.lineTo(sx + 3, sy + 2); ctx.lineTo(sx - 8, sy + 2); ctx.closePath(); ctx.fill();
    if (o.hp === 1) { ctx.fillStyle = '#e8e6df'; ctx.font = 'bold 11px monospace'; ctx.fillText('ORE', sx - 12, sy + 18); }
  }
  // berry bushes
  for (const b of w.bushes) {
    if (b.hp <= 0) continue;
    const [sx, sy] = S(b.x, b.y);
    ctx.fillStyle = '#2c4a2e';
    ctx.beginPath(); ctx.arc(sx, sy, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5d7a';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(sx - 8 + i * 5, sy - 4 + (i % 2) * 8, 3, 0, Math.PI * 2); ctx.fill(); }
  }
  // stormwood trees — dark trunks, grey-violet canopy, swaying in wind
  for (const tr of w.trees) {
    if (tr.hp <= 0) continue;
    const [sx, sy] = S(tr.x, tr.y);
    const sway = Math.sin(t * 2 + tr.x * 0.05) * 4;
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + sway, sy - 30); ctx.stroke();
    ctx.fillStyle = tr.hp < 3 ? '#5a5470' : '#6e688c';
    ctx.beginPath(); ctx.arc(sx + sway, sy - 40, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8b85ad';
    ctx.beginPath(); ctx.arc(sx + sway - 8, sy - 48, 13, 0, Math.PI * 2); ctx.fill();
  }

  // shelter
  if (w.shelter) drawShelter(ctx, ...S(w.shelter.x, w.shelter.y), w.shelter.built, night);
  // lightning rods
  for (const r of w.rods) {
    const [sx, sy] = S(r.x, r.y);
    ctx.strokeStyle = '#c9c2d8'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 46); ctx.stroke();
    ctx.fillStyle = '#b388ff';
    ctx.beginPath(); ctx.arc(sx, sy - 50, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#efe6ff';
    ctx.beginPath(); ctx.arc(sx, sy - 50, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  // lanterns with warm glow
  for (const l of w.lanterns) {
    const [sx, sy] = S(l.x, l.y);
    const g = ctx.createRadialGradient(sx, sy - 18, 4, sx, sy - 18, 90);
    g.addColorStop(0, 'rgba(255,190,80,0.55)'); g.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - 18, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2f16'; ctx.fillRect(sx - 5, sy - 26, 10, 18);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(sx - 3, sy - 22, 6, 10);
  }

  // storm-crows
  for (const c of w.crows) {
    const [sx, sy] = S(c.x, c.y);
    const flap = Math.sin(c.flap) * 8;
    ctx.fillStyle = '#0c0c14';
    ctx.beginPath(); ctx.ellipse(sx, sy, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sx - 12, sy - 8 - flap, 16, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sx + 12, sy - 8 + flap, 16, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath(); ctx.arc(sx + 14, sy - 2, 3, 0, Math.PI * 2); ctx.fill();
  }

  // player — amber cloak, visible against the grey
  const [px, py] = S(p.x, p.y);
  if (p.hurtT > 0 && Math.floor(t * 12) % 2 === 0) { /* hurt blink */ } else {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(px, py + 16, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5a524';
    ctx.beginPath(); ctx.arc(px, py, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4a00';
    ctx.beginPath(); ctx.arc(px, py - 4, 10, Math.PI, 0); ctx.fill(); // hood
    ctx.fillStyle = '#ffe1a1';
    ctx.beginPath(); ctx.arc(px + p.facing * 4, py - 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2f16'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, py + 12); ctx.lineTo(px + p.facing * 12, py + 20); ctx.stroke();
  }
  // gather progress ring
  if (p.gatherTarget && p.gatherT > 0) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(px, py - 26, 18, -Math.PI / 2, -Math.PI / 2 + (p.gatherT / 1.1) * Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px monospace';
    ctx.fillText('GATHERING…', px - 42, py - 52);
  }

  // lightning strikes (bolt from sky to ground point)
  for (const s of w.strikesFx) {
    const [sx, sy] = S(s.x, s.y);
    drawBolt(ctx, sx + 40, sy - 260, sx, sy, s.x * 0.01);
    ctx.fillStyle = 'rgba(255,255,240,' + (s.ttl / s.max * 0.5) + ')';
    ctx.beginPath(); ctx.arc(sx, sy, 34 * (s.ttl / s.max) + 8, 0, Math.PI * 2); ctx.fill();
    if (s.rod) { ctx.fillStyle = '#b388ff'; ctx.font = 'bold 13px monospace'; ctx.fillText('ROD!', sx - 16, sy - 40); }
  }

  // night darkness + flash
  if (night) {
    ctx.fillStyle = 'rgba(5,6,18,0.52)'; ctx.fillRect(0, 0, W, H);
    // lantern light cuts the dark again on top
    for (const l of w.lanterns) {
      const [sx, sy] = S(l.x, l.y);
      const g = ctx.createRadialGradient(sx, sy - 18, 4, sx, sy - 18, 110);
      g.addColorStop(0, 'rgba(255,190,80,0.35)'); g.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - 18, 110, 0, Math.PI * 2); ctx.fill();
    }
  } else if (phaseName(w) === 'DUSK') {
    ctx.fillStyle = 'rgba(40,30,70,0.18)'; ctx.fillRect(0, 0, W, H);
  }
  if (w.flash > 0) {
    ctx.fillStyle = 'rgba(230,225,255,' + Math.min(0.4, w.flash) + ')';
    ctx.fillRect(0, 0, W, H);
  }

  drawRain(ctx, w, W, H, t);
}

function drawShelter(ctx, sx, sy, built, night) {
  ctx.save();
  ctx.translate(sx, sy);
  if (built < 1) {
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-34, 10); ctx.lineTo(-20, -30); ctx.moveTo(34, 10); ctx.lineTo(20, -30); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 12px monospace';
    ctx.fillText('SHELTER ' + Math.round(built * 100) + '%', -44, -40);
  } else {
    ctx.fillStyle = '#5d4630';
    ctx.beginPath(); ctx.moveTo(-40, 12); ctx.lineTo(-40, -18); ctx.lineTo(0, -44); ctx.lineTo(40, -18); ctx.lineTo(40, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2c1c';
    ctx.beginPath(); ctx.moveTo(-46, -14); ctx.lineTo(0, -52); ctx.lineTo(46, -14); ctx.lineTo(38, -10); ctx.lineTo(0, -40); ctx.lineTo(-38, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(-8, -8, 16, 20); // lit doorway
    ctx.fillStyle = '#e8e6df'; ctx.font = 'bold 12px monospace';
    ctx.fillText('SHELTER', -30, 30);
  }
  ctx.restore();
}
