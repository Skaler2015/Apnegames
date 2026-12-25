/* Minesweeper: board making and logic. A board is used only after a solver has cleared it without guessing. */
(root => {
  'use strict';
  const LEVEL = { easy: { w: 9, h: 9, m: 10 }, medium: { w: 11, h: 13, m: 23 }, hard: { w: 13, h: 16, m: 40 } };
  const near = (w, h) => Array.from({ length: w * h }, (_, i) => { const x = i % w, y = i / w | 0, r = []; for (let Y = y - 1; Y <= y + 1; Y++) for (let X = x - 1; X <= x + 1; X++) if (X >= 0 && X < w && Y >= 0 && Y < h && (X !== x || Y !== y)) r.push(Y * w + X); return r; });
  const counts = (mine, N) => mine.map((v, i) => v ? -1 : N[i].reduce((a, k) => a + mine[k], 0));
  const flood = (i, num, N, open) => { const st = [i]; open[i] = 1; while (st.length) { const k = st.pop(); if (num[k]) continue; for (const j of N[k]) if (!open[j]) { open[j] = 1; st.push(j); } } };
  /* what follows for certain from the open numbers: { safe: [...], mine: [...], why } */
  const deduce = (open, num, N, total) => {
    const n = num.length, known = new Uint8Array(n), safe = new Set(), mine = new Set(); let why = '';
    const sets = () => { const r = []; for (let i = 0; i < n; i++) if (open[i] && num[i] > 0) { let c = num[i]; const u = []; for (const k of N[i]) if (!open[k]) { if (mine.has(k)) c--; else if (!safe.has(k)) u.push(k); } if (u.length) r.push({ u, c, i }); } return r; };
    for (let guard = 0; guard < 60; guard++) {
      let hit = false; const S = sets();
      for (const { u, c, i } of S) { if (c === 0) { for (const k of u) safe.add(k); why = why || 'one'; hit = true; } else if (c === u.length) { for (const k of u) mine.add(k); hit = true; } }
      if (safe.size) break; if (hit) continue;
      const by = {}; for (const s of S) for (const k of s.u) (by[k] ||= []).push(s);
      out: for (const a of S) { const cand = new Set(a.u.flatMap(k => by[k])); for (const b of cand) { if (a === b || b.u.length <= a.u.length && b !== a && b.u.length !== a.u.length) continue; const rest = b.u.filter(k => !a.u.includes(k)), shared = b.u.length - rest.length;
        if (shared === a.u.length && rest.length) { const d = b.c - a.c; if (d === 0) { rest.forEach(k => safe.add(k)); why = 'two'; hit = true; break out; } if (d === rest.length) { rest.forEach(k => mine.add(k)); hit = true; } }
        else if (rest.length && b.c - a.c === rest.length) { const left = a.u.filter(k => !b.u.includes(k)); if (left.length || rest.length) { const before = safe.size + mine.size; rest.forEach(k => mine.add(k)); left.forEach(k => safe.add(k)); if (safe.size + mine.size > before) { why = 'two'; hit = true; if (safe.size) break out; } } } } }
      if (safe.size) break; if (hit) continue;
      const un = []; for (let i = 0; i < n; i++) if (!open[i] && !mine.has(i)) un.push(i);
      if (un.length && mine.size === total) { un.forEach(k => safe.add(k)); why = 'count'; }
      break;
    }
    return { safe: [...safe], mine: [...mine], why };
  };
  const solves = (first, mine, num, N, total) => { const n = num.length, open = new Uint8Array(n); flood(first, num, N, open); for (;;) { let c = 0; for (let i = 0; i < n; i++) c += open[i]; if (c === n - total) return true; const d = deduce(open, num, N, total); if (!d.safe.length) return false; for (const k of d.safe) if (!open[k]) flood(k, num, N, open); } };
  const make = (level, first, ms = 1500) => {
    const { w, h, m } = LEVEL[level], N = near(w, h), end = Date.now() + ms, no = new Set([first, ...N[first]]), free = [...Array(w * h).keys()].filter(i => !no.has(i)); let tries = 0, mine;
    do { tries++; mine = Array(w * h).fill(0); for (let i = 0; i < m; i++) { const j = i + Math.floor(Math.random() * (free.length - i)); [free[i], free[j]] = [free[j], free[i]]; mine[free[i]] = 1; } if (solves(first, mine, counts(mine, N), N, m)) return { mine, sure: true, tries }; } while (Date.now() < end);
    return { mine, sure: false, tries };
  };
  root.ApneMines = { LEVEL, near, counts, flood, deduce, solves, make };
})(typeof self !== 'undefined' ? self : globalThis);
