// BAMBOO HOLLOW - state.js
// World generation and game state for Bamboo Hollow: a giant bamboo grove
// in monsoon season. Variant A = dense grove, straight river.
// Variant B = sparse grove, diagonal river.
'use strict';
window.BH = window.BH || {};

BH.WORLD_W = 2200;
BH.WORLD_H = 1500;
BH.DAY_LENGTH = 200;          // seconds per full day+night cycle
BH.DAYS_TO_SURVIVE = 6;
BH.SEED = 20261201;

BH.RECIPES = [
  { id: 'axe',     name: 'Stone Axe',     cost: { pole: 1, stone: 1 },        desc: 'Chop bamboo poles fast' },
  { id: 'shelter', name: 'Bamboo Shelter', cost: { pole: 4, vine: 2 },        desc: 'Safe rest, blocks flood chill' },
  { id: 'fence',   name: 'Bamboo Fence',  cost: { pole: 3 },                  desc: 'Boars cannot cross it' },
  { id: 'barrel',  name: 'Rain Barrel',   cost: { pole: 2, stone: 1 },        desc: 'Catches rain: drink to heal' },
  { id: 'tonic',   name: 'Ginger Tonic',  cost: { ginger: 2 },                desc: 'Carry it, press 1 to heal +30' },
  { id: 'raft',    name: 'Bamboo Raft',   cost: { pole: 6, vine: 2 },          desc: 'Ride out the night flood' }
];

BH.riverCenterX = function (variant, y) {
  if (variant === 'B') return 620 + y * 0.62;
  return 1500;
};
BH.riverHalfWidth = function (variant) { return variant === 'B' ? 95 : 105; };

// Distance from a point to the river's centre line (approx, sampled).
BH.riverDist = function (variant, x, y) {
  const cx = BH.riverCenterX(variant, y);
  if (variant === 'B') {
    // perpendicular distance to the slanted line x = 620 + 0.62*y
    return Math.abs(x - cx) / Math.sqrt(1 + 0.62 * 0.62);
  }
  return Math.abs(x - cx);
};

BH.createState = function (variant) {
  const rng = BH.makeRng(BH.SEED + (variant === 'B' ? 77 : 0));
  const s = {
    variant: variant,
    rng: rng,
    time: 0,                 // seconds elapsed
    phase: 0.18,             // 0..1 day cycle; <0.52 day, else night
    day: 1,
    over: false, won: false,
    raining: false,
    flood: 0,                // 0..1 river swell
    hitFlash: 0,
    shake: 0,
    msg: '', msgT: 0,
    gatherTarget: null, gatherProg: 0,
    craftOpen: false, craftSel: 0,
    cam: { x: 0, y: 0 },
    player: {
      x: 420, y: 760, vx: 0, vy: 0, face: 1,
      hp: 100, hunger: 100,
      inv: { shoot: 2, pole: 2, stone: 1, ginger: 1, vine: 1 },
      tonic: 0, hasAxe: false,
      inWater: false, wet: 0
    },
    nodes: [],      // gatherables: shoot, stone, ginger, vine, poleBamboo
    clumps: [],     // bamboo groves (visual + pole source)
    saplings: [],   // planted shoots growing into clumps
    structures: [], // shelter, fence, barrel, raft
    boars: [],
    floaters: []    // little "+1 pole" popups
  };

  // --- bamboo clumps -------------------------------------------------
  const clumpCount = variant === 'B' ? 30 : 48;
  let guard = 0;
  while (s.clumps.length < clumpCount && guard++ < 900) {
    const x = rng.range(90, BH.WORLD_W - 90);
    const y = rng.range(90, BH.WORLD_H - 90);
    if (BH.riverDist(variant, x, y) < BH.riverHalfWidth(variant) + 70) continue;
    if (Math.hypot(x - s.player.x, y - s.player.y) < 120) continue;
    let ok = true;
    for (const c of s.clumps) if (Math.hypot(x - c.x, y - c.y) < 95) { ok = false; break; }
    if (!ok) continue;
    const stalks = [];
    const n = rng.int(4, 7);
    for (let i = 0; i < n; i++) {
      stalks.push({
        dx: rng.range(-26, 26), dy: rng.range(-14, 14),
        h: rng.range(74, 128), w: rng.range(7, 11),
        lean: rng.range(-0.06, 0.06), shade: rng.range(-14, 14)
      });
    }
    s.clumps.push({ x: x, y: y, stalks: stalks, sway: rng.range(0, 6.28) });
  }

  // --- gatherable nodes ----------------------------------------------
  function scatter(type, count, nearRiver, minR, maxR) {
    let placed = 0; guard = 0;
    while (placed < count && guard++ < 1200) {
      const x = rng.range(60, BH.WORLD_W - 60);
      const y = rng.range(60, BH.WORLD_H - 60);
      const rd = BH.riverDist(variant, x, y);
      if (nearRiver) { if (rd < minR || rd > maxR) continue; }
      else if (rd < BH.riverHalfWidth(variant) + 26) continue;
      s.nodes.push({ type: type, x: x, y: y, amount: type === 'shoot' ? 1 : rng.int(1, 3), taken: false, bob: rng.range(0, 6.28) });
      placed++;
    }
  }
  scatter('shoot', variant === 'B' ? 26 : 34, false);
  scatter('ginger', 16, false);
  scatter('stone', 20, true, BH.riverHalfWidth(variant) + 4, BH.riverHalfWidth(variant) + 190);
  scatter('vine', 14, false);

  // --- razorback boars -------------------------------------------------
  const boarSpots = variant === 'B'
    ? [[300, 220], [1850, 420], [900, 1280]]
    : [[1850, 300], [350, 1250], [1050, 180]];
  for (let i = 0; i < 3; i++) {
    s.boars.push({
      x: boarSpots[i][0], y: boarSpots[i][1], vx: 0, vy: 0,
      state: 'wander', t: rng.range(1, 3), dir: rng.range(0, 6.28),
      hp: 40, flash: 0, gruntT: rng.range(2, 6)
    });
  }
  return s;
};

BH.isNight = function (s) { return s.phase >= 0.52; };
BH.phaseName = function (s) {
  if (s.phase < 0.08) return 'Dawn';
  if (s.phase < 0.44) return 'Day';
  if (s.phase < 0.52) return 'Dusk';
  if (s.phase < 0.92) return 'Night';
  return 'Late Night';
};
