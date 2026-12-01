// main.js — game loop for Stormbreak Isle.
// Fixed timestep 60 Hz with a clamped accumulator; deterministic staged
// scenes (?scene=cover|night|craft|threat) freeze on one exact frame so
// screenshots are reproducible. ?view=top|side|island|cliff picks the renderer.
import { createWorld, stagedScene, tick, tryCraft, eatBerry } from './state.js';
import { renderTop } from './renderTop.js';
import { renderSide } from './renderSide.js';
import { renderIsland3d, renderCliff3d } from './render3d.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene') || '';
const view = params.get('view') || 'top';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

let world = scene ? stagedScene(scene) : createWorld(1337);
const inputCtl = createInput();
const input = inputCtl.input;
inputCtl.attach((code) => {
  if (code === 'KeyC') world.craftOpen = !world.craftOpen;
  if (code === 'KeyF') eatBerry(world);
  if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
    world.craftSel = Number(code.slice(-1)) - 1; world.craftOpen = true;
  }
  if (code === 'Enter' && world.craftOpen) tryCraft(world);
  if (code === 'KeyQ') { world.craftSel = (world.craftSel + 1) % 3; world.craftOpen = true; }
});

function render() {
  ctx.clearRect(0, 0, W, H);
  if (view === 'side') renderSide(ctx, world, W, H);
  else if (view === 'island') renderIsland3d(ctx, world, W, H);
  else if (view === 'cliff') renderCliff3d(ctx, world, W, H);
  else renderTop(ctx, world, W, H);
  drawHud(ctx, world, W, H);
  document.getElementById('title').textContent =
    'STORMBREAK ISLE — Day ' + world.day + ' · ' + (world.over ? (world.won ? 'STORMBREAK!' : 'LOST') : 'survive the storm');
}

if (scene) {
  // Staged screenshot mode: one exact frame, no time advance.
  render();
} else {
  const STEP = 1 / 60;
  let acc = 0, last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25; // clamp: a hitch never fast-forwards the storm
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 5) { tick(world, STEP, input); acc -= STEP; n++; }
    if (n === 5) acc = 0;
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
