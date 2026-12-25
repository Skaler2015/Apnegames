/* Sudoku for Apne Games: rules for every kind of board, the search for solutions, a solver that explains each step, and the puzzle maker.
   A digit set is a number with one bit for each digit. */
(() => {
  'use strict';
  const range = n => [...Array(n).keys()], bits = m => { let k = 0; for (; m; m &= m - 1) k++; return k; }, COUNT = Uint8Array.from({ length: 1024 }, (_, m) => bits(m)), list = m => { const r = []; for (let d = 1; d < 10; d++) if (m >> d & 1) r.push(d); return r; };
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* which sets of k digits add up to a sum */
  const SUMS = {}; for (let m = 2; m < 1024; m += 2) (SUMS[list(m).reduce((a, b) => a + b, 0) + '.' + COUNT[m]] ||= []).push(m);

  /* ---------- a board: its lines and areas ---------- */
  const KIND = { mini4: 4, mini6: 6 }, made = {};
  const board = (kind, reg = '', cages = null) => {
    const tag = (KIND[kind] || (['diag', 'jig', 'killer'].includes(kind) ? kind : 'std')) + reg; let B = !cages && made[tag]; if (B) return B;
    const n = KIND[kind] || 9, w = n === 4 ? 2 : 3, h = n === 9 ? 3 : 2, units = [], add = (k, i, c) => units.push({ k, i, c });
    const area = reg ? [...reg].map(Number) : range(n * n).map(i => Math.floor(Math.floor(i / n) / h) * (n / w) + Math.floor(i % n / w));
    for (let i = 0; i < n; i++) add(reg ? 'area' : 'box', i, range(n * n).filter(c => area[c] === i)); for (let i = 0; i < n; i++) add('row', i, range(n).map(k => i * n + k)); for (let i = 0; i < n; i++) add('column', i, range(n).map(k => k * n + i));
    if (kind === 'diag') { add('diagonal', 0, range(9).map(k => k * 10)); add('diagonal', 1, range(9).map(k => k * 8 + 8)); }
    const of = range(n * n).map(i => range(units.length).filter(u => units[u].c.includes(i))), sets = range(n * n).map(i => new Set(of[i].flatMap(u => units[u].c)));
    const cage = Array(n * n).fill(-1); (cages || []).forEach((g, k) => { for (const c of g.c) { cage[c] = k; for (const e of g.c) sets[c].add(e); } }); sets.forEach((s, i) => s.delete(i));
    B = { kind, n, w, h, full: (1 << n + 1) - 2, units, of, area, sees: sets, peers: sets.map(s => [...s]), cages, cage }; if (!cages) made[tag] = B; return B;
  };
  /* digits a cage still accepts */
  const room = (B, g, k) => { const c = B.cages[k]; let used = 0, r = 0; for (const i of c.c) if (g[i]) used |= 1 << g[i]; for (const m of SUMS[c.s + '.' + c.c.length] || []) if ((m & used) === used) r |= m & ~used; return r; };
  const cands = (B, g, cut) => { const rm = B.cages && B.cages.map((_, k) => room(B, g, k)); return g.map((v, i) => { if (v) return 0; let m = B.full; for (const p of B.peers[i]) if (g[p]) m &= ~(1 << g[p]); if (rm && B.cage[i] >= 0) m &= rm[B.cage[i]]; return cut ? m & ~cut[i] : m; }); };

  /* ---------- how many solutions, up to a limit ---------- */
  const search = (B, grid, limit = 2, R = null, most = 3e6) => {
    const g = [...grid], N = B.n * B.n, U = B.units.length, used = Array(U).fill(0), want = B.cages && B.cages.map(() => 0); let n = 0, first = null, second = null, work = 0;
    for (let i = 0; i < N; i++) if (g[i]) for (const u of B.of[i]) { if (used[u] >> g[i] & 1) return { n: 0, first, second }; used[u] |= 1 << g[i]; }
    if (want) for (const k in want) { want[k] = room(B, g, k); const c = B.cages[k]; if (!want[k] && (c.c.some(i => !g[i]) || c.c.reduce((a, i) => a + g[i], 0) !== c.s)) return { n: 0, first, second }; }
    const go = () => {
      if (++work > most) return; let at = -1, mask = 0, k = 11;
      for (let i = 0; i < N; i++) if (!g[i]) { let m = B.full; for (const u of B.of[i]) m &= ~used[u]; if (want && B.cage[i] >= 0) m &= want[B.cage[i]]; const q = COUNT[m]; if (q < k) { at = i; mask = m; k = q; if (q < 2) break; } }
      if (at < 0) { if (!n++) first = [...g]; else second ||= [...g]; return; } if (!k) return; const ds = list(mask); if (R) mix(ds, R);
      for (const d of ds) { g[at] = d; for (const u of B.of[at]) used[u] |= 1 << d; const q = want && B.cage[at], old = want && q >= 0 ? want[q] : 0; let ok = true; if (want && q >= 0) { want[q] = room(B, g, q); ok = !!want[q] || B.cages[q].c.every(i => g[i]) && B.cages[q].c.reduce((a, i) => a + g[i], 0) === B.cages[q].s; } if (ok) go(); if (want && q >= 0) want[q] = old; g[at] = 0; for (const u of B.of[at]) used[u] &= ~(1 << d); if (n >= limit || work > most) return; }
    };
    go(); return { n: work > most ? -1 : n, first, second };
  };

  /* ---------- the explaining solver ---------- */
  const TECH = { full: 'Last empty cell', box: 'Only place in an area', line: 'Only place in a line', one: 'Only digit left', rest: 'Rule of 45', point: 'Locked digit', pair: 'Pair', hpair: 'Hidden pair', triple: 'Triple', htriple: 'Hidden triple', xwing: 'X-Wing', xy: 'Y-Wing', sword: 'Swordfish', xyz: 'XYZ-Wing', colour: 'Two colours' };
  const RANK = { full: 1, box: 1, line: 2, one: 2, rest: 2, point: 3, pair: 3, hpair: 4, triple: 4, htriple: 4, xwing: 5, xy: 5, sword: 6, xyz: 6, colour: 6 }, ORDER = Object.keys(TECH);
  const nm = u => u.k === 'diagonal' ? 'the diagonal' : `${u.k} ${u.i + 1}`, Nm = u => { const t = nm(u); return t[0].toUpperCase() + t.slice(1); }, spot = (B, i) => `row ${Math.floor(i / B.n) + 1}, column ${i % B.n + 1}`, and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const pick = (a, k, f, from = 0, got = []) => { if (got.length === k) { f(got); return; } for (let i = from; i < a.length; i++) pick(a, k, f, i + 1, [...got, a[i]]); };
  const hits = (m, cells, mask, not = []) => cells.filter(i => m[i] & mask && !not.includes(i)).map(i => [i, m[i] & mask]);
  const FIND = {
    full(B, g, m, out) { for (const u of B.units) { const e = u.c.filter(i => !g[i]); if (e.length === 1 && u.c.length === B.n && m[e[0]]) out({ i: e[0], d: list(m[e[0]])[0], unit: u, cells: u.c, text: `${Nm(u)} has one empty cell left. Only ${list(m[e[0]])[0]} is missing.` }); } },
    box(B, g, m, out, line) { for (const u of B.units) if (['box', 'area'].includes(u.k) !== !!line) for (let d = 1; d <= B.n; d++) { const at = u.c.filter(i => m[i] >> d & 1); if (at.length === 1) out({ i: at[0], d, unit: u, cells: u.c, text: `${Nm(u)} still needs a ${d}. Every other cell in it is taken or already sees a ${d}, so there is one place left.` }); } },
    line(B, g, m, out) { FIND.box(B, g, m, out, true); },
    one(B, g, m, out) { m.forEach((x, i) => { if (COUNT[x] === 1) { const d = list(x)[0], c = B.cage[i] >= 0 && B.cages?.[B.cage[i]]; out({ i, d, cells: c ? c.c : [i], text: c ? `This cell sees the other digits, and its cage must add up to ${c.s}. Only ${d} fits.` : `Look at everything this cell sees. All digits except ${d} are already there.` }); } }); },
    rest(B, g, m, out) { if (!B.cages) return; for (const u of B.units) { const S = new Set(u.c), inside = new Set(); let sum = 0; for (const c of B.cages) if (c.c.every(i => S.has(i))) { sum += c.s; c.c.forEach(i => inside.add(i)); } for (const i of u.c) if (g[i] && !inside.has(i)) { sum += g[i]; inside.add(i); } const left = u.c.filter(i => !inside.has(i)), d = 45 - sum; if (left.length === 1 && d > 0 && d < 10 && !g[left[0]]) out({ i: left[0], d, unit: u, cells: u.c, text: `A full ${u.k} adds up to 45. Everything else in ${nm(u)} makes ${sum}, so the last cell is ${d}.` }); } },
    point(B, g, m, out) { for (const u of B.units) for (let d = 1; d <= B.n; d++) { const at = u.c.filter(i => m[i] >> d & 1); if (at.length < 2 || at.length > 3) continue; const cut = hits(m, B.peers[at[0]].filter(i => !u.c.includes(i) && at.every(a => B.sees[a].has(i))), 1 << d); if (!cut.length) continue; const v = B.units.find(v => v !== u && at.every(i => v.c.includes(i))); out({ cells: at, unit: u, mask: 1 << d, cut, text: `In ${nm(u)}, ${d} can only go in the marked cells.${v ? ` They are all in ${nm(v)} too, so the rest of ${nm(v)} cannot have a ${d}.` : ` Any cell that sees all of them cannot be ${d}.`}` }); } },
    set(B, g, m, out, k) { for (const u of B.units) { const e = u.c.filter(i => m[i] && COUNT[m[i]] <= k); if (u.c.filter(i => m[i]).length > k) pick(e, k, a => { const x = a.reduce((q, i) => q | m[i], 0); if (COUNT[x] !== k) return; const cut = hits(m, B.units.filter(v => a.every(i => v.c.includes(i))).flatMap(v => v.c).filter((i, j, z) => z.indexOf(i) === j), x, a); if (cut.length) out({ cells: [...a], unit: u, mask: x, cut, text: `In ${nm(u)}, the marked ${k === 2 ? 'two' : 'three'} cells can only hold ${and(list(x))}. Those digits are used up there, so the other cells lose them.` }); }); } },
    pair(B, g, m, out) { FIND.set(B, g, m, out, 2); }, triple(B, g, m, out) { FIND.set(B, g, m, out, 3); },
    hset(B, g, m, out, k) { for (const u of B.units) { const e = u.c.filter(i => m[i]); if (e.length <= k) continue; const ds = range(B.n).map(x => x + 1).filter(d => { const q = e.filter(i => m[i] >> d & 1).length; return q > 0 && q <= k; }); pick(ds, k, a => { const x = a.reduce((q, d) => q | 1 << d, 0), at = e.filter(i => m[i] & x); if (at.length !== k) return; const cut = hits(m, at, B.full & ~x); if (cut.length) out({ cells: at, unit: u, mask: x, cut, text: `In ${nm(u)}, ${and(a)} fit only in the marked ${k === 2 ? 'two' : 'three'} cells. So these cells hold nothing else.` }); }); } },
    hpair(B, g, m, out) { FIND.hset(B, g, m, out, 2); }, htriple(B, g, m, out) { FIND.hset(B, g, m, out, 3); },
    fish(B, g, m, out, k) { for (const [a, b] of [['row', 'column'], ['column', 'row']]) { const A = B.units.filter(u => u.k === a), C = B.units.filter(u => u.k === b), pos = i => a === 'row' ? i % B.n : Math.floor(i / B.n); for (let d = 1; d <= B.n; d++) { const L = A.map(u => u.c.filter(i => m[i] >> d & 1)).filter(x => x.length > 1 && x.length <= k); pick(L, k, s => { const at = s.flat(), over = [...new Set(at.map(pos))]; if (over.length !== k) return; const cut = hits(m, over.flatMap(p => C[p].c), 1 << d, at); if (cut.length) out({ cells: at, mask: 1 << d, cut, lines: over.map(p => C[p].c), text: `In ${k === 2 ? 'two' : 'three'} ${a}s, ${d} has places only in the same ${k === 2 ? 'two' : 'three'} ${b}s. The ${d}s of those ${b}s are inside this pattern, so the other cells there lose ${d}.` }); }); } } },
    xwing(B, g, m, out) { FIND.fish(B, g, m, out, 2); }, sword(B, g, m, out) { FIND.fish(B, g, m, out, 3); },
    wing(B, g, m, out, three) { m.forEach((x, p) => { if (COUNT[x] !== (three ? 3 : 2)) return; const near = B.peers[p].filter(i => COUNT[m[i]] === 2 && (three ? (m[i] & x) === m[i] : COUNT[m[i] & x] === 1)); pick(near, 2, ([a, b]) => { const z = m[a] & m[b]; if (COUNT[z] !== 1 || (three ? (m[a] | m[b]) !== x : (z & x) || ((m[a] | m[b]) & x) !== x)) return; const cut = hits(m, B.peers[a].filter(i => B.sees[b].has(i) && (!three || B.sees[p].has(i))), z, [p]), d = list(z)[0]; if (cut.length) out({ cells: [p, a, b], hub: p, mask: x | m[a] | m[b], cut, text: `Start at ${spot(B, p)}, which can be ${and(list(x))}. Whatever goes there, one of the marked cells must be ${d}. A cell that sees ${three ? 'all three' : 'both ends'} cannot be ${d}.` }); }); }); },
    xy(B, g, m, out) { FIND.wing(B, g, m, out, false); }, xyz(B, g, m, out) { FIND.wing(B, g, m, out, true); },
    colour(B, g, m, out) { for (let d = 1; d <= B.n; d++) { const link = {}; for (const u of B.units) { const at = u.c.filter(i => m[i] >> d & 1); if (at.length === 2) { (link[at[0]] ||= new Set()).add(at[1]); (link[at[1]] ||= new Set()).add(at[0]); } } const seen = new Set();
      for (const s of Object.keys(link).map(Number)) { if (seen.has(s)) continue; const c = { [s]: 0 }, q = [s]; while (q.length) { const i = q.pop(); seen.add(i); for (const j of link[i]) if (!(j in c)) { c[j] = 1 - c[i]; q.push(j); } } const side = k => Object.keys(c).map(Number).filter(i => c[i] === k), P = [side(0), side(1)]; if (P[0].length + P[1].length < 4) continue;
        const clash = [0, 1].find(k => P[k].some(i => P[k].some(j => B.sees[i].has(j)))); const cut = clash !== undefined ? P[clash].map(i => [i, 1 << d]) : hits(m, range(B.n * B.n), 1 << d, [...P[0], ...P[1]]).filter(([i]) => P[0].some(j => B.sees[i].has(j)) && P[1].some(j => B.sees[i].has(j)));
        if (cut.length) out({ cells: [...P[0], ...P[1]], pair: P, mask: 1 << d, cut, text: `Each link joins the only two places for ${d} in a line or box, so the two colours take turns: one colour is ${d} everywhere, the other nowhere. ${clash !== undefined ? 'Two cells of one colour see each other, so that colour is the wrong one.' : 'A cell that sees both colours cannot be ' + d + '.'}` }); } } }
  };
  class Stop extends Error {}
  const first = (B, g, m, t) => { let r = null; try { FIND[t](B, g, m, x => { r = x; throw new Stop(); }); } catch (e) { if (!(e instanceof Stop)) throw e; } return r && { t, ...r }; };
  const step = (B, g, m) => { for (const t of ORDER) { const r = first(B, g, m, t); if (r) return r; } return null; };
  const every = (B, g, m, t) => { const r = []; FIND[t](B, g, m, x => r.push({ t, ...x })); return r; };
  /* walks through the whole puzzle: null when these methods are not enough */
  const rate = (B, p, seen) => {
    const g = [...p], cut = Array(B.n * B.n).fill(0), use = {}; let left = g.filter(v => !v).length, top = 0, hard = 0;
    while (left) { const m = cands(B, g, cut); if (m.some((x, i) => !g[i] && !x)) return null; const s = step(B, g, m); if (!s) return null; seen?.(s, g, m, cut); use[s.t] = (use[s.t] || 0) + 1; const r = RANK[s.t]; if (r > top) top = r; if (r > 4) hard++; if (s.d) { g[s.i] = s.d; left--; } else for (const [i, x] of s.cut) cut[i] |= x; }
    return { top, hard, use, sum: Object.entries(use).reduce((a, [t, k]) => a + k * RANK[t] ** 2, 0), sol: g };
  };

  /* ---------- the same puzzle with another face: digits, lines and direction change, the thinking stays the same ---------- */
  const turn = (n, how) => range(n * n).map(i => { let r = Math.floor(i / n), c = i % n; if (how & 1) r = n - 1 - r; if (how & 2) c = n - 1 - c; if (how & 4) [r, c] = [c, r]; return r * n + c; });
  const vary = (kind, base, seed) => {
    const R = rng(seed * 7919 + 13), n = 9, from = turn(n, Math.floor(R() * 8)), dig = [0, ...mix(range(9).map(i => i + 1), R)], flip = R() < .5;
    if (!['diag', 'jig', 'killer'].includes(kind)) { const line = () => mix([0, 1, 2], R).flatMap(b => mix([0, 1, 2], R).map(k => b * 3 + k)), a = line(), b = line(); from.forEach((_, i) => { const r = a[Math.floor(i / 9)], c = b[i % 9]; from[i] = r * 9 + c; }); if (flip) for (let i = 0; i < 81; i++) { const j = i % 9 * 9 + Math.floor(i / 9); if (j > i) [from[i], from[j]] = [from[j], from[i]]; } }
    const [p, extra] = base.split('|'), D = kind === 'killer' ? v => flip && v ? 10 - v : v : v => dig[v], g = from.map(i => D(+p[i] || 0));
    if (kind === 'jig') return { B: board(kind, from.map(i => extra[i]).join('')), p: g };
    if (kind === 'killer') { const q = {}; from.forEach((i, to) => { (q[extra[i]] ||= []).push(to); }); return { B: board(kind, '', Object.values(q).map(c => ({ c, s: c.reduce((a, i) => a + g[i], 0) }))), p: Array(81).fill(0), sol: g }; }
    return { B: board(kind), p: g };
  };
  const small = (kind, seed) => { const B = board(kind), n = B.n, R = rng(seed * 6151 + n), sol = search(B, Array(n * n).fill(0), 1, R).first, g = [...sol], want = n === 4 ? 6 : 15; let k = n * n; for (const i of mix(range(n * n), R)) { if (k <= want) break; const v = g[i]; g[i] = 0; const r = rate(B, g); if (!r || r.top > 2) g[i] = v; else k--; } return { B, p: g, sol }; };
  /* puzzle number "seed" of a kind: always the same for everyone */
  const get = (kind, seed) => { if (KIND[kind]) return small(kind, seed); const bank = window.ApneSudokuArt.bank[kind], x = vary(kind, bank[(seed - 1) % bank.length], seed); x.sol ||= search(x.B, x.p, 1).first; return x; };
  window.ApneSudokuRules = { board, cands, search, step, first, every, rate, get, vary, TECH, RANK, ORDER, list, bits, rng, mix, spot, room, KIND };
})();
