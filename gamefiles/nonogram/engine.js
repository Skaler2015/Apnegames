/* Nonogram for Apne Games: the rules, the solver, the level maker, the difficulty rating, the hints and the first album.
   Square values: 0 open, 1 filled, 2 crossed. A clue is a list of lengths.
   A level is the same puzzle for everybody. levels.js (made by tools/make_nono_levels.js) says which attempt of the generator makes level n, so that no two levels are the same picture, not even turned or mirrored. */
(() => {
  'use strict';
  const range = n => [...Array(n).keys()], fillOf = v => v === 0 || v === 2 ? 0 : v;
  /* ---------- rules ---------- */
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const runs = line => { const r = []; let k = 0; for (const v of line) { if (v === 1) k++; else if (k) { r.push(k); k = 0; } } if (k) r.push(k); return r.length ? r : [0]; };
  /* The line solver works with [length, value] pairs. */
  const pairs = clue => typeof clue[0] === 'number' ? clue[0] ? clue.map(v => [v, 1]) : [] : clue;

  /* ---------- one line ----------
     Forward and backward tables say which part of the line can hold which runs. From them follows, for every square, what it can be in any arrangement, and for every run where it can start. */
  const F = new Uint8Array(1100), B = new Uint8Array(1100), can = new Uint8Array(32);
  const scan = (C, known, want) => {
    const n = known.length, m = C.length, w = n + 1, open = i => known[i] === 0 || known[i] === 2; F.fill(0, 0, (m + 1) * w); B.fill(0, 0, (m + 1) * w); can.fill(0, 0, n);
    const fits = (s, L, c) => { if (s < 0 || s + L > n) return false; for (let k = s; k < s + L; k++) if (known[k] && known[k] !== c) return false; return true; };
    F[0] = 1; for (let i = 1; i <= n; i++) F[i] = F[i - 1] && open(i - 1) ? 1 : 0;
    for (let j = 1; j <= m; j++) { const [L, c] = C[j - 1], gap = j > 1 && C[j - 2][1] === c, o = j * w, p = o - w; for (let i = 1; i <= n; i++) { const s = i - L; F[o + i] = F[o + i - 1] && open(i - 1) || s >= 0 && (gap ? s > 0 && open(s - 1) && F[p + s - 1] : F[p + s]) && fits(s, L, c) ? 1 : 0; } }
    if (!F[m * w + n]) return null;
    B[m * w + n] = 1; for (let i = n - 1; i >= 0; i--) B[m * w + i] = B[m * w + i + 1] && open(i) ? 1 : 0;
    for (let j = m - 1; j >= 0; j--) { const [L, c] = C[j], gap = j < m - 1 && C[j + 1][1] === c, o = j * w, q = o + w; for (let i = n - 1; i >= 0; i--) { const e = i + L; B[o + i] = B[o + i + 1] && open(i) || e <= n && (gap ? e < n && open(e) && B[q + e + 1] : B[q + e]) && fits(i, L, c) ? 1 : 0; } }
    const starts = want ? C.map(() => []) : null;
    for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) if (F[j * w + i] && B[j * w + i + 1] && open(i)) can[i] |= 4;
    for (let j = 0; j < m; j++) { const [L, c] = C[j], g0 = j > 0 && C[j - 1][1] === c, g1 = j < m - 1 && C[j + 1][1] === c, o = j * w, q = o + w; for (let s = 0; s + L <= n; s++) { const e = s + L; if ((g0 ? s > 0 && open(s - 1) && F[o + s - 1] : F[o + s]) && (g1 ? e < n && open(e) && B[q + e + 1] : B[q + e]) && fits(s, L, c)) { for (let k = s; k < e; k++) can[k] |= 1 << c; if (want) starts[j].push(s); } } }
    return want ? starts : true;
  };
  const ONE = { 2: 1, 4: 2, 8: 3, 16: 4 };
  /* Every square of a line that is the same in all arrangements. Returns null when the line is impossible. Answers are kept, because the same lines come back often. */
  let memo = new Map();
  const logic3 = (clue, known) => {
    const key = clue.join('.') + '|' + known.join(''), hit = memo.get(key); if (hit !== undefined) return hit;
    const r = scan(clue, known) ? known.map((v, i) => v || ONE[can[i]] || 0) : null; if (memo.size > 20000) memo = new Map(); memo.set(key, r); return r;
  };
  const lineLogic = (clue, known) => logic3(pairs(clue), known);

  /* ---------- whole grids ---------- */
  const lines = (sol, n, f) => ({ r: range(n).map(r => f(sol.slice(r * n, r * n + n))), c: range(n).map(c => f(range(n).map(r => sol[r * n + c]))) });
  const clues = (sol, n) => lines(sol, n, runs);
  const cellsOf = (k, n) => range(n).map(i => k < n ? k * n + i : i * n + k - n), clueOf = (cl, k, n) => k < n ? cl.r[k] : cl.c[k - n];
  /* Line logic until nothing changes: only lines that got a new square are looked at again. null: the clues contradict each other. Squares that stay 0 cannot be found by line logic. */
  const solve = (cl, n, start) => {
    const g = start ? [...start] : Array(n * n).fill(0), C = range(2 * n).map(k => pairs(clueOf(cl, k, n))), todo = new Uint8Array(2 * n).fill(1), q = range(2 * n);
    for (let h = 0; h < q.length; h++) {
      const k = q[h]; todo[k] = 0; const old = Array(n); let open = false; for (let i = 0; i < n; i++) if (!(old[i] = g[k < n ? k * n + i : i * n + k - n])) open = true;
      const now = logic3(C[k], old); if (!now) return null; if (!open) continue;
      for (let i = 0; i < n; i++) if (old[i] !== now[i]) { g[k < n ? k * n + i : i * n + k - n] = now[i]; const x = k < n ? n + i : i; if (!todo[x]) { todo[x] = 1; q.push(x); } }
    }
    return g;
  };
  /* Checks a puzzle that did not come from this file. Returns { ok, code, ... }: size, clue, sum, clash (impossible), many (needs a guess). */
  const validate = (cl, n) => {
    if (!Number.isInteger(n) || n < 2 || n > 30 || !Array.isArray(cl?.r) || !Array.isArray(cl?.c) || cl.r.length !== n || cl.c.length !== n) return { ok: false, code: 'size' };
    const total = {}; for (let k = 0; k < 2 * n; k++) {
      const c = clueOf(cl, k, n), bad = { ok: false, code: 'clue', line: k }; if (!Array.isArray(c)) return bad; const p = pairs(c); if (p.some(x => !Array.isArray(x) || !Number.isInteger(x[0]) || x[0] < 1 || x[0] > n || x[1] !== 1)) return bad;
      if (p.reduce((a, x, i) => a + x[0] + (i && p[i - 1][1] === x[1] ? 1 : 0), 0) > n) return bad; for (const x of p) total[x[1]] = (total[x[1]] || 0) + (k < n ? x[0] : -x[0]);
    }
    if (Object.values(total).some(Boolean)) return { ok: false, code: 'sum' }; const g = solve(cl, n); if (!g) return { ok: false, code: 'clash' };
    const open = g.flatMap((v, i) => v ? [] : [i]); return open.length ? { ok: false, code: 'many', open } : { ok: true, sol: g.map(fillOf) };
  };

  /* ---------- fingerprints ---------- */
  const turns = (g, n) => { const at = [(r, c) => [r, c], (r, c) => [c, n - 1 - r], (r, c) => [n - 1 - r, n - 1 - c], (r, c) => [n - 1 - c, r]], all = at.flatMap(f => [f, (r, c) => f(r, n - 1 - c)]); return all.map(f => { let s = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const [y, x] = f(r, c); s += g[y * n + x]; } return s; }); };
  /* the same text for a picture and all its turned and mirrored copies */
  const print = (g, n) => turns(g, n).sort()[0];

  /* ---------- level maker ---------- */
  const CAP = 600, DATA = () => window.ApneNonogramLevels || {};
  /* attempt t of level n: a picture, or null when it is no good. The numbers must never change: saved games and levels.js depend on them. */
  const draft = (n, level, t) => {
    const R = rng(n * 1000003 + level * 7919 + t * 104729), half = Math.ceil(n / 2), sym = R() < .72, d = n === 5 ? .58 : .5, g = Array(n * n).fill(0);
    const put = (r, c, v) => { g[r * n + c] = v; if (sym) g[r * n + n - 1 - c] = v; };
    for (let r = 0; r < n; r++) for (let c = 0; c < (sym ? half : n); c++) put(r, c, R() < d ? 1 : 0);
    if (n > 5) for (let pass = 0; pass < 2; pass++) { /* smooth noise into solid shapes */
      const o = [...g]; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { let k = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if ((x || y) && r + y >= 0 && r + y < n && c + x >= 0 && c + x < n) k += o[(r + y) * n + c + x]; g[r * n + c] = k >= 5 ? 1 : k <= 2 ? 0 : o[r * n + c]; }
      if (pass === 0) for (let k = 0; k < n * 1.3; k++) { const r = Math.floor(R() * n), c = Math.floor(R() * (sym ? half : n)); put(r, c, 1 - g[r * n + c]); }
    }
    const fill = g.reduce((a, b) => a + b, 0) / (n * n); if (fill < .38 || fill > .74) return null;
    const cl = clues(g, n), empty = cl.r.filter(x => !x[0]).length + cl.c.filter(x => !x[0]).length; return empty > (n > 5 ? 2 : 0) ? null : { sol: g, cl };
  };
  const good = p => { if (!p) return false; const s = solve(p.cl, Math.sqrt(p.sol.length)); return !!s && !s.includes(0); };
  /* a staircase: always solvable. Only used if the generator should ever give up. */
  const spare = n => { const sol = range(n * n).map(i => +(i % n <= Math.floor(i / n))); return { sol, cl: clues(sol, n), tries: CAP, spare: true }; };
  const hint = (kind, level) => { const s = DATA()[kind]?.t; return s && level * 2 <= s.length ? parseInt(s.slice(level * 2 - 2, level * 2), 36) : null; };
  /* from: the first attempt to look at. gen 1 is the game before levels.js, where a few small levels came up twice. */
  const make = (n, level, gen = 2, from = 0) => {
    const known = gen > 1 ? hint(n, level) : null; if (known !== null) { const p = draft(n, level, known); if (p) return { ...p, tries: 1 }; }
    for (let t = from; t < from + CAP; t++) { const p = draft(n, level, t); if (good(p)) return { ...p, t, tries: t + 1 }; } return spare(n);
  };
  /* did this level get another picture in the second generator? */
  const moved = (kind, level) => !!DATA()[kind]?.x?.includes(level);

  /* ---------- deductions with a reason ----------
     tech: empty, full, done, overlap, reach, forced, combine. Every answer holds only squares that the reason really proves. */
  const TECH = ['empty', 'full', 'done', 'overlap', 'reach', 'forced', 'combine'];
  const why = (clue, known) => {
    const C = pairs(clue), n = known.length, now = logic3(C, known); if (!now) return { tech: 'clash' }; const news = now.flatMap((v, i) => v && !known[i] ? [i] : []); if (!news.length) return null;
    const sum = C.reduce((a, x) => a + x[0], 0), gaps = C.filter((x, i) => i && C[i - 1][1] === x[1]).length, slack = n - sum - gaps, had = known.filter(v => fillOf(v)).length, blank = known.every(v => !v);
    const out = (tech, cells, more = {}) => ({ tech, cells, now, sum, gaps, slack, touch: C.some((x, i) => i && C[i - 1][1] !== x[1]), ...more });
    if (!sum) return out('empty', news); if (!slack) return out('full', news); if (had === sum) return out('done', news);
    const st = scan(C, known, true).map(l => [l[0], l[l.length - 1]]), over = [], own = new Set();
    C.forEach(([L], j) => { const [a, b] = st[j]; for (let i = b; i < a + L; i++) if (!known[i]) { over.push(i); own.add(j); } });
    const far = news.filter(i => now[i] === 2 && !C.some(([L], j) => i >= st[j][0] && i < st[j][1] + L)), run = [...own][0];
    if (over.length) return out(blank ? 'overlap' : 'forced', [...new Set(over)], { st, runs: [...own], run });
    if (far.length) return out('reach', far, { st }); return out('combine', news, { st });
  };
  /* the first and the last arrangement of a line, and all of them when they are few */
  const arrange = (clue, known, max = 6) => {
    const C = pairs(clue), n = known.length, all = []; if (!scan(C, known)) return { all, more: false };
    const go = (j, i, g) => { if (all.length > max) return; if (j === C.length) { for (let k = i; k < n; k++) if (fillOf(known[k])) return; all.push(g.map(v => v || 2)); return; }
      const [L, c] = C[j]; for (let s = i; s + L <= n; s++) { const e = s + L, gap = j + 1 < C.length && C[j + 1][1] === c; let ok = !(gap && (e >= n || fillOf(known[e]))); for (let k = s; ok && k < e; k++) if (known[k] && known[k] !== c) ok = false; if (ok) { const h = [...g]; for (let k = s; k < e; k++) h[k] = c; go(j + 1, gap ? e + 1 : e, h); } if (fillOf(known[s])) return; } };
    go(0, 0, Array(n).fill(0)); if (all.length <= max) return { all, more: false };
    /* too many to show: pushed to the start, and pushed to the end */
    const st = scan(C, known, true), put = f => { const h = Array(n).fill(2); C.forEach(([L, c], j) => { const s = f(st[j]); for (let k = s; k < s + L; k++) h[k] = c; }); return h; };
    return { all: [put(l => l[0]), put(l => l[l.length - 1])], more: true };
  };

  /* ---------- how hard is it? ----------
     Solves the way a person does: easy reasons first, harder ones only when nothing else is left. */
  const NAMES = ['Beginner', 'Easy', 'Medium', 'Hard', 'Expert', 'Master'], COST = { empty: 1, full: 1, done: 1, overlap: 1.5, reach: 3, forced: 2.5, combine: 6 };
  const analyse = (cl, n) => {
    const g = Array(n * n).fill(0), C = range(2 * n).map(k => clueOf(cl, k, n)), used = {}; let left = n * n, rounds = 0, work = 0, start = 0, narrow = 0;
    while (left && rounds < 400) {
      const list = []; for (let k = 0; k < 2 * n; k++) { const idx = cellsOf(k, n), known = idx.map(i => g[i]); if (!known.includes(0)) continue; const w = why(C[k], known); if (w?.tech === 'clash') return null; if (w) list.push([TECH.indexOf(w.tech), idx, w]); }
      if (!list.length) return null; const low = Math.min(...list.map(x => x[0])), cut = low < 4 ? 3 : low < 6 ? 5 : 6, now = list.filter(x => x[0] <= cut); rounds++; if (now.length < 3) narrow++;
      for (const [, idx, w] of now) for (const i of w.cells) if (!g[idx[i]]) { g[idx[i]] = w.now[i]; left--; work += COST[w.tech]; used[w.tech] = (used[w.tech] || 0) + 1; if (rounds === 1) start++; }
    }
    if (left) return null; const P = C.map(pairs), many = P.reduce((a, c) => a + c.length, 0) / (2 * n), fill = P.slice(0, n).flat().reduce((a, x) => a + x[0], 0) / (n * n);
    /* size, reasons, rounds, how much is given away at the start, many small runs, few ways to go on */
    const score = Math.round((Math.log2(n / 5) * 21 + (work / (n * n) - 1) * 17 + rounds * 1.7 + (1 - start / (n * n)) * 18 + (many - 1) * 5 + narrow / rounds * 9 + Math.max(0, .55 - fill) * 20) * 10) / 10;
    return { score, level: rank(score), rounds, start: start / (n * n), fill, runs: many, used };
  };
  const STEPS = [16, 32, 54, 76, 100], rank = s => STEPS.filter(x => s >= x).length;
  const rating = (kind, level) => { const s = DATA()[kind]?.d; return s && level <= s.length ? +s[level - 1] : null; };
  /* ---------- pictures: drawn for Apne Games, each one checked to be solvable by line logic ---------- */
  /* Every sign except the dot is a filled square. The signs and the list behind a picture only colour it once it is solved:
     the main colour, the colours of a and b, and areas [first row, first column, last row, last column, colour]. */
  const PICS = [
    ['diya', 'Diya', `
....#.....
....##....
...####...
...####...
....##....
##########
##########
.########.
..######..
...####...`, ['#a8572a'], [[0, 0, 4, 9, '#f2901e'], [2, 4, 3, 5, '#ffd76a']]],
    ['kite', 'Kite', `
....##....
...####...
..######..
.########.
..######..
...####...
....##....
.....#....
....##....
.....###..`, ['#d63a3f'], [[0, 5, 6, 9, '#f2b01e'], [7, 0, 9, 9, '#76818f']]],
    ['mango', 'Mango', `
...####...
.#####....
...#......
.######...
########..
#########.
##########
##########
##########
.#######..`, ['#f2b01e'], [[4, 0, 9, 2, '#ee8420'], [0, 0, 1, 9, '#35a35a'], [2, 0, 2, 9, '#8b5a34']]],
    ['chai', 'Cup of chai', `
...#..#...
...#..#...
..........
########..
##########
########.#
##########
########..
.######...
##########`, ['#c2543a'], [[0, 0, 1, 9, '#9fb0bb'], [3, 0, 3, 7, '#dba36b'], [9, 0, 9, 9, '#8b5a34']]],
    ['umbrella', 'Umbrella', `
....##....
..######..
.########.
##########
##########
....#.....
....#.....
....#.....
.#..#.....
.####.....`, ['#2f78d4'], [[0, 2, 4, 3, '#f2b01e'], [0, 6, 4, 7, '#f2b01e'], [5, 0, 9, 9, '#7a4a2b']]],
    ['fish', 'Fish', `
..####....
.######..#
##.######.
#########.
#########.
#########.
.######.##
..####...#
...##.....
...#......`, ['#ee8420'], [[0, 8, 8, 9, '#d63a3f'], [8, 0, 9, 7, '#d63a3f'], [3, 3, 5, 4, '#ffc45c']]],
    ['bell', 'Temple bell', `
....##....
...#..#...
...####...
..######..
..######..
..######..
.########.
##########
....##....
....##....`, ['#e0a32a'], [[0, 0, 1, 9, '#8b5a34'], [7, 0, 7, 9, '#b87900'], [8, 0, 9, 9, '#8b5a34']]],
    ['house', 'House', `
....##..#.
...######.
..#######.
.#########
##########
.#######..
.##..###..
.##..#.#..
.##..###..
.##..###..`, ['#dba36b'], [[0, 0, 4, 9, '#c5313c'], [0, 8, 1, 8, '#76818f']]],
    ['cat', 'Cat', `
#...#.....
#####....#
#.#.#....#
#####...##
.###...##.
.#######..
.#######..
.#######..
.##...##..
.##...##..`, ['#ee8420'], [[1, 8, 4, 9, '#c96a12'], [5, 3, 8, 5, '#ffc45c']]],
    ['boat', 'Sailing boat', `
....#.....
....##....
....###...
.##.####..
###.#####.
###.######
....#.....
##########
.########.
..######..`, ['#8b5a34'], [[0, 0, 5, 3, '#d63a3f'], [0, 5, 5, 9, '#2f78d4'], [0, 4, 6, 4, '#5b3a22']]],
    ['elephant', 'Elephant', `
...............
....#######....
..###########..
.#############.
.##############
###.###########
############.##
###########..#.
##.########..#.
##.########..#.
##.########....
##.###.####....
.#.###..###....
.#.###..###....
##.###..###....`, ['#76818f'], [[1, 5, 4, 9, '#d63a3f'], [5, 5, 5, 9, '#f2b01e']]],
    ['auto', 'Auto rickshaw', `
...............
...#########...
..###########..
..#...##....##.
.##...##.....#.
.#....##.....##
.#....##.....##
###############
###############
###############
###############
##...#####...##
#.###.###.###.#
..###.....###..
..###.....###..`, ['#f2b01e'], [[0, 0, 6, 14, '#1f7a4a'], [11, 2, 14, 5, '#2b2733'], [11, 9, 14, 12, '#2b2733']]],
    ['butterfly', 'Butterfly', `
....#.....#....
....##...##....
###...#.#...###
#####.###.#####
######.#.######
##..#######..##
##..#######..##
###############
.#############.
...####.####...
..#####.#####..
..##.##.##.##..
..#####.#####..
...###...###...
....#.....#....`, ['#7b44b4'], [[8, 0, 14, 14, '#e0558f'], [0, 4, 1, 10, '#2b2733'], [2, 7, 13, 7, '#2b2733']]],
    ['camel', 'Camel', `
.###...........
####....##.....
#####..####....
...##.######...
...##########..
...###########.
...############
....##########.
.....######.##.
.....##..##.##.
.....##..##.##.
.....#....#..#.
.....#....#..#.
.....#....#..#.
.....##...##.##`, ['#d39a5c'], [[2, 7, 4, 10, '#d63a3f'], [5, 4, 5, 11, '#f2b01e'], [14, 0, 14, 14, '#7a4a2b']]],
    ['owl', 'Owl', `
.#...........#.
.###.......###.
.#############.
.##..#####..##.
.#.##.###.##.#.
.#.##.###.##.#.
.##..##.##..##.
.######.######.
##.#########.##
##..#.#.#.#.###
###.#######.###
###..#.#.#..###
.###.#####.###.
..###########..
....###.###....`, ['#8b5a34'], [[9, 4, 13, 10, '#dba36b'], [6, 7, 7, 7, '#ee8420'], [14, 0, 14, 14, '#ee8420']]],
    ['train', 'Steam engine', `
..###..........
....###........
.....##........
.....##..######
.....##...####.
.##..##...#..#.
.##.####..#..#.
#############..
##############.
##############.
##############.
###############
#.##.###.##.##.
.####.#.####...
..##.....##....`, ['#1f6b46'], [[0, 0, 3, 6, '#9fb0bb'], [3, 9, 5, 14, '#d63a3f'], [12, 0, 14, 14, '#2b2733']]],
    ['tree', 'Banyan tree', `
.....#####.....
...#########...
.#############.
###############
###############
###############
.##.#######.##.
.#..##.##.#..#.
.#...#####...#.
.#...#####...#.
.#....###....#.
.#....###....#.
.#...#####...#.
....#######....
###############`, ['#35a35a'], [[6, 0, 14, 14, '#8b5a34'], [6, 0, 6, 14, '#1f6b46'], [14, 0, 14, 14, '#1f6b46']]],
    ['rocket', 'Rocket', `
.......#.......
......###......
.....#####.....
.....#####.....
....##...##....
....#..#..#....
....##...##....
....#######....
....#######....
...#########...
..###########..
.#############.
####.#####.####
###...###...###
.......#.......`, ['#8595a5'], [[0, 0, 3, 14, '#d63a3f'], [9, 0, 13, 3, '#d63a3f'], [9, 11, 13, 14, '#d63a3f'], [14, 0, 14, 14, '#f2b01e']]],
    ['rose', 'Rose', `
..####....
.######...
.######...
.######...
..####....
...aa..aa.
.aaaa.aaa.
aaaaaaaa..
...aaaa...
...aa.....`, ['#c9264f','#0b7f5f']],
    ['melon', 'Watermelon', `
##........
###.......
####......
#.###.....
#####a....
##.###a...
######ab..
.####aab..
..aaaab...
...bbb....`, ['#d62e4a','#7a8c1f','#0b6b41']],
    ['mushroom', 'Mushroom', `
...####...
.########.
.##aa####.
###aa##aa#
#######aa#
#aa#######
..bbbbbb..
...bbbb...
...bbbb...
..bbbbbb..`, ['#c5313c','#d98a00','#7a5a3a']],
    ['lolly', 'Ice lolly', `
...####...
..######..
..######..
..aaaaaa..
..aaaaaa..
..aaaaaa..
..######..
..######..
....bb....
....bb....`, ['#d02f6b','#d98a00','#7a4a22']],
    ['parrot', 'Parrot', `
.......###.....
......#####....
.....###.##bb..
.....#######bb.
....#######..b.
...########....
..##aa#####....
..#aaaa####....
.##aaaaa###....
.##aaaaa##.....
.###aaa###.....
.###.####......
bbbbbbbbbbbbbbb
###..b.b.......
##.............`, ['#0b7f5f','#d98a00','#b8322a']],
    ['lotus', 'Lotus', `
.......#.......
......###......
......###......
..#..#####..#..
..##.#####.##..
..############.
.##.#######.##.
###.##aaa##.###
####.#aaa#.####
.####.aaa.####.
..###########..
....#######....
bbbbbbbbbbbbbbb
.bbbbbbbbbbbbb.
...bbb...bbb...`, ['#c2347f','#d98a00','#0b7f5f']]
  ];
  const art = PICS.map(([id, name, t, pal, areas = []]) => {
    const l = [...t.replace(/\s/g, '')], n = Math.sqrt(l.length), sol = l.map(c => +(c !== '.')), paint = l.map(c => c === '.' ? '' : pal[{ '#': 0, a: 1, b: 2 }[c]]);
    for (const [r0, c0, r1, c1, col] of areas) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (sol[r * n + c]) paint[r * n + c] = col; return { id, name, n, sol, paint, cl: clues(sol, n) };
  });
  window.ApneNonogramRules = { make, draft, solve, validate, clues, lineLogic, logic3, runs, pairs, print, turns, why, arrange, analyse, rating, moved, NAMES, TECH, STEPS, CAP, art };
})();
