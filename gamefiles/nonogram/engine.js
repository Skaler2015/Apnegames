/* Nonogram for Apne Games: the rules, the level maker and the pictures. Level n of a size is always the same puzzle, made from a seeded generator and accepted only when line logic solves it. */
(() => {
  'use strict';
  /* ---------- rules ---------- */
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const runs = line => { const r = []; let k = 0; for (const v of line) { if (v === 1) k++; else if (k) { r.push(k); k = 0; } } if (k) r.push(k); return r.length ? r : [0]; };
  /* Every cell of a line that is the same in all possible arrangements. known: 0 unknown, 1 filled, 2 empty. Returns null when impossible. */
  const lineLogic = (clue, known) => {
    const n = known.length, c = clue[0] === 0 ? [] : clue, m = c.length, memo = Array((n + 2) * (m + 1)).fill(-1), can1 = Array(n).fill(false), can2 = Array(n).fill(false);
    const fits = (i, len) => { if (i + len > n || known[i + len] === 1) return false; for (let k = i; k < i + len; k++) if (known[k] === 2) return false; return true; };
    const go = (i, j) => {
      if (i >= n) return j === m; const key = i * (m + 1) + j; if (memo[key] !== -1) return memo[key]; let ok = false;
      if (known[i] !== 1 && go(i + 1, j)) { ok = true; can2[i] = true; }
      if (j < m && known[i] !== 2 && fits(i, c[j]) && go(i + c[j] + 1, j + 1)) { ok = true; for (let k = i; k < i + c[j]; k++) can1[k] = true; if (i + c[j] < n) can2[i + c[j]] = true; }
      return memo[key] = ok;
    };
    if (!go(0, 0)) return null; return known.map((v, i) => v || (can1[i] && !can2[i] ? 1 : can2[i] && !can1[i] ? 2 : 0));
  };
  const clues = (sol, n) => ({ r: [...Array(n).keys()].map(r => runs(sol.slice(r * n, r * n + n))), c: [...Array(n).keys()].map(c => runs([...Array(n).keys()].map(r => sol[r * n + c]))) });
  const solve = (cl, n, start) => {
    const g = start ? [...start] : Array(n * n).fill(0); let again = true;
    while (again) { again = false; for (let k = 0; k < 2 * n; k++) { const idx = [...Array(n).keys()].map(i => k < n ? k * n + i : i * n + k - n), old = idx.map(i => g[i]); if (!old.includes(0)) continue; const now = lineLogic(k < n ? cl.r[k] : cl.c[k - n], old); if (!now) return null; idx.forEach((i, j) => { if (g[i] !== now[j]) { g[i] = now[j]; again = true; } }); } }
    return g;
  };
  const make = (n, level) => {
    for (let t = 0; ; t++) {
      const R = rng(n * 1000003 + level * 7919 + t * 104729), half = Math.ceil(n / 2), sym = R() < .72, d = n === 5 ? .58 : .5; let g = Array(n * n).fill(0);
      const put = (r, c, v) => { g[r * n + c] = v; if (sym) g[r * n + n - 1 - c] = v; };
      for (let r = 0; r < n; r++) for (let c = 0; c < (sym ? half : n); c++) put(r, c, R() < d ? 1 : 0);
      if (n > 5) for (let pass = 0; pass < 2; pass++) { /* smooth noise into solid shapes */
        const o = [...g]; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { let k = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if ((x || y) && r + y >= 0 && r + y < n && c + x >= 0 && c + x < n) k += o[(r + y) * n + c + x]; g[r * n + c] = k >= 5 ? 1 : k <= 2 ? 0 : o[r * n + c]; }
        if (pass === 0) for (let k = 0; k < n * 1.3; k++) { const r = Math.floor(R() * n), c = Math.floor(R() * (sym ? half : n)); put(r, c, 1 - g[r * n + c]); }
      }
      const fill = g.reduce((a, b) => a + b, 0) / (n * n); if (fill < .38 || fill > .74) continue;
      const cl = clues(g, n), empty = cl.r.filter(x => !x[0]).length + cl.c.filter(x => !x[0]).length; if (empty > (n > 5 ? 2 : 0)) continue;
      const s = solve(cl, n); if (s && !s.includes(0)) return { sol: g, cl, tries: t + 1 };
    }
  };
  /* Two or three colours. Square values: 0 open, 2 crossed, 1, 3 and 4 the colours. A clue is [length, colour].
     Runs of one colour need a gap between them, runs of different colours may touch. */
  const runs3 = line => { const r = []; let k = 0; line.forEach((v, i) => { const f = v !== 0 && v !== 2; if (f && line[i - 1] === v) r[r.length - 1][0]++; else if (f) r.push([1, v]); }); return r; };
  const logic3 = (clue, known) => {
    const n = known.length, m = clue.length, memo = {}, can = Array(n).fill(0);
    const go = (i, j) => {
      if (i >= n) return j === m; const key = i * 64 + j; if (key in memo) return memo[key]; let ok = false;
      if ((!known[i] || known[i] === 2) && go(i + 1, j)) { ok = true; can[i] |= 4; }
      if (j < m) { const [L, c] = clue[j]; let fit = i + L <= n; for (let k = i; fit && k < i + L; k++) if (known[k] && known[k] !== c) fit = false;
        if (fit) { const e = i + L, gap = j + 1 < m && clue[j + 1][1] === c; if (gap ? e < n && (!known[e] || known[e] === 2) && go(e + 1, j + 1) : go(e, j + 1)) { ok = true; for (let k = i; k < e; k++) can[k] |= 1 << c; if (gap) can[e] |= 4; } } }
      return memo[key] = ok;
    };
    if (!go(0, 0)) return null; return known.map((v, i) => v || ({ 2: 1, 4: 2, 8: 3, 16: 4 })[can[i]] || 0);
  };
  const lines = (sol, n, f) => ({ r: [...Array(n).keys()].map(r => f(sol.slice(r * n, r * n + n))), c: [...Array(n).keys()].map(c => f([...Array(n).keys()].map(r => sol[r * n + c]))) });
  const clues3 = (sol, n) => lines(sol, n, runs3);
  const solve3 = (cl, n, start) => {
    const g = start ? [...start] : Array(n * n).fill(0); let again = true;
    while (again) { again = false; for (let k = 0; k < 2 * n; k++) { const idx = [...Array(n).keys()].map(i => k < n ? k * n + i : i * n + k - n), old = idx.map(i => g[i]); if (!old.includes(0)) continue; const now = logic3(k < n ? cl.r[k] : cl.c[k - n], old); if (!now) return null; idx.forEach((i, j) => { if (g[i] !== now[j]) { g[i] = now[j]; again = true; } }); } }
    return g;
  };
  /* A colour level: a level shape whose parts are painted in two or three colours */
  const make3 = level => {
    const n = 10, many = level % 2 ? 2 : 3;
    for (let t = 0; ; t++) {
      const R = rng(77003 + level * 6151 + t * 92821), base = make(n, 5000 + level * 40 + t).sol, sym = base.every((v, i) => v === base[Math.floor(i / n) * n + n - 1 - i % n]);
      const spots = Array.from({ length: many * 2 }, (_, i) => [R() * n, R() * (sym ? n / 2 : n), [1, 3, 4][i % many]]);
      const g = base.map((v, i) => { if (!v) return 0; const r = Math.floor(i / n), c = sym ? Math.min(i % n, n - 1 - i % n) : i % n; return spots.reduce((a, s) => { const d = (s[0] - r) ** 2 + (s[1] - c) ** 2; return d < a[0] ? [d, s[2]] : a; }, [1e9, 1])[1]; });
      const count = [1, 3, 4].slice(0, many).map(k => g.filter(v => v === k).length); if (Math.min(...count) < 8) continue;
      const cl = clues3(g, n), s = solve3(cl, n); if (s && !s.includes(0)) return { sol: g, cl, tries: t + 1 };
    }
  };
  /* ---------- pictures: drawn for Apne Games, each one checked to be solvable by line logic ---------- */
  /* # is the main colour, a and b are the second and third. */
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
...####...`],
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
.....###..`],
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
.#######..`],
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
##########`],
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
.####.....`],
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
...#......`],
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
....##....`],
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
.##..###..`],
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
.##...##..`],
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
..######..`],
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
##.###..###....`],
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
..###.....###..`],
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
....#.....#....`],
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
.....##...##.##`],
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
....###.###....`],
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
..##.....##....`],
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
###############`],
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
.......#.......`],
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
  const art = PICS.map(([id, name, t, pal]) => { const sol = [...t.replace(/\s/g, '')].map(c => ({ '.': 0, '#': 1, a: 3, b: 4 })[c]), n = Math.sqrt(sol.length), color = sol.some(v => v > 2); return { id, name, n, color, pal, sol, cl: color ? clues3(sol, n) : clues(sol, n) }; });
  window.ApneNonogramRules = { make, make3, solve, solve3, clues, clues3, lineLogic, logic3, runs, runs3, art };
})();
