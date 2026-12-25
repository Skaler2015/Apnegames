/* Water Sort: rules, level maker and solver. A tube is a list of colours from bottom to top, at most four. */
(root => {
  'use strict';
  const CAP = 4, LEVEL = { easy: { c: 5 }, medium: { c: 7 }, hard: { c: 10 } };
  const top = t => t[t.length - 1], full = t => t.length === CAP && t.every(x => x === t[0]);
  const run = t => { let n = 0; for (let i = t.length - 1; i >= 0 && t[i] === top(t); i--) n++; return n; };
  const can = (s, a, b) => a !== b && s[a].length > 0 && s[b].length < CAP && (!s[b].length || top(s[a]) === top(s[b]));
  const pour = (s, a, b) => { const n = Math.min(run(s[a]), CAP - s[b].length), r = s.map(t => t.slice()); for (let i = 0; i < n; i++) r[b].push(r[a].pop()); return { s: r, n }; };
  const won = s => s.every(t => !t.length || full(t));
  const key = s => s.map(t => t.join('.')).sort().join('|');
  const useful = s => { const r = []; let empty = -1; s.forEach((t, i) => { if (!t.length && empty < 0) empty = i; });
    for (let a = 0; a < s.length; a++) { const t = s[a]; if (!t.length || full(t)) continue; const n = run(t); for (let b = 0; b < s.length; b++) { if (!can(s, a, b)) continue; if (!s[b].length) { if (b !== empty || n === t.length) continue; r.push([a, b, n]); } else r.push([a, b, 20 + n + (CAP - s[b].length >= n ? 10 : 0)]); } } return r.sort((x, y) => y[2] - x[2]); };
  /* depth first with memory; returns the list of pours, or null */
  const solve = (s, limit = 60000) => { const seen = new Set(), path = []; let n = 0; const go = s => { if (won(s)) return true; const k = key(s); if (seen.has(k)) return false; seen.add(k); if (++n > limit) return false; for (const [a, b] of useful(s)) { path.push([a, b]); if (go(pour(s, a, b).s)) return true; path.pop(); if (n > limit) return false; } return false; }; return go(s) ? path : null; };
  const make = level => { const c = LEVEL[level].c; for (;;) { const d = Array.from({ length: c * CAP }, (_, i) => i % c); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } const s = Array.from({ length: c + 2 }, (_, i) => d.slice(i * CAP, i * CAP + CAP)); if (s.some(t => t.length && full(t))) continue; const p = solve(s); if (p) return { s, best: p.length }; } };
  root.ApneWater = { CAP, LEVEL, can, pour, won, full, run, solve, make, useful };
})(typeof self !== 'undefined' ? self : globalThis);
