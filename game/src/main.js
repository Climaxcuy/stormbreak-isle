// BAMBOO HOLLOW - main.js
// Boot, fixed-timestep 60 Hz loop, and deterministic scene setups used
// for the store screenshots (?scene=cover|night|craft|threat).
'use strict';
window.BH = window.BH || {};

(function () {
  const params = new URLSearchParams(location.search);
  // Duel verdict (internal A/B test): variant B won 9-7 — the diagonal
  // river reads instantly, the sparser grove keeps every HUD element and
  // actor legible, and its cover frame compresses smaller. B is default.
  const variant = (params.get('variant') || 'B').toUpperCase() === 'A' ? 'A' : 'B';
  const scene = params.get('scene') || '';
  if (scene) {
    const help = document.getElementById('help');
    if (help) help.style.display = 'none';
    document.body.style.alignItems = 'flex-start';
  }
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  const s = BH.createState(variant);
  const input = BH.createInput(s);

  function placeStructures() {
    s.structures.push({ kind: 'shelter', x: s.player.x + 96, y: s.player.y - 58, hp: 60, water: 0 });
    s.structures.push({ kind: 'fence', x: s.player.x - 92, y: s.player.y + 66, hp: 60, water: 0 });
    s.structures.push({ kind: 'barrel', x: s.player.x + 128, y: s.player.y + 44, hp: 60, water: 3 });
  }
  function aimCamera() {
    s.cam.x = Math.max(0, Math.min(BH.WORLD_W - W, s.player.x - 640));
    s.cam.y = Math.max(0, Math.min(BH.WORLD_H - H, s.player.y - 360));
  }

  if (scene === 'cover') {
    s.phase = 0.2; s.day = 2;
    placeStructures();
    const shoot = { type: 'shoot', x: s.player.x + 34, y: s.player.y + 14, amount: 1, taken: false, bob: 1 };
    s.nodes.push(shoot);
    s.gatherTarget = shoot; s.gatherProg = 0.55;
    s.boars[0].x = s.player.x + 330; s.boars[0].y = s.player.y - 120; s.boars[0].state = 'stalk';
    s.msg = ''; s.msgT = 0;
    aimCamera();
  } else if (scene === 'night') {
    s.phase = 0.7; s.day = 3; s.raining = true; s.flood = 0.5;
    placeStructures();
    s.boars[0].x = s.player.x + 250; s.boars[0].y = s.player.y + 90; s.boars[0].state = 'stalk';
    s.boars[1].x = s.player.x - 300; s.boars[1].y = s.player.y - 160; s.boars[1].state = 'wander';
    s.player.hp = 78; s.player.hunger = 57;
    aimCamera();
  } else if (scene === 'craft') {
    s.phase = 0.3; s.day = 2;
    s.structures.push({ kind: 'fence', x: s.player.x - 80, y: s.player.y + 70, hp: 60, water: 0 });
    s.structures.push({ kind: 'barrel', x: s.player.x + 120, y: s.player.y + 52, hp: 60, water: 2 });
    s.player.inv = { shoot: 3, pole: 7, stone: 3, ginger: 2, vine: 3 };
    s.player.hasAxe = true;
    s.craftOpen = true; s.craftSel = 1;
    aimCamera();
  } else if (scene === 'threat') {
    s.phase = 0.68; s.day = 4; s.raining = true; s.flood = 0.85;
    placeStructures();
    const b = s.boars[0];
    b.x = s.player.x + 185; b.y = s.player.y - 64;
    b.vx = -430; b.vy = 120; b.state = 'charge'; b.t = 0.8;
    // clear the charge lane so the boar reads at full size, mid-rush
    s.clumps = s.clumps.filter(function (c) {
      return Math.hypot(c.x - b.x, c.y - b.y) > 105 && Math.hypot(c.x - s.player.x, c.y - s.player.y) > 60;
    });
    s.player.hp = 62; s.player.hunger = 44; s.hitFlash = 0.45;
    s.msg = 'Razorback charge! The river is flooding!'; s.msgT = 99;
    aimCamera();
  }

  const STEP = 1 / 60;
  let acc = 0, last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    while (acc >= STEP) {
      if (scene) { s.time += STEP; /* frozen diorama: visuals only */ }
      else BH.update(s, input, STEP);
      acc -= STEP;
    }
    if (scene) aimCamera();
    BH.render(ctx, s, W, H);
    BH.drawHud(ctx, s, W, H);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
