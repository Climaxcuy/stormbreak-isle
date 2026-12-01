// BAMBOO HOLLOW - rng.js
// Deterministic seeded RNG (mulberry32). One stream per game, fixed seed,
// so every run of the hollow plays out identically.
'use strict';
window.BH = window.BH || {};

BH.makeRng = function (seed) {
  let a = seed >>> 0;
  function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next: next,
    range: function (lo, hi) { return lo + next() * (hi - lo); },
    int: function (lo, hi) { return Math.floor(lo + next() * (hi - lo + 1)); },
    pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
    chance: function (p) { return next() < p; }
  };
};

// Hash-based deterministic value for purely visual particles: stable per
// (index, bucket) so rain and fireflies never depend on frame history.
BH.hash01 = function (n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
