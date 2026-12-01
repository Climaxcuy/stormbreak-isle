// state.js — world + simulation for Stormbreak Isle. Pure logic, no DOM.
// One island, one day/night storm cycle, one gather->craft chain, one threat set.
import { makeRng, range } from './rng.js';

export const DAY_LEN = 120;          // seconds per full day/night cycle
export const ISLAND_R = 430;         // island radius in world units
export const SEED = 1337;

export const RECIPES = [
  { id: 'rod',     name: 'LIGHTNING ROD',  cost: { wood: 3, ore: 2 }, desc: 'Draws strikes away from you' },
  { id: 'shelter', name: 'STORM SHELTER', cost: { wood: 5, ore: 2 }, desc: 'Heal at night, safe from crows' },
  { id: 'lantern', name: 'STORM LANTERN', cost: { wood: 2, ore: 1 }, desc: 'Light that pushes the dark back' },
];

function scatter(rng, n, minR, maxR) {
  const pts = [];
  let guard = 0;
  while (pts.length < n && guard++ < 400) {
    const a = rng() * Math.PI * 2;
    const r = range(rng, minR, maxR);
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (Math.hypot(x - 120, y + 40) < 70) continue; // keep shelter clearing free
    if (pts.some(p => Math.hypot(p.x - x, p.y - y) < 55)) continue;
    pts.push({ x, y });
  }
  return pts;
}

export function createWorld(seed = SEED) {
  const rng = makeRng(seed);
  const trees = scatter(rng, 14, 60, 390).map(p => ({ ...p, hp: 3, kind: 'tree' }));
  const ores = scatter(rng, 8, 80, 380).map(p => ({ ...p, hp: 2, kind: 'ore' }));
  const bushes = scatter(rng, 8, 60, 360).map(p => ({ ...p, hp: 2, kind: 'bush' }));
  return {
    seed, rng,
    t: 0, day: 1, strikes: 0, gathered: 0, crafted: 0, crowsBeaten: 0,
    player: { x: -40, y: 60, hp: 100, hunger: 100, facing: 1, moving: false,
              inv: { wood: 0, ore: 0, berry: 0, rod: 0, lantern: 0 },
              gatherT: 0, gatherTarget: null, hurtT: 0, eatT: 0 },
    trees, ores, bushes,
    rods: [], lanterns: [], shelter: null,           // built structures
    crows: [], strikesFx: [], flash: 0, msg: 'Gather stormwood. Build before night.',
    msgT: 0, craftSel: 0, craftOpen: false, over: false, won: false,
    nextStrike: 6, nextCrow: 9999, crowCd: 0,
  };
}

export function isNight(w) { return (w.t % DAY_LEN) / DAY_LEN > 0.55; }
export function phaseName(w) {
  const p = (w.t % DAY_LEN) / DAY_LEN;
  if (p < 0.5) return 'DAYTIME';
  if (p < 0.6) return 'DUSK';
  if (p < 0.85) return 'STORM NIGHT';
  return 'DAWN';
}
export function dayCount(w) { return Math.floor(w.t / DAY_LEN) + 1; }

export function nearestNode(w, kind, maxD) {
  const list = kind === 'tree' ? w.trees : kind === 'ore' ? w.ores : w.bushes;
  let best = null, bd = maxD;
  for (const n of list) {
    if (n.hp <= 0) continue;
    const d = Math.hypot(n.x - w.player.x, n.y - w.player.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function say(w, m) { w.msg = m; w.msgT = 5; }

function spawnLightning(w) {
  const r = w.rng;
  const near = range(r, 0, 1) < 0.7;
  const cx = near ? w.player.x + range(r, -160, 160) : range(r, -350, 350);
  const cy = near ? w.player.y + range(r, -160, 160) : range(r, -350, 350);
  // A built lightning rod pulls the strike to itself.
  let tx = cx, ty = cy, hitRod = null;
  for (const rod of w.rods) {
    if (Math.hypot(rod.x - cx, rod.y - cy) < 150) { tx = rod.x; ty = rod.y; hitRod = rod; break; }
  }
  w.strikesFx.push({ x: tx, y: ty, ttl: 0.55, max: 0.55, rod: !!hitRod });
  w.flash = 0.5; w.strikes++;
  const dp = Math.hypot(tx - w.player.x, ty - w.player.y);
  if (!hitRod && dp < 55) {
    w.player.hp = Math.max(0, w.player.hp - 14);
    w.player.hurtT = 0.8;
    say(w, 'LIGHTNING HIT YOU! -14 HP — build a rod!');
  } else if (hitRod) {
    say(w, 'Rod caught the strike! The isle holds.');
  }
}

function spawnCrow(w) {
  const r = w.rng;
  const a = r() * Math.PI * 2;
  w.crows.push({ x: w.player.x + Math.cos(a) * 420, y: w.player.y + Math.sin(a) * 420,
                 hp: 2, hitCd: 0, flap: r() * 6 });
}

export function tryCraft(w) {
  const rec = RECIPES[w.craftSel];
  const inv = w.player.inv;
  for (const k of Object.keys(rec.cost)) if ((inv[k] || 0) < rec.cost[k]) {
    say(w, 'Not enough for ' + rec.name + ' — gather more.');
    return false;
  }
  for (const k of Object.keys(rec.cost)) inv[k] -= rec.cost[k];
  const p = w.player;
  if (rec.id === 'rod') {
    const a = w.rng() * Math.PI * 2;
    w.rods.push({ x: p.x + Math.cos(a) * 70, y: p.y + Math.sin(a) * 70 });
    inv.rod++;
  } else if (rec.id === 'shelter') {
    w.shelter = { x: 120, y: -40, built: 0.6 };
    inv.rod = Math.max(0, inv.rod);
  } else {
    w.lanterns.push({ x: p.x + 26, y: p.y + 10 });
    inv.lantern++;
  }
  w.crafted++;
  say(w, 'Crafted ' + rec.name + '! (' + w.crafted + ' built)');
  return true;
}

export function eatBerry(w) {
  const p = w.player;
  if (p.inv.berry <= 0) { say(w, 'No stormberries — gather from bushes.'); return; }
  p.inv.berry--; p.hunger = Math.min(100, p.hunger + 22); p.eatT = 0.6;
  say(w, 'Ate a stormberry. +22 hunger.');
}

export function tick(w, dt, input) {
  if (w.over) return;
  const p = w.player;
  w.t += dt;
  w.day = dayCount(w);
  if (w.msgT > 0) w.msgT -= dt;
  if (w.flash > 0) w.flash -= dt;
  if (p.hurtT > 0) p.hurtT -= dt;
  if (p.eatT > 0) p.eatT -= dt;

  // --- movement (fixed step, clamped) ---
  const sp = 165;
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (mx || my) {
    const l = Math.hypot(mx, my); mx /= l; my /= l;
    p.x += mx * sp * dt; p.y += my * sp * dt;
    p.facing = mx !== 0 ? Math.sign(mx) : p.facing;
    p.moving = true;
  } else p.moving = false;
  const d0 = Math.hypot(p.x, p.y);
  if (d0 > ISLAND_R - 24) { p.x *= (ISLAND_R - 24) / d0; p.y *= (ISLAND_R - 24) / d0; }

  // --- survival drains ---
  p.hunger = Math.max(0, p.hunger - dt * 0.55);
  if (p.hunger <= 0) p.hp = Math.max(0, p.hp - dt * 2.5);
  if (w.shelter && Math.hypot(p.x - w.shelter.x, p.y - w.shelter.y) < 70) {
    if (isNight(w)) p.hp = Math.min(100, p.hp + dt * 3);
  }
  if (p.hp <= 0) { w.over = true; say(w, 'The storm took you. Day ' + w.day + '.'); return; }
  if (w.day >= 3 && w.shelter && w.rods.length >= 1 && w.lanterns.length >= 1) {
    w.over = true; w.won = true;
    say(w, 'STORMBREAK! You outlasted 3 days of storm.');
  }

  // --- gathering ---
  const target = nearestNode(w, 'tree', 52) || nearestNode(w, 'ore', 52) || nearestNode(w, 'bush', 52);
  if (input.gather && target) {
    if (p.gatherTarget !== target) { p.gatherTarget = target; p.gatherT = 0; }
    p.gatherT += dt;
    if (p.gatherT >= 1.1) {
      p.gatherT = 0; target.hp--; w.gathered++;
      if (target.kind === 'tree') { p.inv.wood++; say(w, 'Stormwood +1 (' + p.inv.wood + ')'); }
      if (target.kind === 'ore') { p.inv.ore++; say(w, 'Lightning-ore +1 (' + p.inv.ore + ')'); }
      if (target.kind === 'bush') { p.inv.berry += 2; say(w, 'Stormberries +2'); }
    }
  } else { p.gatherT = 0; p.gatherTarget = null; }

  // --- lightning schedule ---
  w.nextStrike -= dt;
  if (w.nextStrike <= 0) {
    spawnLightning(w);
    w.nextStrike = isNight(w) ? range(w.rng, 2.0, 3.5) : range(w.rng, 6, 10);
  }
  for (const s of w.strikesFx) s.ttl -= dt;
  w.strikesFx = w.strikesFx.filter(s => s.ttl > 0);

  // --- storm-crows at night ---
  if (isNight(w)) {
    w.nextCrow -= dt;
    if (w.nextCrow <= 0 && w.crows.length < 3) { spawnCrow(w); w.nextCrow = range(w.rng, 9, 15); }
  }
  if (w.crowCd > 0) w.crowCd -= dt;
  for (const c of w.crows) {
    c.flap += dt * 9;
    const d = Math.hypot(p.x - c.x, p.y - c.y);
    if (d > 26) { c.x += (p.x - c.x) / d * 95 * dt; c.y += (p.y - c.y) / d * 95 * dt; }
    if (d < 34 && w.crowCd <= 0) {
      p.hp = Math.max(0, p.hp - 7); p.hurtT = 0.7; w.crowCd = 1.1;
      say(w, 'Storm-crow raked you! -7 HP');
    }
    if (c.hitCd > 0) c.hitCd -= dt;
  }
  if (input.attack) {
    for (const c of w.crows) {
      if (Math.hypot(p.x - c.x, p.y - c.y) < 62 && c.hitCd <= 0) {
        c.hp--; c.hitCd = 0.5;
        c.x += (c.x - p.x) * 0.6; c.y += (c.y - p.y) * 0.6;
        if (c.hp <= 0) { w.crowsBeaten++; say(w, 'Crow driven off! (' + w.crowsBeaten + ')'); }
      }
    }
    w.crows = w.crows.filter(c => c.hp > 0);
  }

  // --- shelter slowly finishes ---
  if (w.shelter && w.shelter.built < 1) w.shelter.built = Math.min(1, w.shelter.built + dt * 0.05);
}

// ---- staged, deterministic scenes for screenshots (no input, fixed tick) ----
export function stagedScene(scene) {
  const w = createWorld(SEED);
  const p = w.player;
  if (scene === 'cover') {
    w.t = 58; // late day, dusk light, storm rolling in
    p.x = -30; p.y = 40; p.hp = 86; p.hunger = 74;
    p.inv = { wood: 4, ore: 3, berry: 2, rod: 1, lantern: 1 };
    const tree = nearestNode(w, 'tree', 9999);
    p.x = tree.x - 34; p.y = tree.y + 8; p.gatherTarget = tree; p.gatherT = 0.7;
    w.shelter = { x: 120, y: -40, built: 1 };
    w.rods = [{ x: 70, y: -70 }];
    w.lanterns = [{ x: 96, y: -8 }];
    w.crows = [{ x: p.x + 240, y: p.y - 150, hp: 2, hitCd: 0, flap: 1.2 }];
    w.strikesFx = [{ x: p.x + 260, y: p.y - 150, ttl: 0.4, max: 0.55, rod: false }];
    w.flash = 0.25; w.strikes = 7;
    w.msg = 'Stormwood +1 — rod raised, shelter standing.';
    w.craftOpen = true; w.craftSel = 1;
  } else if (scene === 'night') {
    w.t = 82; // deep storm night
    p.x = 52; p.y = 34; p.hp = 72; p.hunger = 58;
    p.inv = { wood: 2, ore: 1, berry: 3, rod: 1, lantern: 1 };
    w.shelter = { x: 120, y: -40, built: 1 };
    w.rods = [{ x: 70, y: -70 }];
    w.lanterns = [{ x: 96, y: -8 }, { x: 140, y: 20 }];
    w.crows = [
      { x: p.x + 150, y: p.y - 70, hp: 2, hitCd: 0, flap: 2.1 },
      { x: p.x - 170, y: p.y + 60, hp: 2, hitCd: 0, flap: 4.4 },
    ];
    w.strikesFx = [{ x: 70, y: -70, ttl: 0.45, max: 0.55, rod: true }];
    w.flash = 0.12; w.strikes = 19;
    w.msg = 'Night storm — the rod drinks the lightning.';
  } else if (scene === 'craft') {
    w.t = 30; // bright stormy day
    p.x = 84; p.y = -8; p.hp = 94; p.hunger = 81;
    p.inv = { wood: 7, ore: 4, berry: 2, rod: 0, lantern: 0 };
    w.shelter = { x: 120, y: -40, built: 0.55 };
    w.rods = [];
    w.lanterns = [];
    w.crows = [{ x: p.x + 260, y: p.y + 120, hp: 2, hitCd: 0, flap: 0.6 }];
    w.strikesFx = [];
    w.msg = 'Crafting the storm shelter — wood or fire?';
    w.craftOpen = true; w.craftSel = 1;
  } else if (scene === 'threat') {
    w.t = 95; // storm night, strike about to land on the player
    p.x = -10; p.y = 30; p.hp = 61; p.hunger = 49; p.hurtT = 0.7;
    p.inv = { wood: 3, ore: 2, berry: 1, rod: 1, lantern: 1 };
    w.shelter = { x: 120, y: -40, built: 1 };
    w.rods = [{ x: 70, y: -70 }];
    w.lanterns = [{ x: 96, y: -8 }];
    w.crows = [
      { x: p.x + 46, y: p.y - 30, hp: 2, hitCd: 0, flap: 3.0 },
      { x: p.x - 120, y: p.y - 80, hp: 1, hitCd: 0.4, flap: 1.1 },
    ];
    w.strikesFx = [{ x: p.x + 64, y: p.y - 44, ttl: 0.5, max: 0.55, rod: false }];
    w.flash = 0.18; w.strikes = 23;
    w.msg = 'LIGHTNING! Move — the crow is on you!';
  }
  return w;
}
