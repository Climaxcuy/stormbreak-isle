// BAMBOO HOLLOW - input.js
// Keyboard + pointer input. Keyboard drives everything; a pointer press
// also counts as gather/attack so the game is playable by mouse alone.
'use strict';
window.BH = window.BH || {};

BH.createInput = function (s) {
  const input = { up: false, down: false, left: false, right: false, gather: false, attack: false };
  const down = {};

  function setKey(code, val) {
    down[code] = val;
    if (code === 'KeyW' || code === 'ArrowUp') input.up = val;
    if (code === 'KeyS' || code === 'ArrowDown') input.down = val;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = val;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = val;
    if (code === 'KeyE') input.gather = val;
  }

  window.addEventListener('keydown', function (e) {
    BH.audio.unlock();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) { setKey(e.code, true); return; }
    setKey(e.code, true);
    if (s.craftOpen) {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') s.craftSel = (s.craftSel + BH.RECIPES.length - 1) % BH.RECIPES.length;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') s.craftSel = (s.craftSel + 1) % BH.RECIPES.length;
      if (e.code === 'Enter') BH.craft(s, BH.RECIPES[s.craftSel]);
      if (e.code === 'KeyC' || e.code === 'Escape') s.craftOpen = false;
      return;
    }
    if (e.code === 'KeyC') s.craftOpen = true;
    if (e.code === 'KeyR') BH.eatShoot(s);
    if (e.code === 'KeyQ') BH.plantShoot(s);
    if (e.code === 'Digit1') BH.drinkTonic(s);
    if (e.code === 'Space') input.attack = true;
    if (e.code === 'KeyF') {
      const barrel = BH.nearestStructure(s, 'barrel', 56);
      if (barrel && barrel.water > 0.5) {
        barrel.water -= 1;
        s.player.hp = Math.min(100, s.player.hp + 14);
        s.player.hunger = Math.min(100, s.player.hunger + 6);
        BH.audio.drink(); BH.say(s, 'Rainwater: +14 health');
      }
    }
  });
  window.addEventListener('keyup', function (e) { setKey(e.code, false); });
  window.addEventListener('pointerdown', function () { BH.audio.unlock(); input.gather = true; });
  window.addEventListener('pointerup', function () { if (!down['KeyE']) input.gather = false; });
  return input;
};
