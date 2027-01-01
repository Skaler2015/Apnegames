/* All sound is synthesised here; there are no audio files. Starts only after a touch. */
(function (SR) {
  let ac, noise, out, last = {}, mus = 0;
  const S = () => SR.sv.set, ok = () => ac && S().master > 0;
  SR.wake = function () {
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
  };
  SR.hushAudio = () => { try { ac && ac.suspend(); } catch (e) {} };
  function hiss(f, q, v, d) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .2, d + .02); }
  function note(f, v, d, at = 0, ty = 'triangle') { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .03); }
  const every = (k, ms) => { const n = performance.now(); if (n - (last[k] || -1e9) < ms) return false; last[k] = n; return true; };
  const SC = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047];
  SR.sound = function (k, x = 0) {
    if (!ok()) return; const m = S().master, s = m * S().sfx, a = m * S().asmr;
    if (k === 'scratch') { if (a && every(k, 55)) hiss(2600 + Math.random() * 2400, .8, .16 * a, .13); return; }
    if (k === 'land') { if (a && every(k, 90)) hiss(1300 + Math.random() * 500, .7, .06 * a, .16); return; }
    if (k === 'pour') { if (a && every(k, 110)) { hiss(5200, 1.4, .035 * a, .12); } return; }
    if (!s) return;
    if (k === 'fill') { if (every(k, 80)) note(SC[Math.min(10, Math.floor(x * 10))], .05 * s, .16, 0, 'sine'); }
    if (k === 'crack') { if (every(k, 60)) hiss(700, 2, .2 * s, .08); }
    if (k === 'box') [0, 2, 4].forEach((d, i) => note(SC[Math.min(10, x + d)] * 1.5, .11 * s, .22, i * .06));
    if (k === 'coin') { note(1175, .09 * s, .1); note(1568, .09 * s, .2, .06); }
    if (k === 'tap') { if (every(k, 40)) note(620, .05 * s, .06, 0, 'sine'); }
    if (k === 'boost') [523, 784, 1047].forEach((f, i) => note(f, .09 * s, .2, i * .05));
    if (k === 'win') [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, .12 * s, .5, i * .11));
    if (k === 'lose') [330, 294, 220].forEach((f, i) => note(f, .09 * s, .4, i * .17, 'sine'));
    if (k === 'boom') { hiss(240, .7, .5 * s, .5); note(70, .2 * s, .5, 0, 'sine'); }
    if (k === 'melt') [1568, 1319, 1760].forEach((f, i) => note(f, .06 * s, .35, i * .07, 'sine'));
    if (k === 'no') note(196, .08 * s, .18, 0, 'sine');
  };
  const MODES = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 5, 7, 9], [0, 1, 4, 5, 7, 8], [0, 2, 3, 7, 8], [0, 4, 5, 7, 11]];
  /* A slow generated tune: the world picks the scale, pitch, pace and voice. */
  SR.musicTick = function (tick, world = 0) {
    if (!ok() || !S().music || (tick - mus < 22 + world % 5 * 4 && tick > mus)) return; mus = tick; const v = S().master * S().music, sc = MODES[world % 6], base = [196, 174.6, 220, 207.7, 185][world % 5], deg = sc[Math.floor(Math.random() * sc.length)] + (Math.random() < .35 ? 12 : 0), f = base * 2 ** (deg / 12), ty = ['sine', 'triangle', 'sine'][world % 3];
    if (Math.random() < .68) { note(f, .05 * v, 1.5, 0, ty); note(f * 2.005, .013 * v, 1, .01, 'sine'); } if (Math.random() < .1) note(base / 2, .05 * v, 3, 0, 'sine');
  };
  SR.buzz = p => { try { if (S().vib && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
})(globalThis.SR);
