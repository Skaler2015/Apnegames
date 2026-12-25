/* Apne Games shared API. Every game saves progress and results through window.Apne only. */
(() => {
  'use strict';
  const mem = {};
  const read = k => { try { return localStorage.getItem('apne.' + k); } catch { return mem[k] ?? null; } };
  const write = (k, v) => { mem[k] = v; try { v === null ? localStorage.removeItem('apne.' + k) : localStorage.setItem('apne.' + k, v); } catch {} };
  const get = (k, d) => { try { return JSON.parse(read(k)) ?? d; } catch { return d; } };
  let ctx, sound = get('sound', true);
  const NOTES = { move: [[420, 0, .06]], draw: [[300, 0, .05]], good: [[620, 0, .07], [830, .06, .1]], bad: [[170, 0, .12]], win: [[523, 0, .14], [659, .13, .14], [784, .26, .14], [1047, .39, .32]] };

  window.Apne = {
    save: (game, state) => write('save.' + game, state === null ? null : JSON.stringify(state)),
    load: game => get('save.' + game, null),
    stats: game => ({ played: 0, won: 0, bestScore: 0, bestTime: 0, time: 0, ...get('stats.' + game, {}) }),
    started(game) { const s = this.stats(game); s.played++; write('stats.' + game, JSON.stringify(s)); },
    finished(game, { won, score = 0, seconds = 0 }) {
      const s = this.stats(game), record = won && (score > s.bestScore || !s.bestTime || seconds < s.bestTime);
      s.time += seconds;
      if (won) { s.won++; s.played = Math.max(s.played, s.won); s.bestScore = Math.max(s.bestScore, score); s.bestTime = s.bestTime ? Math.min(s.bestTime, seconds) : seconds; }
      write('stats.' + game, JSON.stringify(s));
      return { ...s, record };
    },
    get sound() { return sound; },
    set sound(v) { sound = v; write('sound', JSON.stringify(v)); },
    play(name) {
      if (!sound) return;
      try {
        ctx ??= new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        for (const [f, at, len] of NOTES[name] || []) {
          const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
          o.type = 'triangle'; o.frequency.value = f;
          g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
          o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
        }
      } catch {}
    },
    toast(msg) {
      const el = document.getElementById('toast'); el.textContent = msg; el.classList.add('on');
      clearTimeout(this._t); this._t = setTimeout(() => el.classList.remove('on'), 2600);
    },
    time: s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
  };
})();
