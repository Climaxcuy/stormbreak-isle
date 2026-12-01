// hud.js — one art style for HUD and world: storm grey, lightning violet,
// lantern amber. Drawn big and chunky so it reads at 768x480.
import { RECIPES, isNight, phaseName, dayCount } from './state.js';

export function drawHud(ctx, w, W, H) {
  const p = w.player;
  // top-left panel: health + hunger
  ctx.save();
  ctx.fillStyle = 'rgba(12,14,24,0.78)';
  roundRect(ctx, 14, 12, 314, 86, 10); ctx.fill();
  ctx.strokeStyle = '#6b6f8e'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#e8e6df'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left';
  ctx.fillText('STORMBREAK ISLE', 26, 34);
  bar(ctx, 26, 44, 180, 13, p.hp / 100, '#e5484d', '#3a1518', 'HP ' + Math.round(p.hp));
  bar(ctx, 26, 64, 180, 13, p.hunger / 100, '#f5a524', '#3a2a10', 'FOOD ' + Math.round(p.hunger));
  ctx.fillStyle = '#b9b4c9'; ctx.font = '12px monospace';
  ctx.fillText('DAY ' + dayCount(w) + '  ' + phaseName(w), 214, 52);
  ctx.fillText('STRIKES ' + w.strikes, 214, 70);
  ctx.fillText('CROWS ' + w.crowsBeaten, 214, 86);

  // top-right: objective
  ctx.fillStyle = 'rgba(12,14,24,0.78)';
  roundRect(ctx, W - 366, 12, 352, 52, 10); ctx.fill();
  ctx.strokeStyle = '#6b6f8e'; ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 12px monospace';
  ctx.fillText('SURVIVE 3 DAYS: ROD + SHELTER + LANTERN', W - 354, 32);
  ctx.fillStyle = '#cfcbe0'; ctx.font = '12px monospace';
  ctx.fillText('WASD move · E gather · C craft · F eat', W - 354, 52);

  // bottom-left: inventory
  ctx.fillStyle = 'rgba(12,14,24,0.78)';
  roundRect(ctx, 14, H - 66, 340, 52, 10); ctx.fill();
  ctx.strokeStyle = '#6b6f8e'; ctx.stroke();
  ctx.font = 'bold 14px monospace'; ctx.fillStyle = '#e8e6df';
  const inv = p.inv;
  ctx.fillText('WOOD ' + inv.wood + '   ORE ' + inv.ore + '   BERRY ' + inv.berry +
    '   ROD ' + inv.rod + '   LANTERN ' + inv.lantern, 26, H - 34);

  // bottom-right: craft menu
  if (w.craftOpen) {
    ctx.fillStyle = 'rgba(12,14,24,0.85)';
    roundRect(ctx, W - 354, H - 158, 340, 144, 10); ctx.fill();
    ctx.strokeStyle = '#8f7bd8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 14px monospace';
    ctx.fillText('CRAFT  [C]', W - 342, H - 132);
    RECIPES.forEach((r, i) => {
      const y = H - 108 + i * 34;
      const afford = Object.keys(r.cost).every(k => (inv[k] || 0) >= r.cost[k]);
      ctx.fillStyle = i === w.craftSel ? '#2c2350' : 'rgba(255,255,255,0.05)';
      roundRect(ctx, W - 344, y - 16, 320, 28, 6); ctx.fill();
      ctx.fillStyle = afford ? '#e8e6df' : '#8a86a0';
      ctx.font = 'bold 13px monospace';
      ctx.fillText((i === w.craftSel ? '> ' : '  ') + r.name + '  ' +
        Object.entries(r.cost).map(([k, v]) => k.toUpperCase() + ' ' + v).join(' '),
        W - 336, y + 3);
    });
  }

  // message line
  if (w.msgT > 0 || w.msg) {
    ctx.fillStyle = 'rgba(12,14,24,0.78)';
    const tw = ctx.measureText(w.msg).width + 24;
    roundRect(ctx, (W - tw) / 2, H - 108, tw, 30, 8); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
    ctx.fillText(w.msg, W / 2, H - 88);
    ctx.textAlign = 'left';
  }

  if (w.over) {
    ctx.fillStyle = 'rgba(8,8,16,0.72)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = w.won ? '#ffd166' : '#e5484d';
    ctx.font = 'bold 44px monospace'; ctx.textAlign = 'center';
    ctx.fillText(w.won ? 'STORMBREAK!' : 'THE STORM TOOK YOU', W / 2, H / 2 - 10);
    ctx.fillStyle = '#e8e6df'; ctx.font = '20px monospace';
    ctx.fillText('Day ' + w.day + ' · ' + w.strikes + ' strikes · ' + w.gathered + ' gathered · ' + w.crafted + ' crafted',
      W / 2, H / 2 + 30);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function bar(ctx, x, y, bw, bh, frac, fg, bg, label) {
  ctx.fillStyle = bg; roundRect(ctx, x, y, bw, bh, 4); ctx.fill();
  ctx.fillStyle = fg; if (frac > 0) { roundRect(ctx, x, y, bw * Math.max(0, Math.min(1, frac)), bh, 4); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px monospace';
  ctx.fillText(label, x + 6, y + 10);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Slanted rain, positions from the fixed clock so staged frames are identical.
export function drawRain(ctx, w, W, H, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(180,190,230,0.5)';
  ctx.lineWidth = 1.5;
  const n = isNight(w) ? 170 : 90;
  for (let i = 0; i < n; i++) {
    const sx = ((i * 97.3 + t * 620) % (W + 120)) - 60;
    const sy = ((i * 57.7 + t * 900) % (H + 60)) - 30;
    ctx.beginPath();
    ctx.moveTo(sx, sy); ctx.lineTo(sx - 9, sy + 17);
    ctx.stroke();
  }
  ctx.restore();
}

// Jagged lightning bolt from sky point to ground point.
export function drawBolt(ctx, x0, y0, x1, y1, seed) {
  ctx.save();
  ctx.strokeStyle = '#efe6ff'; ctx.lineWidth = 4;
  ctx.shadowColor = '#a78bfa'; ctx.shadowBlur = 22;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  const segs = 9;
  for (let i = 1; i < segs; i++) {
    const f = i / segs;
    const jx = (Math.sin(seed * 13.7 + i * 2.4) * 26) * (1 - f * 0.4);
    ctx.lineTo(x0 + (x1 - x0) * f + jx, y0 + (y1 - y0) * f);
  }
  ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.shadowBlur = 0;
  ctx.stroke();
  ctx.restore();
}
