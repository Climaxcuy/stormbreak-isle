// BAMBOO HOLLOW - audio.js
// Original WebAudio synth sounds, all generated in code: gather clicks,
// craft chimes, boar grunts, hit thuds, rain patter. No audio assets.
'use strict';
window.BH = window.BH || {};

BH.audio = (function () {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      return true;
    } catch (e) { return false; }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.5, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, freq, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900;
    const g = ctx.createGain(); g.gain.value = vol || 0.4;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  return {
    unlock: function () { ensure(); },
    gatherClick: function () { tone(660, 0.07, 'triangle', 0.5, 330); noiseBurst(0.05, 0.25, 2400); },
    chop: function () { noiseBurst(0.08, 0.5, 700); tone(140, 0.08, 'square', 0.25, 70); },
    craftChime: function () { tone(523, 0.16, 'sine', 0.5); tone(784, 0.22, 'sine', 0.5, null, 0.09); tone(1046, 0.3, 'sine', 0.4, null, 0.18); },
    eat: function () { tone(300, 0.09, 'triangle', 0.4, 200); tone(360, 0.09, 'triangle', 0.4, 240, 0.1); },
    drink: function () { tone(500, 0.18, 'sine', 0.35, 900); },
    plant: function () { noiseBurst(0.12, 0.3, 500); tone(220, 0.14, 'triangle', 0.3, 330); },
    boarGrunt: function () { tone(95, 0.22, 'sawtooth', 0.55, 55); tone(120, 0.16, 'sawtooth', 0.4, 70, 0.14); noiseBurst(0.12, 0.3, 400, 0.02); },
    boarCharge: function () { tone(80, 0.4, 'sawtooth', 0.6, 160); noiseBurst(0.3, 0.25, 600); },
    hit: function () { noiseBurst(0.16, 0.7, 350); tone(70, 0.2, 'square', 0.5, 40); },
    splash: function () { noiseBurst(0.25, 0.35, 1200); },
    dayChime: function () { tone(392, 0.2, 'sine', 0.35); tone(587, 0.3, 'sine', 0.35, null, 0.12); },
    error: function () { tone(180, 0.12, 'square', 0.3, 140); }
  };
})();
