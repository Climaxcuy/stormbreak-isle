// input.js — keyboard + mouse state for Stormbreak Isle. No network, no DOM
// tricks: plain keydown/keyup, one shared object the loop reads.
export function createInput() {
  const input = {
    up: false, down: false, left: false, right: false,
    gather: false, attack: false,
  };
  const keys = {};
  function update() {
    input.up = !!(keys['ArrowUp'] || keys['KeyW']);
    input.down = !!(keys['ArrowDown'] || keys['KeyS']);
    input.left = !!(keys['ArrowLeft'] || keys['KeyA']);
    input.right = !!(keys['ArrowRight'] || keys['KeyD']);
    input.gather = !!keys['KeyE'];
  }
  return {
    input, keys,
    attach(onKey) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        if (!e.repeat) {
          keys[e.code] = true; update();
          if (onKey) onKey(e.code);
        }
      });
      window.addEventListener('keyup', (e) => { keys[e.code] = false; update(); });
      window.addEventListener('mousedown', () => { input.attack = true; setTimeout(() => { input.attack = false; }, 120); });
      window.addEventListener('blur', () => { for (const k of Object.keys(keys)) keys[k] = false; update(); });
    },
  };
}
