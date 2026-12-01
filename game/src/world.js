// BAMBOO HOLLOW - world.js
// Simulation: movement, gathering, crafting, the eat-or-plant choice for
// bamboo shoots, razorback boar AI, monsoon rain and the rising river.
'use strict';
window.BH = window.BH || {};

BH.say = function (s, text, dur) { s.msg = text; s.msgT = dur || 2.6; };
BH.floater = function (s, x, y, text, color) {
  s.floaters.push({ x: x, y: y, text: text, color: color || '#ffe9a8', t: 0 });
};

BH.nearestNode = function (s, maxD) {
  const p = s.player;
  let best = null, bd = maxD;
  for (const n of s.nodes) {
    if (n.taken) continue;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bd) { bd = d; best = n; }
  }
  // bamboo clumps yield poles once you own the stone axe (or slowly by hand)
  if (!best) {
    for (const c of s.clumps) {
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      if (d < bd) { bd = d; best = { type: 'poleBamboo', x: c.x, y: c.y, clump: c, amount: 2, taken: false }; }
    }
  }
  return best;
};

BH.nearestStructure = function (s, kind, maxD) {
  const p = s.player; let best = null, bd = maxD;
  for (const st of s.structures) {
    if (kind && st.kind !== kind) continue;
    const d = Math.hypot(st.x - p.x, st.y - p.y);
    if (d < bd) { bd = d; best = st; }
  }
  return best;
};

BH.canAfford = function (s, recipe) {
  for (const k in recipe.cost) if ((s.player.inv[k] || 0) < recipe.cost[k]) return false;
  return true;
};

BH.craft = function (s, recipe) {
  const p = s.player;
  if (!BH.canAfford(s, recipe)) { BH.audio.error(); BH.say(s, 'Not enough materials for ' + recipe.name); return; }
  if (recipe.id === 'axe' && p.hasAxe) { BH.say(s, 'You already carry a Stone Axe'); return; }
  if (recipe.id === 'shelter' && BH.nearestStructure(s, 'shelter', 99999)) { BH.say(s, 'Shelter already built'); return; }
  if (recipe.id === 'barrel' && BH.nearestStructure(s, 'barrel', 99999)) { BH.say(s, 'Rain Barrel already built'); return; }
  if (recipe.id === 'raft' && BH.nearestStructure(s, 'raft', 99999)) { BH.say(s, 'Raft already built'); return; }
  for (const k in recipe.cost) p.inv[k] -= recipe.cost[k];
  BH.audio.craftChime();
  if (recipe.id === 'axe') { p.hasAxe = true; BH.say(s, 'Crafted: Stone Axe — bamboo falls fast now'); }
  else if (recipe.id === 'tonic') { p.tonic += 1; BH.say(s, 'Brewed: Ginger Tonic (press 1 to drink)'); }
  else {
    const spot = { kind: recipe.id, x: p.x + p.face * 44, y: p.y + 26, hp: 60, water: 0 };
    if (recipe.id === 'raft') {
      const cx = BH.riverCenterX(s.variant, p.y);
      spot.x = cx; spot.y = p.y;
    }
    s.structures.push(spot);
    BH.say(s, 'Built: ' + recipe.name);
    BH.floater(s, spot.x, spot.y - 30, recipe.name, '#b8f0c0');
  }
};

BH.doGather = function (s, node) {
  const p = s.player;
  if (node.type === 'poleBamboo') {
    p.inv.pole += node.amount;
    BH.audio.chop();
    BH.floater(s, node.x, node.y - 60, '+' + node.amount + ' bamboo pole', '#d8f7b0');
    // the clump thins: remove two stalks, regrow later via saplings
    node.clump.stalks.splice(0, Math.min(2, node.clump.stalks.length));
    if (node.clump.stalks.length === 0) {
      s.clumps.splice(s.clumps.indexOf(node.clump), 1);
      s.nodes.push({ type: 'shoot', x: node.x, y: node.y + 10, amount: 1, taken: false, bob: 1 });
    }
    return;
  }
  node.taken = true;
  if (node.type === 'shoot') { p.inv.shoot += 1; BH.floater(s, node.x, node.y - 24, '+1 bamboo shoot', '#ffe9a8'); }
  if (node.type === 'stone') { p.inv.stone += node.amount; BH.floater(s, node.x, node.y - 24, '+' + node.amount + ' river stone', '#e8e8e8'); }
  if (node.type === 'ginger') { p.inv.ginger += node.amount; BH.floater(s, node.x, node.y - 24, '+' + node.amount + ' wild ginger', '#ffb27a'); }
  if (node.type === 'vine') { p.inv.vine += node.amount; BH.floater(s, node.x, node.y - 24, '+' + node.amount + ' vine', '#a8e6a0'); }
  BH.audio.gatherClick();
};

BH.eatShoot = function (s) {
  const p = s.player;
  if (p.inv.shoot <= 0) { BH.say(s, 'No bamboo shoots to eat'); return; }
  p.inv.shoot -= 1; p.hunger = Math.min(100, p.hunger + 20);
  BH.audio.eat(); BH.say(s, 'Ate a bamboo shoot (+20 hunger). Plant one instead and it becomes a grove.');
};

BH.plantShoot = function (s) {
  const p = s.player;
  if (p.inv.shoot <= 0) { BH.say(s, 'No bamboo shoots to plant'); return; }
  p.inv.shoot -= 1;
  s.saplings.push({ x: p.x + p.face * 30, y: p.y + 14, t: 0, growTime: 24 });
  BH.audio.plant(); BH.say(s, 'Planted a shoot — a new bamboo clump will rise here.');
};

BH.drinkTonic = function (s) {
  const p = s.player;
  if (p.tonic <= 0) { BH.say(s, 'No Ginger Tonic carried'); return; }
  p.tonic -= 1; p.hp = Math.min(100, p.hp + 30);
  BH.audio.drink(); BH.say(s, 'Ginger Tonic: +30 health');
};

function fenceBlocks(s, x, y) {
  for (const st of s.structures) {
    if (st.kind === 'fence' && Math.abs(x - st.x) < 52 && Math.abs(y - st.y) < 16) return true;
    if (st.kind === 'shelter' && Math.hypot(x - st.x, y - st.y) < 40) return true;
  }
  return false;
}

BH.update = function (s, input, dt) {
  if (s.over) return;
  const p = s.player;
  s.time += dt;

  // --- day / night cycle --------------------------------------------
  const prevPhase = s.phase;
  s.phase += dt / BH.DAY_LENGTH;
  if (s.phase >= 1) {
    s.phase -= 1; s.day += 1;
    BH.audio.dayChime();
    if (s.day > BH.DAYS_TO_SURVIVE) { s.won = true; s.over = true; BH.say(s, 'You survived the monsoon!', 6); }
    else BH.say(s, 'Day ' + s.day + ' of ' + BH.DAYS_TO_SURVIVE + ' — the hollow wakes', 3.5);
  }
  const night = BH.isNight(s);
  if (prevPhase < 0.52 && s.phase >= 0.52) BH.say(s, 'Night falls. Boars grow bold and the river rises…', 3.5);

  // --- monsoon rain & flood ------------------------------------------
  s.raining = night ? (s.rng.chance(0.995) || s.raining && s.rng.chance(0.9)) : s.rng.chance(0.002);
  if (night && s.phase > 0.6) s.raining = true;             // monsoon nights always rain
  const floodTarget = (night && s.raining) ? Math.min(1, 0.35 + (s.phase - 0.52) * 1.6) : 0;
  s.flood += (floodTarget - s.flood) * Math.min(1, dt * 0.25);

  // --- player movement -------------------------------------------------
  const speedBase = 175;
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const ml = Math.hypot(mx, my) || 1;
  const hw = BH.riverHalfWidth(s.variant) + s.flood * 95;
  p.inWater = BH.riverDist(s.variant, p.x, p.y) < hw;
  const onRaft = BH.nearestStructure(s, 'raft', 60);
  const speed = speedBase * (p.inWater && !onRaft ? 0.45 : 1);
  p.vx = (mx / ml) * speed * (mx || my ? 1 : 0);
  p.vy = (my / ml) * speed * (mx || my ? 1 : 0);
  if (mx) p.face = mx > 0 ? 1 : -1;
  p.x = Math.max(30, Math.min(BH.WORLD_W - 30, p.x + p.vx * dt));
  p.y = Math.max(30, Math.min(BH.WORLD_H - 30, p.y + p.vy * dt));

  // --- survival meters ---------------------------------------------------
  p.hunger = Math.max(0, p.hunger - dt * (night ? 0.55 : 0.42));
  if (p.hunger <= 0) p.hp -= dt * 2.2;
  if (p.inWater && !onRaft) {
    p.wet += dt;
    if (night) { p.hp -= dt * 1.6; if (s.rng.chance(dt * 0.4)) BH.audio.splash(); }
  } else p.wet = Math.max(0, p.wet - dt * 2);
  const nearShelter = BH.nearestStructure(s, 'shelter', 90);
  if (nearShelter && p.hunger > 30) p.hp = Math.min(100, p.hp + dt * 1.1);
  for (const st of s.structures) if (st.kind === 'barrel' && s.raining) st.water = Math.min(5, st.water + dt * 0.25);
  if (p.hp <= 0) { p.hp = 0; s.over = true; s.won = false; BH.say(s, 'The hollow claims another survivor…', 6); }

  // --- gathering -----------------------------------------------------------
  const target = BH.nearestNode(s, 52);
  s.gatherTarget = target;
  if (input.gather && target && !s.craftOpen) {
    const need = target.type === 'poleBamboo' ? (p.hasAxe ? 0.55 : 1.4) : 0.6;
    s.gatherProg += dt / need;
    if (s.gatherProg >= 1) { BH.doGather(s, target); s.gatherProg = 0; }
  } else s.gatherProg = Math.max(0, s.gatherProg - dt * 3);

  // --- saplings grow -------------------------------------------------------
  for (let i = s.saplings.length - 1; i >= 0; i--) {
    const sp = s.saplings[i]; sp.t += dt;
    if (sp.t >= sp.growTime) {
      s.saplings.splice(i, 1);
      const stalks = [];
      for (let k = 0; k < 5; k++) stalks.push({ dx: s.rng.range(-22, 22), dy: s.rng.range(-10, 10), h: s.rng.range(80, 120), w: s.rng.range(7, 10), lean: s.rng.range(-0.05, 0.05), shade: s.rng.range(-12, 12) });
      s.clumps.push({ x: sp.x, y: sp.y, stalks: stalks, sway: s.rng.range(0, 6.28) });
      BH.floater(s, sp.x, sp.y - 60, 'New bamboo grove!', '#b8f0c0');
    }
  }

  // --- boars -----------------------------------------------------------------
  for (const b of s.boars) {
    if (b.hp <= 0) continue;
    b.flash = Math.max(0, b.flash - dt * 5);
    b.t -= dt; b.gruntT -= dt;
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    const aggroR = night ? 400 : 265;
    if (b.gruntT <= 0) { b.gruntT = s.rng.range(4, 9); if (d < 520) BH.audio.boarGrunt(); }
    if (b.state === 'wander') {
      if (b.t <= 0) { b.t = s.rng.range(1.5, 3.5); b.dir = s.rng.range(0, 6.28); }
      b.vx = Math.cos(b.dir) * 42; b.vy = Math.sin(b.dir) * 42;
      if (d < aggroR && !nearShelter) { b.state = 'stalk'; }
    } else if (b.state === 'stalk') {
      const a = Math.atan2(p.y - b.y, p.x - b.x);
      b.vx = Math.cos(a) * 95; b.vy = Math.sin(a) * 95;
      if (d < (night ? 230 : 180)) { b.state = 'windup'; b.t = 0.45; BH.audio.boarGrunt(); }
      else if (d > aggroR + 90) b.state = 'wander';
    } else if (b.state === 'windup') {
      b.vx = 0; b.vy = 0;
      if (b.t <= 0) {
        b.state = 'charge'; b.t = 0.85;
        const a = Math.atan2(p.y - b.y, p.x - b.x);
        b.vx = Math.cos(a) * 430; b.vy = Math.sin(a) * 430;
        BH.audio.boarCharge();
      }
    } else if (b.state === 'charge') {
      if (b.t <= 0) { b.state = 'wander'; b.t = 1.2; }
      if (d < 34 && !s.over) {
        p.hp -= 13; s.hitFlash = 1; s.shake = 0.35;
        p.x += b.vx * 0.09; p.y += b.vy * 0.09;
        BH.audio.hit();
        BH.say(s, 'Razorback hit! Build a Bamboo Fence to block charges.');
        b.state = 'wander'; b.t = 1.6;
        if (p.hp <= 0) { p.hp = 0; s.over = true; s.won = false; }
      }
    }
    const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
    if (!fenceBlocks(s, nx, ny) || b.state !== 'charge') { b.x = nx; b.y = ny; }
    else { b.state = 'wander'; b.t = 1.4; b.flash = 1; BH.audio.chop(); }
    b.x = Math.max(26, Math.min(BH.WORLD_W - 26, b.x));
    b.y = Math.max(26, Math.min(BH.WORLD_H - 26, b.y));
  }

  // --- axe fightback: click/space near a boar pokes it ----------------------
  if (input.attack) {
    input.attack = false;
    for (const b of s.boars) {
      if (b.hp > 0 && Math.hypot(p.x - b.x, p.y - b.y) < 62) {
        b.hp -= p.hasAxe ? 22 : 7; b.flash = 1;
        b.x += (b.x - p.x) * 0.25; b.y += (b.y - p.y) * 0.25;
        BH.audio.chop();
        if (b.hp <= 0) { p.inv.ginger += 1; BH.say(s, 'Boar driven off! It dropped wild ginger.'); BH.floater(s, b.x, b.y - 26, 'Boar repelled!', '#ffb27a'); }
      }
    }
  }

  // --- floaters, messages, camera --------------------------------------------
  for (let i = s.floaters.length - 1; i >= 0; i--) { const f = s.floaters[i]; f.t += dt; f.y -= dt * 26; if (f.t > 1.3) s.floaters.splice(i, 1); }
  s.msgT = Math.max(0, s.msgT - dt);
  s.hitFlash = Math.max(0, s.hitFlash - dt * 2.2);
  s.shake = Math.max(0, s.shake - dt);
  s.cam.x = Math.max(0, Math.min(BH.WORLD_W - 1280, p.x - 640));
  s.cam.y = Math.max(0, Math.min(BH.WORLD_H - 720, p.y - 360));
};
