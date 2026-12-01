// BAMBOO HOLLOW - render.js
// Hand-drawn canvas 2D art: segmented bamboo stalks, a clear river that
// swells at night, monsoon rain, fireflies, razorback boars. Jade/emerald
// palette with bamboo cream and boar orange accents.
'use strict';
window.BH = window.BH || {};

function lerp(a, b, t) { return a + (b - a) * t; }
function mixc(c1, c2, t) {
  return [Math.round(lerp(c1[0], c2[0], t)), Math.round(lerp(c1[1], c2[1], t)), Math.round(lerp(c1[2], c2[2], t))];
}
function css(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : a) + ')'; }

// 0 at deep day, 1 at deep night
BH.nightAmount = function (s) {
  if (s.phase < 0.44) return 0;
  if (s.phase < 0.58) return (s.phase - 0.44) / 0.14;
  if (s.phase < 0.9) return 1;
  if (s.phase < 1) return 1 - (s.phase - 0.9) / 0.1 * 0.4;
  return 0.6;
};

function drawGround(ctx, s, W, H) {
  const n = BH.nightAmount(s);
  const top = mixc([86, 148, 92], [16, 34, 44], n);
  const bot = mixc([58, 116, 70], [10, 24, 34], n);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, css(top)); g.addColorStop(1, css(bot));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // meadow mottling, deterministic from world coords
  ctx.save();
  for (let i = 0; i < 130; i++) {
    const wx = BH.hash01(i * 3 + 11) * BH.WORLD_W, wy = BH.hash01(i * 7 + 5) * BH.WORLD_H;
    const x = wx - s.cam.x, y = wy - s.cam.y;
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
    ctx.fillStyle = css(mixc([70, 132, 78], [14, 30, 40], n), 0.5);
    ctx.beginPath(); ctx.ellipse(x, y, 22 + BH.hash01(i) * 30, 10 + BH.hash01(i + 40) * 12, BH.hash01(i + 9) * 3, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  // morning mist bands
  if (s.phase > 0.02 && s.phase < 0.3) {
    ctx.fillStyle = 'rgba(240,248,235,0.05)';
    for (let i = 0; i < 4; i++) {
      const y = ((BH.hash01(i * 13) * 700 + s.time * 6 * (i % 2 ? 1 : -1)) % (H + 120)) - 60;
      ctx.fillRect(0, y, W, 34);
    }
  }
}

function drawRiver(ctx, s, W, H) {
  const n = BH.nightAmount(s);
  const hwBase = BH.riverHalfWidth(s.variant);
  const hw = hwBase + s.flood * 95;
  ctx.save();
  ctx.beginPath();
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const wy = (BH.WORLD_H / steps) * i;
    const cx = BH.riverCenterX(s.variant, wy) - s.cam.x;
    const sy = wy - s.cam.y;
    if (i === 0) ctx.moveTo(cx - hw, sy); else ctx.lineTo(cx - hw, sy);
  }
  for (let i = steps; i >= 0; i--) {
    const wy = (BH.WORLD_H / steps) * i;
    const cx = BH.riverCenterX(s.variant, wy) - s.cam.x;
    ctx.lineTo(cx + hw, wy - s.cam.y);
  }
  ctx.closePath();
  const deep = mixc([64, 140, 178], [18, 44, 84], n);
  const shal = mixc([120, 196, 220], [40, 84, 130], n);
  ctx.fillStyle = css(deep); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = css(shal, 0.55);
  for (let i = 0; i <= steps; i++) {
    const wy = (BH.WORLD_H / steps) * i;
    const cx = BH.riverCenterX(s.variant, wy) - s.cam.x;
    ctx.fillRect(cx - hw * 0.45, wy - s.cam.y, hw * 0.9, 16);
  }
  // current streaks
  ctx.strokeStyle = 'rgba(230,250,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wy = ((BH.hash01(i * 31) * BH.WORLD_H + s.time * 60) % BH.WORLD_H);
    const cx = BH.riverCenterX(s.variant, wy) - s.cam.x + (BH.hash01(i * 7) - 0.5) * hw * 1.2;
    const sy = wy - s.cam.y;
    ctx.beginPath(); ctx.moveTo(cx, sy); ctx.lineTo(cx + 4, sy + 22); ctx.stroke();
  }
  ctx.restore();
  // banks
  ctx.strokeStyle = css(mixc([196, 178, 138], [70, 66, 52], n), 0.8);
  ctx.lineWidth = 7; ctx.stroke();
  // flood sheen spilling over the banks
  if (s.flood > 0.05) {
    ctx.strokeStyle = 'rgba(120,190,225,' + (0.35 * s.flood) + ')';
    ctx.lineWidth = 7 + s.flood * 60; ctx.stroke();
  }
  ctx.restore();
}

function drawNode(ctx, s, nd) {
  const x = nd.x - s.cam.x, y = nd.y - s.cam.y;
  const bob = Math.sin(s.time * 2 + nd.bob) * 2;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 6, 14, 5, 0, 0, 6.29); ctx.fill();
  if (nd.type === 'shoot') {
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(-6, 6); ctx.quadraticCurveTo(0, -16 + bob, 5, -20 + bob); ctx.quadraticCurveTo(7, -4, 6, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7fae56';
    ctx.beginPath(); ctx.ellipse(6, -14 + bob, 8, 3.4, -0.6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#b8a678'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(5, -3); ctx.stroke();
  } else if (nd.type === 'stone') {
    ctx.fillStyle = '#9aa0a4';
    ctx.beginPath(); ctx.ellipse(0, 2, 13, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c3c9cd';
    ctx.beginPath(); ctx.ellipse(-3, -1, 7, 4.4, -0.3, 0, 6.29); ctx.fill();
  } else if (nd.type === 'ginger') {
    ctx.strokeStyle = '#4d8a44'; ctx.lineWidth = 2.4;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(i * 7, -4, i * 10, -10 + bob * 0.4); ctx.stroke(); }
    ctx.fillStyle = '#ff8c42';
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * 9, -11 + bob * 0.4, 4.2, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = '#ffc46b';
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * 9, -11 + bob * 0.4, 1.8, 0, 6.29); ctx.fill(); }
  } else if (nd.type === 'vine') {
    ctx.strokeStyle = '#5d9b4e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12, 6); ctx.quadraticCurveTo(-4, -8 + bob, 4, 2); ctx.quadraticCurveTo(10, 8, 13, -4 + bob); ctx.stroke();
    ctx.fillStyle = '#79bd63';
    ctx.beginPath(); ctx.ellipse(-6, -2, 6, 3, 0.6, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, 0, 6, 3, -0.5, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawClump(ctx, s, c) {
  const x = c.x - s.cam.x, y = c.y - s.cam.y;
  const n = BH.nightAmount(s);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 8, 40, 11, 0, 0, 6.29); ctx.fill();
  const sway = Math.sin(s.time * 0.9 + c.sway) * 2.2;
  for (const st of c.stalks) {
    const segs = 4;
    const segH = st.h / segs;
    const leanX = st.lean * st.h + sway * (st.h / 110);
    for (let i = 0; i < segs; i++) {
      const y0 = -i * segH, y1 = -(i + 1) * segH + 2;
      const x0 = st.dx + leanX * (i / segs), x1 = st.dx + leanX * ((i + 1) / segs);
      const base = mixc([96, 168, 92], [26, 52, 44], n);
      base[0] += st.shade; base[1] += st.shade;
      ctx.strokeStyle = css(base);
      ctx.lineWidth = st.w - i * 0.7;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      // node ring (ruas) - the signature bamboo joint
      ctx.strokeStyle = css(mixc([232, 220, 192], [90, 88, 70], n));
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x1 - st.w / 2, y1); ctx.lineTo(x1 + st.w / 2, y1); ctx.stroke();
    }
    // leaf spray at the tip
    const tx = st.dx + leanX, ty = -st.h;
    ctx.strokeStyle = css(mixc([110, 190, 100], [30, 62, 48], n)); ctx.lineWidth = 2.4;
    for (let l = -2; l <= 2; l++) {
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + l * 7, ty - 7, tx + l * 12, ty + 2 + Math.abs(l) * 2); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawStructure(ctx, s, st) {
  const x = st.x - s.cam.x, y = st.y - s.cam.y;
  const n = BH.nightAmount(s);
  const pole = css(mixc([196, 178, 138], [84, 78, 60], n));
  const poleD = css(mixc([160, 142, 104], [64, 58, 44], n));
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 10, 42, 10, 0, 0, 6.29); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = pole;
  if (st.kind === 'shelter') {
    ctx.beginPath(); ctx.moveTo(-34, 8); ctx.lineTo(-30, -34); ctx.moveTo(34, 8); ctx.lineTo(30, -34); ctx.stroke();
    ctx.fillStyle = css(mixc([88, 150, 84], [24, 48, 40], n));
    ctx.beginPath(); ctx.moveTo(-46, -30); ctx.lineTo(0, -58); ctx.lineTo(46, -30); ctx.lineTo(34, -22); ctx.lineTo(0, -44); ctx.lineTo(-34, -22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = css(mixc([60, 44, 30], [20, 16, 12], n));
    ctx.fillRect(-11, -22, 22, 30);
    ctx.strokeStyle = poleD; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-44 + i * 4, -29 + i * 5); ctx.lineTo(44 - i * 22, -29 + i * 5); ctx.stroke(); }
    if (n > 0.25) { // warm lamplight from the doorway at night
      const g = ctx.createRadialGradient(0, -8, 2, 0, -8, 52);
      g.addColorStop(0, 'rgba(255,196,90,0.5)'); g.addColorStop(1, 'rgba(255,196,90,0)');
      ctx.fillStyle = g; ctx.fillRect(-52, -60, 104, 104);
    }
  } else if (st.kind === 'fence') {
    ctx.beginPath();
    ctx.moveTo(-48, 6); ctx.lineTo(-48, -26); ctx.moveTo(0, 6); ctx.lineTo(0, -28); ctx.moveTo(48, 6); ctx.lineTo(48, -26);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-52, -18); ctx.lineTo(52, -18); ctx.moveTo(-52, -6); ctx.lineTo(52, -6); ctx.stroke();
  } else if (st.kind === 'barrel') {
    ctx.fillStyle = pole;
    ctx.fillRect(-16, -26, 32, 34);
    ctx.fillStyle = poleD; ctx.fillRect(-16, -18, 32, 4); ctx.fillRect(-16, -4, 32, 4);
    ctx.fillStyle = st.water > 0.2 ? '#5fb6dd' : '#7a6a4e';
    ctx.beginPath(); ctx.ellipse(0, -26, 16, 5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
    if (st.water > 0.2) ctx.fillText('F: drink', 0, -36);
  } else if (st.kind === 'raft') {
    ctx.fillStyle = pole;
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 13 - 5, -8, 10, 30);
    ctx.strokeStyle = poleD; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.moveTo(-34, 14); ctx.lineTo(34, 14); ctx.stroke();
    ctx.strokeStyle = pole; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 8); ctx.lineTo(30, -30); ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, s) {
  const p = s.player;
  const x = p.x - s.cam.x, y = p.y - s.cam.y;
  const moving = Math.abs(p.vx) + Math.abs(p.vy) > 4;
  const bob = moving ? Math.sin(s.time * 11) * 2.4 : Math.sin(s.time * 2.2) * 0.8;
  ctx.save(); ctx.translate(x, y + bob * 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 14 - bob * 0.3, 15, 5, 0, 0, 6.29); ctx.fill();
  // legs
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 4.4;
  const lp = moving ? Math.sin(s.time * 11) * 6 : 0;
  ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(-4 + lp, 14); ctx.moveTo(3, 4); ctx.lineTo(4 - lp, 14); ctx.stroke();
  // body - cream tunic with jade sash
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath(); ctx.roundRect(-9, -12, 18, 18, 5); ctx.fill();
  ctx.fillStyle = '#3f8a52'; ctx.fillRect(-9, -3, 18, 4.6);
  // head + bamboo-leaf hat
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath(); ctx.arc(0, -19, 7.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#79bd63';
  ctx.beginPath(); ctx.ellipse(0, -25, 13, 4.6, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -27, 5, 3.4, 0, 0, 6.29); ctx.fill();
  // arm toward facing; axe when owned
  ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(p.face * 6, -8); ctx.lineTo(p.face * 13, -3 + (s.gatherProg > 0 ? Math.sin(s.time * 14) * 3 : 0)); ctx.stroke();
  if (p.hasAxe) {
    ctx.strokeStyle = '#a8875a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.face * 13, -4); ctx.lineTo(p.face * 19, -12); ctx.stroke();
    ctx.fillStyle = '#9aa0a4';
    ctx.beginPath(); ctx.arc(p.face * 20, -13, 4.6, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawBoar(ctx, s, b) {
  const x = b.x - s.cam.x, y = b.y - s.cam.y;
  const dir = b.vx >= 0 ? 1 : -1;
  const charging = b.state === 'charge';
  const windup = b.state === 'windup';
  ctx.save(); ctx.translate(x, y);
  if (windup) ctx.translate(Math.sin(s.time * 40) * 1.6, 0);
  ctx.scale(dir, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 13, 26, 6, 0, 0, 6.29); ctx.fill();
  // legs
  ctx.strokeStyle = '#6e3f16'; ctx.lineWidth = 4;
  const lp = charging ? Math.sin(s.time * 26) * 7 : Math.sin(s.time * 7) * 3;
  ctx.beginPath();
  ctx.moveTo(-13, 6); ctx.lineTo(-14 + lp, 14); ctx.moveTo(13, 6); ctx.lineTo(14 - lp, 14);
  ctx.moveTo(-6, 7); ctx.lineTo(-6 - lp, 14); ctx.moveTo(7, 7); ctx.lineTo(7 + lp, 14);
  ctx.stroke();
  // body - burnt orange razorback with a dark bristle ridge
  ctx.fillStyle = b.flash > 0.3 ? '#e88a4a' : '#b5651d';
  ctx.beginPath(); ctx.ellipse(0, -2, 26, 14, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7a4413';
  ctx.beginPath(); ctx.ellipse(-2, -13, 20, 5.4, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#5e340d'; ctx.lineWidth = 2;
  for (let i = -3; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 6, -17); ctx.lineTo(i * 6 + 2, -22); ctx.stroke(); }
  // head + snout + tusks
  ctx.fillStyle = b.flash > 0.3 ? '#e88a4a' : '#c06f24';
  ctx.beginPath(); ctx.ellipse(22, -4, 11, 9, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a4d18';
  ctx.beginPath(); ctx.ellipse(31, -2, 5.4, 4.4, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#f4ead2'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(28, 2); ctx.quadraticCurveTo(33, 4, 34, -1); ctx.stroke();
  ctx.fillStyle = '#2b1a08';
  ctx.beginPath(); ctx.arc(19, -8, 2.1, 0, 6.29); ctx.fill();
  if (charging || windup) { // angry eye + warning mark
    ctx.fillStyle = '#ffdf4d';
    ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('!', 4, -30);
  }
  ctx.restore();
}

function drawRain(ctx, s, W, H) {
  if (!s.raining) return;
  ctx.strokeStyle = 'rgba(190,225,245,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = (BH.hash01(i * 17) * (W + 80) + s.time * 130) % (W + 80) - 40;
    const y = (BH.hash01(i * 29) * (H + 60) + s.time * 640) % (H + 60) - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 13);
  }
  ctx.stroke();
}

function drawFireflies(ctx, s, W, H) {
  const n = BH.nightAmount(s);
  if (n < 0.4) return;
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const wx = BH.hash01(i * 41) * BH.WORLD_W, wy = BH.hash01(i * 53) * BH.WORLD_H;
    const x = wx - s.cam.x + Math.sin(s.time * 0.7 + i) * 14;
    const y = wy - s.cam.y + Math.cos(s.time * 0.9 + i * 2) * 10;
    if (x < 0 || y < 0 || x > W || y > H) continue;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(s.time * 1.4 + i * 1.7));
    ctx.fillStyle = 'rgba(255,240,150,' + (0.75 * tw * n) + ')';
    ctx.beginPath(); ctx.arc(x, y, 2.1, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,150,' + (0.16 * tw * n) + ')';
    ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

BH.render = function (ctx, s, W, H) {
  ctx.save();
  if (s.shake > 0) ctx.translate((BH.hash01(s.time * 91) - 0.5) * 9 * s.shake, (BH.hash01(s.time * 57) - 0.5) * 9 * s.shake);
  drawGround(ctx, s, W, H);
  drawRiver(ctx, s, W, H);
  for (const nd of s.nodes) if (!nd.taken) drawNode(ctx, s, nd);
  // saplings
  for (const sp of s.saplings) {
    const x = sp.x - s.cam.x, y = sp.y - s.cam.y;
    const hgt = 8 + (sp.t / sp.growTime) * 30;
    ctx.strokeStyle = '#7fae56'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - hgt); ctx.stroke();
    ctx.fillStyle = '#8fce6e';
    ctx.beginPath(); ctx.ellipse(x + 5, y - hgt, 7, 3, -0.5, 0, 6.29); ctx.fill();
  }
  // depth-sorted actors
  const items = [];
  for (const c of s.clumps) items.push({ y: c.y, f: function () { drawClump(ctx, s, c); } });
  for (const st of s.structures) items.push({ y: st.y, f: function () { drawStructure(ctx, s, st); } });
  for (const b of s.boars) if (b.hp > 0) items.push({ y: b.y, f: function () { drawBoar(ctx, s, b); } });
  items.push({ y: s.player.y, f: function () { drawPlayer(ctx, s); } });
  items.sort(function (a, b) { return a.y - b.y; });
  for (const it of items) it.f();
  // gather ring on target
  if (s.gatherTarget && !s.craftOpen) {
    const t = s.gatherTarget;
    const x = t.x - s.cam.x, y = t.y - s.cam.y;
    ctx.strokeStyle = 'rgba(255,233,168,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 6, 22, 8, 0, 0, 6.29); ctx.stroke();
    if (s.gatherProg > 0) {
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y - 16, 13, -1.57, -1.57 + s.gatherProg * 6.29); ctx.stroke();
    }
  }
  drawRain(ctx, s, W, H);
  // night darkness + light pools
  const n = BH.nightAmount(s);
  if (n > 0.02) {
    ctx.fillStyle = 'rgba(6,12,40,' + (0.52 * n) + ')';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const px = s.player.x - s.cam.x, py = s.player.y - s.cam.y;
    let g = ctx.createRadialGradient(px, py, 8, px, py, 150);
    g.addColorStop(0, 'rgba(255,220,150,' + (0.20 * n) + ')'); g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g; ctx.fillRect(px - 150, py - 150, 300, 300);
    for (const st of s.structures) {
      if (st.kind !== 'shelter') continue;
      const sx = st.x - s.cam.x, sy = st.y - s.cam.y;
      g = ctx.createRadialGradient(sx, sy, 6, sx, sy, 120);
      g.addColorStop(0, 'rgba(255,190,90,' + (0.26 * n) + ')'); g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g; ctx.fillRect(sx - 120, sy - 120, 240, 240);
    }
    ctx.restore();
  }
  drawFireflies(ctx, s, W, H);
  // floaters
  ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
  for (const f of s.floaters) {
    ctx.fillStyle = f.color;
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.3);
    ctx.fillText(f.text, f.x - s.cam.x, f.y - s.cam.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
};
