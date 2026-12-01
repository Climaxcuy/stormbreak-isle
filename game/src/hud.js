// BAMBOO HOLLOW - hud.js
// Heads-up display: health & hunger bars, day counter, inventory strip,
// contextual prompts, crafting menu, messages, end screens.
'use strict';
window.BH = window.BH || {};

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(10,20,14,0.72)';
  ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0.005) { ctx.beginPath(); ctx.roundRect(x, y, Math.max(6, w * frac), h, 4); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(label + '  ' + value, x + 6, y + h - 3.5);
}

const ITEM_LABEL = { shoot: 'Shoot', pole: 'Pole', stone: 'Stone', ginger: 'Ginger', vine: 'Vine' };
const ITEM_COLOR = { shoot: '#ffe9a8', pole: '#d8f7b0', stone: '#dfe3e6', ginger: '#ffb27a', vine: '#a8e6a0' };

BH.drawHud = function (ctx, s, W, H) {
  const p = s.player;
  // vitals
  bar(ctx, 18, 16, 218, 17, p.hp / 100, p.hp > 30 ? '#e2543e' : '#ff2d1e', 'HEALTH', Math.ceil(p.hp));
  bar(ctx, 18, 44, 218, 17, p.hunger / 100, '#e8a33d', 'HUNGER', Math.ceil(p.hunger));
  if (p.tonic > 0) {
    ctx.fillStyle = 'rgba(10,20,14,0.72)';
    ctx.beginPath(); ctx.roundRect(15, 70, 150, 22, 7); ctx.fill();
    ctx.fillStyle = '#ffb27a'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('Ginger Tonic x' + p.tonic + '  [1]', 22, 85);
  }
  // day / phase / flood badge
  const night = BH.isNight(s);
  ctx.fillStyle = 'rgba(10,20,14,0.72)';
  ctx.beginPath(); ctx.roundRect(W - 252, 13, 234, 50, 9); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'right';
  ctx.fillText('DAY ' + Math.min(s.day, BH.DAYS_TO_SURVIVE) + ' / ' + BH.DAYS_TO_SURVIVE, W - 28, 35);
  ctx.fillStyle = night ? '#9fc2ff' : '#fff3c4'; ctx.font = 'bold 12px system-ui';
  ctx.fillText((night ? 'Night' : BH.phaseName(s)) + (s.raining ? ' · Monsoon rain' : '') + (s.flood > 0.25 ? ' · RIVER RISING' : ''), W - 28, 54);
  // title chip
  ctx.fillStyle = 'rgba(10,20,14,0.55)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 118, 12, 236, 26, 8); ctx.fill();
  ctx.fillStyle = '#eaffea'; ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('B A M B O O   H O L L O W', W / 2, 30);

  // inventory strip
  const keys = ['shoot', 'pole', 'stone', 'ginger', 'vine'];
  const iw = 92, ih = 44, ix = 18, iy = H - ih - 16;
  ctx.fillStyle = 'rgba(10,20,14,0.72)';
  ctx.beginPath(); ctx.roundRect(ix - 6, iy - 20, keys.length * iw + 12, ih + 26, 9); ctx.fill();
  ctx.fillStyle = '#cfe8cf'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', ix + 2, iy - 7);
  keys.forEach(function (k, i) {
    const x = ix + i * iw;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.roundRect(x, iy, iw - 8, ih, 7); ctx.fill();
    ctx.fillStyle = ITEM_COLOR[k]; ctx.font = 'bold 17px system-ui';
    ctx.fillText(String(p.inv[k]), x + 9, iy + 21);
    ctx.fillStyle = '#e6f2e6'; ctx.font = '11px system-ui';
    ctx.fillText(ITEM_LABEL[k], x + 9, iy + 37);
  });
  if (p.hasAxe) {
    ctx.fillStyle = '#dfe3e6'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'right';
    ctx.fillText('STONE AXE equipped', W - 20, H - 22);
  }

  // contextual prompt
  ctx.textAlign = 'center';
  if (!s.craftOpen && !s.over) {
    let prompt = '';
    if (s.gatherTarget) prompt = 'Hold E — gather ' + (s.gatherTarget.type === 'poleBamboo' ? 'bamboo pole' : s.gatherTarget.type);
    const barrel = BH.nearestStructure(s, 'barrel', 56);
    if (barrel && barrel.water > 0.5) prompt = 'F — drink rainwater (+health)';
    if (prompt) {
      ctx.fillStyle = 'rgba(10,20,14,0.78)';
      const wdt = ctx.measureText(prompt).width + 30;
      ctx.font = 'bold 14px system-ui';
      const w2 = ctx.measureText(prompt).width + 34;
      ctx.beginPath(); ctx.roundRect(W / 2 - w2 / 2, H - 118, w2, 28, 8); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(prompt, W / 2, H - 99);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '12px system-ui';
    ctx.fillText('WASD move · E gather · R eat shoot · Q plant shoot · C craft · Space poke boar', W / 2, H - 8 - 62);
  }

  // message toast
  if (s.msgT > 0 && s.msg) {
    ctx.font = 'bold 15px system-ui';
    const w2 = ctx.measureText(s.msg).width + 36;
    ctx.fillStyle = 'rgba(10,20,14,0.82)';
    ctx.beginPath(); ctx.roundRect(W / 2 - w2 / 2, 52, w2, 30, 9); ctx.fill();
    ctx.fillStyle = '#fff7dd'; ctx.textAlign = 'center';
    ctx.fillText(s.msg, W / 2, 72);
  }

  // hit flash
  if (s.hitFlash > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
    g.addColorStop(0, 'rgba(255,30,10,0)');
    g.addColorStop(1, 'rgba(255,30,10,' + (0.5 * s.hitFlash) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (p.inWater && BH.isNight(s)) {
    ctx.fillStyle = 'rgba(70,150,210,0.16)'; ctx.fillRect(0, 0, W, H);
  }

  if (s.craftOpen) BH.drawCraft(ctx, s, W, H);
  if (s.over) {
    ctx.fillStyle = 'rgba(4,10,8,0.72)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.won ? '#b8f0c0' : '#ff9a86';
    ctx.font = 'bold 44px system-ui';
    ctx.fillText(s.won ? 'YOU SURVIVED THE MONSOON' : 'THE HOLLOW PREVAILS', W / 2, H / 2 - 18);
    ctx.fillStyle = '#fff'; ctx.font = '17px system-ui';
    ctx.fillText(s.won ? 'Six days in Bamboo Hollow — the river spares you.' : 'You fell on day ' + s.day + '. The bamboo keeps growing.', W / 2, H / 2 + 20);
    ctx.font = '13px system-ui'; ctx.fillStyle = '#cfe8cf';
    ctx.fillText('Reload the page to play again', W / 2, H / 2 + 48);
  }
};

BH.drawCraft = function (ctx, s, W, H) {
  const pw = 430, ph = 356, px = W - pw - 22, py = 84;
  ctx.fillStyle = 'rgba(12,24,16,0.94)';
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 12); ctx.fill();
  ctx.strokeStyle = '#8fce6e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 12); ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('CRAFTING — bamboo & stone', px + 18, py + 30);
  ctx.fillStyle = '#cfe8cf'; ctx.font = '12px system-ui';
  ctx.fillText('Up/Down choose · Enter build · C close', px + 18, py + 50);
  BH.RECIPES.forEach(function (r, i) {
    const y = py + 68 + i * 46;
    const sel = i === s.craftSel;
    const afford = BH.canAfford(s, r);
    ctx.fillStyle = sel ? 'rgba(143,206,110,0.25)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(px + 12, y, pw - 24, 40, 8); ctx.fill();
    ctx.fillStyle = afford ? '#ffffff' : '#9aa79a'; ctx.font = 'bold 14px system-ui';
    ctx.fillText((sel ? '▶ ' : '  ') + r.name, px + 22, y + 17);
    ctx.font = '11.5px system-ui'; ctx.fillStyle = afford ? '#ffe9a8' : '#c96f5a';
    const cost = Object.keys(r.cost).map(function (k) { return ITEM_LABEL[k] + ' ' + (s.player.inv[k] || 0) + '/' + r.cost[k]; }).join(' · ');
    ctx.fillText(cost + '   — ' + r.desc, px + 22, y + 33);
  });
};
