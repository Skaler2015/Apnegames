/* Minesweeper for Apne Games: board shapes, logic and board making. A board is used only after the solver has cleared it without guessing.
   spec: { k: 'sq' | 'hex' | 'wrap', w, h, m mines, x: 2 when a square can hold two mines, hole: '0' and '1' for each square when the board has a shape } */
(root => {
  'use strict';
  const LEVEL = { beginner: { w: 8, h: 8, m: 7 }, easy: { w: 9, h: 9, m: 10 }, medium: { w: 11, h: 13, m: 23 }, hard: { w: 13, h: 16, m: 40 }, expert: { w: 16, h: 22, m: 70 }, master: { w: 20, h: 30, m: 124 } };
  /* the most difficult step a level may need: 1 one number, 2 two numbers together, 3 several numbers, 4 counting the mines that are left */
  const TIER = { beginner: 1, easy: 2, medium: 4, hard: 4, expert: 4, master: 4 };
  const SQ = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], HEX = [[[-1, 0], [1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]], [[-1, 0], [1, 0], [0, -1], [1, -1], [0, 1], [1, 1]]];
  const geo = ({ k = 'sq', w, h, x = 1, hole = '' }) => {
    const n = w * h, on = Array.from({ length: n }, (_, i) => hole[i] !== '1'), N = on.map((v, i) => {
      if (!v) return []; const X = i % w, Y = i / w | 0, r = [];
      for (const [a, b] of k === 'hex' ? HEX[Y & 1] : SQ) { let p = X + a, q = Y + b; if (k === 'wrap') { p = (p + w) % w; q = (q + h) % h; } if (p >= 0 && p < w && q >= 0 && q < h && on[q * w + p]) r.push(q * w + p); }
      return r;
    });
    return { k, w, h, n, on, N, cap: x, size: on.filter(Boolean).length, W: k === 'hex' ? w + .5 : w, H: k === 'hex' ? (h - 1) * .866 + 1.155 : h, x: i => i % w + (k === 'hex' && (i / w & 1) ? .5 : 0), y: i => (i / w | 0) * (k === 'hex' ? .866 : 1) };
  };
  const counts = (mine, N) => mine.map((v, i) => v ? -1 : N[i].reduce((a, j) => a + mine[j], 0));
  const flood = (i, num, N, open) => { const st = [i]; open[i] = 1; while (st.length) { const k = st.pop(); if (num[k]) continue; for (const j of N[k]) if (!open[j]) { open[j] = 1; st.push(j); } } };

  /* every possible way to fill one connected part of the border. Squares that touch the same numbers are counted together. */
  const ways = (cons, cap) => {
    const key = new Map(); cons.forEach((c, k) => c.u.forEach(i => key.set(i, (key.get(i) || '') + k + ','))); const by = new Map(); for (const [i, k] of key) by.has(k) ? by.get(k).push(i) : by.set(k, [i]);
    const G = [...by].map(([k, cells]) => ({ cells, c: k.split(',').filter(Boolean).map(Number), top: cells.length * cap })), at = cons.map(() => []); G.forEach((g, k) => g.c.forEach(c => at[c].push(k)));
    const part = [], seen = new Set(); G.forEach((_, s) => { if (seen.has(s)) return; const q = [s], p = []; seen.add(s); while (q.length) { const a = q.shift(); p.push(a); for (const c of G[a].c) for (const b of at[c]) if (!seen.has(b)) { seen.add(b); q.push(b); } } part.push(p); });
    let nodes = 0; const out = [];
    for (const p of part) {
      const left = cons.map(c => c.c), room = cons.map((_, c) => at[c].reduce((a, k) => a + G[k].top, 0)), v = p.map(() => 0), sum = new Map(); let bad = false;
      const go = (j, t) => {
        if (++nodes > 60000) { bad = true; return; } if (j === p.length) { let r = sum.get(t); if (!r) sum.set(t, r = { lo: [...v], hi: [...v] }); else for (let i = 0; i < v.length; i++) { if (v[i] < r.lo[i]) r.lo[i] = v[i]; if (v[i] > r.hi[i]) r.hi[i] = v[i]; } return; }
        const g = G[p[j]]; let lo = 0, hi = g.top; for (const c of g.c) { room[c] -= g.top; lo = Math.max(lo, left[c] - room[c]); hi = Math.min(hi, left[c]); }
        for (let x = lo; x <= hi && !bad; x++) { v[j] = x; for (const c of g.c) left[c] -= x; go(j + 1, t + x); for (const c of g.c) left[c] += x; } for (const c of g.c) room[c] += g.top;
      };
      go(0, 0); if (bad) return null; out.push({ g: p.map(k => G[k]), sum });
    }
    return out;
  };
  /* what is certain: { safe, mine, why, at: the numbers that prove it, tier } */
  const deduce = (G, open, num, total, max = 4) => {
    const { N, n, cap, on } = G, val = new Int8Array(n).fill(-1), mines = [], from = {}; let sum = 0; const done = (safe, why, at, tier) => ({ safe, mine: mines, why, at, tier });
    const put = (i, at) => { if (val[i] < 0) { val[i] = cap; sum += cap; mines.push(i); from[i] = at; return true; } return false; };
    for (let guard = 0; guard < 200; guard++) {
      const S = []; let hit = false;
      for (let i = 0; i < n; i++) if (open[i] === 1 && num[i] > 0) { let c = num[i]; const u = []; for (const k of N[i]) if (open[k] !== 1) { if (open[k] > 1) c -= open[k] - 1; else if (val[k] > 0) c -= val[k]; else u.push(k); } if (u.length) S.push({ u, c, i }); }
      for (const { u, c, i } of S) { if (c === 0) return done(u, 'one', [i], 1); if (c === u.length * cap) for (const k of u) hit = put(k, [i]) || hit; }
      if (hit) continue; if (max < 2) break;
      const by = {}; S.forEach(s => s.u.forEach(k => (by[k] ||= []).push(s)));
      out: for (const a of S) for (const b of new Set(a.u.flatMap(k => by[k]))) {
        if (a === b) continue; const rest = b.u.filter(k => !a.u.includes(k)), shared = b.u.length - rest.length; if (!shared || !rest.length) continue;
        if (shared === a.u.length && b.c === a.c) return done(rest, 'two', [a.i, b.i], 2);
        if (b.c - a.c === rest.length * cap) { const only = a.u.filter(k => !b.u.includes(k)); if (only.length) return rest.forEach(k => put(k, [a.i, b.i])), done(only, 'two', [a.i, b.i], 2); for (const k of rest) hit = put(k, [a.i, b.i]) || hit; if (hit) break out; }
      }
      if (hit) continue; if (max < 3) break;
      const W = ways(S, cap); if (!W) break; const touch = cells => S.filter(s => s.u.some(k => cells.includes(k))).map(s => s.i);
      const read = ok => { const safe = []; let near = []; for (const p of W) { let lo = null, hi = null; for (const [t, r] of p.sum) if (ok(p, t)) { lo = lo ? lo.map((v, i) => Math.min(v, r.lo[i])) : [...r.lo]; hi = hi ? hi.map((v, i) => Math.max(v, r.hi[i])) : [...r.hi]; } if (!lo) continue; p.g.forEach((g, i) => { if (!hi[i]) { safe.push(...g.cells); if (!near.length) near = touch(g.cells); } else if (lo[i] === g.top) g.cells.forEach(k => hit = put(k, touch(g.cells)) || hit); }); } return [safe, near]; };
      let [safe, near] = read(() => true); if (safe.length) return done(safe, 'many', near, 3); if (hit) continue; if (max < 4) break;
      const inner = []; for (let i = 0; i < n; i++) if (on[i] && !open[i] && val[i] < 0 && !by[i]) inner.push(i); let lost = 0; for (let i = 0; i < n; i++) if (open[i] > 1) lost += open[i] - 1; const left = total - sum - lost, room = inner.length * cap;
      const others = W.map((_, k) => W.reduce((a, p, j) => { if (j === k) return a; const r = new Set(); for (const x of a) for (const t of p.sum.keys()) if (x + t <= left) r.add(x + t); return r; }, new Set([0])));
      const fits = (p, t) => { for (const x of others[W.indexOf(p)]) { const r = left - t - x; if (r >= 0 && r <= room) return true; } return false; };
      [safe, near] = read(fits); if (safe.length) return done(safe, 'count', near, 4);
      if (inner.length) { const all = W.reduce((a, p) => { const r = new Set(); for (const x of a) for (const t of p.sum.keys()) r.add(x + t); return r; }, new Set([0])); let lo = 1e9, hi = -1; for (const x of all) { const r = left - x; if (r >= 0 && r <= room) { lo = Math.min(lo, r); hi = Math.max(hi, r); } } if (hi === 0) return done(inner, 'count', [], 4); if (lo === room) for (const k of inner) hit = put(k, []) || hit; }
      if (!hit) break;
    }
    return done([], '', [], 0);
  };
  /* clears as much as logic can from the open squares; returns true when nothing safe is left */
  const run = (G, open, num, total, max, note) => { for (;;) { const d = deduce(G, open, num, total, max); if (!d.safe.length) break; if (note) note(d); for (const k of d.safe) if (!open[k]) flood(k, num, G.N, open); } for (let i = 0; i < G.n; i++) if (G.on[i] && !open[i] && num[i] >= 0) return false; return true; };
  const solves = (G, first, mine, total, max = 4, note) => { const num = counts(mine, G.N), open = new Uint8Array(G.n); flood(first, num, G.N, open); return run(G, open, num, total, max, note); };
  const any = l => l[Math.floor(Math.random() * l.length)];
  /* a new board. When logic gets stuck, a few mines near that place are moved, and in the end the whole board is tested again from the first tap. */
  const make = (spec, first, { max = 4, tries = 12, ms = 0 } = {}) => {
    const G = geo(spec), no = new Set([first, ...G.N[first]]), free = [...Array(G.n).keys()].filter(i => G.on[i] && !no.has(i)), end = ms ? Date.now() + ms : 0; let m = Math.min(spec.m, free.length * G.cap), mine, count = 0;
    const fill = () => { mine = Array(G.n).fill(0); if (G.cap < 2) { const l = [...free]; for (let i = 0; i < m; i++) { const j = i + Math.floor(Math.random() * (l.length - i)); [l[i], l[j]] = [l[j], l[i]]; mine[l[i]] = 1; } } else for (let i = 0; i < m;) { const c = any(free); if (mine[c] < 2 && (!mine[c] || Math.random() < .6)) { mine[c]++; i++; } } };
    for (let t = 0; t < tries; t++) {
      fill();
      for (let round = 0; round < 8; round++) {
        let num = counts(mine, G.N); const open = new Uint8Array(G.n); flood(first, num, G.N, open); let fixes = 0, whole = true;
        while (!run(G, open, num, m, max)) {
          whole = false; if (++fixes > 40 + G.n / 5 || end && Date.now() > end) break;
          const edge = [], inner = []; for (const i of free) if (!open[i]) (G.N[i].some(k => open[k]) ? edge : inner).push(i); if (!edge.length) { /* a closed-off part: open a way in */ const l = free.filter(i => !open[i] && mine[i]), a = any(l), b = any(free.filter(i => !open[i] && !mine[i])); if (a === undefined || b === undefined) break; const x = mine[a]; mine[a] = mine[b]; mine[b] = x; num = counts(mine, G.N); continue; }
          const near = G.N[any(edge)].filter(k => open[k] && num[k] > 0), U = near.length ? G.N[any(near)].filter(k => !open[k]) : [any(edge)], full = U.filter(k => mine[k]), empty = U.filter(k => !mine[k]), pool = inner.length ? inner : edge.filter(k => !U.includes(k)), gaps = pool.filter(k => !mine[k]), have = pool.filter(k => mine[k]);
          const swap = (from, to) => { for (const a of from) { if (!to.length) break; const j = Math.floor(Math.random() * to.length), b = to.splice(j, 1)[0], x = mine[a]; mine[a] = mine[b]; mine[b] = x; } };
          if (full.length && gaps.length >= full.length && (Math.random() < .65 || have.length < empty.length)) swap(full, gaps); else if (empty.length && have.length >= empty.length) swap(empty, have); else { const a = any(edge.filter(k => mine[k])), b = any([...edge, ...inner].filter(k => !mine[k])); if (a === undefined || b === undefined) break; swap([a], [b]); }
          num = counts(mine, G.N);
        }
        count++; if (whole) return { mine, sure: true, tries: count, m }; if (end && Date.now() > end) return { mine, sure: false, tries: count, m };
      }
      if (!ms && t > 3) m--; /* a seeded board must always exist, so a board that is too full loses a mine */
    }
    return { mine, sure: false, tries: count, m };
  };
  /* the fewest taps that clear a board without flags */
  const worth = (G, mine) => { const num = counts(mine, G.N), seen = new Uint8Array(G.n); let n = 0; for (let i = 0; i < G.n; i++) if (G.on[i] && !num[i] && !seen[i]) { n++; flood(i, num, G.N, seen); } for (let i = 0; i < G.n; i++) if (G.on[i] && num[i] > 0 && !seen[i]) n++; return n; };
  /* the same seed gives the same board on every device */
  const seeded = (seed, fn) => { const old = Math.random; let a = seed | 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { return fn(); } finally { Math.random = old; } };
  const fixed = (spec, seed, max) => seeded(seed, () => { const G = geo(spec), mid = [...Array(G.n).keys()].filter(i => G.on[i] && G.N[i].length >= (spec.k === 'hex' ? 6 : 8)), first = any(mid), r = make(spec, first, { max }); return { ...r, first }; });
  /* what is certain on a very small board, found by trying every way to place the mines (total: null when the number of mines is not known; given: mines that have a flag from the start) */
  const certain = (G, open, num, total, given = []) => {
    const u = []; for (let i = 0; i < G.n; i++) if (G.on[i] && !open[i]) u.push(i); const lo = u.map(() => 9), hi = u.map(() => -1), v = Array(G.n).fill(0), nums = []; for (let i = 0; i < G.n; i++) if (open[i]) nums.push(i);
    for (let b = 0; b < 1 << u.length; b++) { let t = 0; u.forEach((i, k) => { t += v[i] = b >> k & 1; }); if (total !== null && t !== total || given.some(i => !v[i]) || !nums.every(i => G.N[i].reduce((a, k) => a + v[k], 0) === num[i])) continue; u.forEach((i, k) => { lo[k] = Math.min(lo[k], v[i]); hi[k] = Math.max(hi[k], v[i]); }); }
    return { safe: u.filter((_, k) => hi[k] === 0), mine: u.filter((i, k) => lo[k] === 1 && !given.includes(i)) };
  };
  /* boards with a shape */
  const SHAPE = {
    heart: ['..###...###..', '.#####.#####.', '#############', '#############', '#############', '#############', '.###########.', '..#########..', '...#######...', '....#####....', '.....###.....', '......#......'],
    fish: ['......####.....', '...########..##', '..##########.##', '.##############', '###############', '###############', '.##############', '..##########.##', '...########..##', '......####.....'],
    star: ['......#......', '.....###.....', '.....###.....', '....#####....', '#############', '.###########.', '..#########..', '...#######...', '...#######...', '..#########..', '..####.####..', '.###.....###.', '.#.........#.'],
    kite: ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '###########', '.#########.', '..#######..', '...#####...', '....###....', '.....#.....', '....###....', '...##.##...'],
    butterfly: ['###.......###', '#####...#####', '######.######', '#############', '.###########.', '..#########..', '.###########.', '####.###.####', '####..#..####', '###...#...###', '.#.........#.']
  };
  const shape = (name, density, x = 1) => { const r = SHAPE[name], hole = r.join('').replace(/[.#]/g, c => c === '.' ? '1' : '0'); return { k: 'sq', w: r[0].length, h: r.length, m: Math.round(hole.split('0').length * density), hole, x, shape: name }; };
  const kind = (k, w, h, density) => ({ k: k === 'double' ? 'sq' : k, w, h, m: Math.round(w * h * density), x: k === 'double' ? 2 : 1 });
  /* free boards of the special kinds, in three sizes */
  const special = (k, level, name) => { const l = { easy: 0, medium: 1, hard: 2 }[level] ?? 0; return k === 'shape' ? shape(name, [.12, .16, .195][l]) : kind(k, ...{ hex: [[8, 9, .15], [10, 12, .19], [12, 16, .22]], wrap: [[8, 9, .13], [10, 12, .165], [12, 15, .185]], double: [[8, 9, .16], [10, 12, .2], [12, 14, .23]] }[k][l]); };
  /* the journey: six places with twenty boards each */
  const trip = no => {
    const a = (no - 1) / 20 | 0, j = (no - 1) % 20, f = j / 19, up = (p, q) => Math.round(p + (q - p) * f), d = (p, q) => p + (q - p) * f, sh = Object.keys(SHAPE)[(no * 7 + (j / 5 | 0)) % 5]; let s;
    if (a === 0) s = kind('sq', up(6, 9), up(7, 11), d(.1, .15)); else if (a === 1) s = j % 2 ? shape(sh, d(.12, .165)) : kind('sq', up(8, 10), up(10, 13), d(.13, .17));
    else if (a === 2) s = j % 4 === 3 ? kind('sq', up(9, 11), up(11, 13), d(.15, .18)) : kind('hex', up(7, 10), up(9, 13), d(.14, .2)); else if (a === 3) s = j % 4 === 3 ? shape(sh, d(.15, .185)) : kind('wrap', up(8, 11), up(9, 13), d(.12, .175));
    else if (a === 4) s = kind(['sq', 'hex', 'wrap'][j % 3], up(10, 12), up(12, 16), d(.17, .2)); else s = j % 5 === 4 ? shape(sh, d(.17, .21), 2) : kind('double', up(8, 12), up(9, 14), d(.15, .235));
    return { spec: s, seed: 7331 + no * 7919, max: no < 9 ? 1 : a < 2 ? 2 : 4, area: a };
  };
  /* the board of the day: another kind for every day of the week */
  const day = date => { const t = Date.parse(date + 'T00:00:00Z') / 864e5, w = (t + 4) % 7, sh = Object.keys(SHAPE); return { spec: [shape(sh[Math.floor(t / 7) % 5], .175), kind('sq', 10, 12, .16), kind('hex', 10, 12, .19), kind('wrap', 10, 11, .16), kind('sq', 11, 13, .175), kind('double', 9, 11, .19), kind('sq', 13, 16, .19)][w], seed: t * 104729 | 0, max: 4, w }; };
  root.ApneMines = { certain, SHAPE, shape, special, trip, day, LEVEL, TIER, geo, counts, flood, deduce, solves, make, worth, seeded, fixed };
})(typeof self !== 'undefined' ? self : globalThis);
