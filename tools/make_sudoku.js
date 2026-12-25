/* Makes the puzzles for Sudoku: every one has a single solution and can be solved with the methods in engine.js.
   node tools/make_sudoku.js part <kind> <seed> <seconds> <file>   collects puzzles of one kind
   node tools/make_sudoku.js join <folder>                          writes gamefiles/sudoku/art.js */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'); global.window = {}; require(root + '/gamefiles/sudoku/engine.js'); const E = window.ApneSudokuRules, range = n => [...Array(n).keys()];
const [, , cmd, kind, seed, secs, file] = process.argv;
/* highest and lowest step needed, clues to stop at */
const WANT = { beginner: [1, 1, 46], easy: [1, 2, 40], medium: [2, 2, 28], hard: [3, 4, 25], expert: [5, 5, 23], master: [6, 6, 22], diag: [1, 4, 22], jig: [1, 4, 22] };
const joined = (area, n) => range(n).every(k => { const c = range(81).filter(i => area[i] === k), seen = new Set([c[0]]), q = [c[0]]; while (q.length) { const i = q.pop(); for (const j of [i % 9 ? i - 1 : -1, i % 9 < 8 ? i + 1 : -1, i - 9, i + 9]) if (area[j] === k && !seen.has(j)) { seen.add(j); q.push(j); } } return seen.size === c.length; });
const regions = R => { const a = range(81).map(i => Math.floor(i / 27) * 3 + Math.floor(i % 9 / 3)); let done = 0, t = 0; while (done < 46 && t++ < 40000) { const i = Math.floor(R() * 81), j = Math.floor(R() * 81); if (a[i] === a[j]) continue; const near = (x, k) => [x % 9 ? x - 1 : -1, x % 9 < 8 ? x + 1 : -1, x - 9, x + 9].some(y => a[y] === k); if (!near(i, a[j]) || !near(j, a[i])) continue; [a[i], a[j]] = [a[j], a[i]]; if (joined(a, 9)) done++; else [a[i], a[j]] = [a[j], a[i]]; } return a.join(''); };
const T = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const cages = (R, sol) => { const id = Array(81).fill(-1), out = []; for (const s of E.mix(range(81), R)) { if (id[s] >= 0) continue; const c = [s], size = [2, 2, 2, 3, 3, 3, 4][Math.floor(R() * 7)]; id[s] = out.length; while (c.length < size) { const f = E.mix(c.flatMap(i => [i % 9 ? i - 1 : -1, i % 9 < 8 ? i + 1 : -1, i - 9, i + 9]).filter(j => j >= 0 && j < 81 && id[j] < 0 && !c.some(k => sol[k] === sol[j])), R)[0]; if (f === undefined) break; id[f] = out.length; c.push(f); } out.push(c); }
  /* single cells join a neighbour where they can */
  for (let k = 0; k < out.length; k++) if (out[k].length === 1) { const s = out[k][0], f = E.mix([s % 9 ? s - 1 : -1, s % 9 < 8 ? s + 1 : -1, s - 9, s + 9].filter(j => j >= 0 && j < 81 && id[j] !== k && out[id[j]].length < 4 && !out[id[j]].some(q => sol[q] === sol[s])), R)[0]; if (f !== undefined) { out[id[f]].push(s); id[s] = id[f]; out[k] = []; } }
  return out.filter(c => c.length); };
if (cmd === 'part') {
  const R = E.rng(+seed), end = Date.now() + secs * 1000, got = [], school = {};
  while (Date.now() < end) {
    if (kind === 'killer') { const B0 = E.board('std'), sol = E.search(B0, Array(81).fill(0), 1, R).first, c = cages(R, sol); if (c.filter(x => x.length === 1).length > 4) continue; const B = E.board('killer', '', c.map(x => ({ c: x, s: x.reduce((a, i) => a + sol[i], 0) }))), r = E.rate(B, Array(81).fill(0)); if (!r || r.sol.join() !== sol.join()) continue; const m = Array(81); c.forEach((x, k) => x.forEach(i => m[i] = T[k])); got.push([r.sum, sol.join('') + '|' + m.join('')]); continue; }
    const reg = kind === 'jig' ? regions(R) : '', B = E.board(kind, reg), [lo, hi, stop] = WANT[kind], sol = E.search(B, Array(81).fill(0), 1, R, 60000).first; if (!sol) continue; const g = [...sol]; let n = 81;
    const mirror = R() < .7; for (const i of E.mix(range(81), R)) { if (n <= stop) break; if (!g[i]) continue; const j = mirror ? 80 - i : i, a = g[i], b = g[j]; g[i] = g[j] = 0; if (E.search(B, g, 2).n !== 1 || hi < 3 && !((E.rate(B, g)?.top || 9) <= hi)) { g[i] = a; g[j] = b; } else n -= i === j ? 1 : 2; }
    const r = E.rate(B, g, (s, g, m) => { if (reg || kind === 'diag' || s.t === 'full' && Math.random() < .95) return; const l = school[s.t] ||= []; if (l.length < 6 && E.every(B, g, m, s.t).length < 3) l.push([g.join(''), m.map(x => (x >> 1).toString(32).padStart(2, '0')).join('')]); });
    if (r && r.top >= lo && r.top <= hi && (kind !== 'master' || r.hard > 1)) got.push([r.sum, g.join('') + (reg ? '|' + reg : '')]);
  }
  fs.writeFileSync(file, JSON.stringify({ kind, got, school })); console.log(kind, got.length, Object.entries(school).map(([k, v]) => k + v.length).join(' '));
}
if (cmd === 'join') {
  const bank = {}, school = {}; for (const f of fs.readdirSync(kind).filter(f => f.endsWith('.json')).sort()) { const x = JSON.parse(fs.readFileSync(path.join(kind, f))); (bank[x.kind] ||= []).push(...x.got); for (const [t, l] of Object.entries(x.school)) (school[t] ||= []).push(...l); }
  const N = { diag: 30, jig: 30, killer: 30 }; for (const k in bank) { const l = [...new Map(bank[k].map(x => [x[1], x])).values()].sort((a, b) => a[0] - b[0]), n = Math.min(l.length, N[k] || 40); bank[k] = range(n).map(i => l[Math.floor(i * l.length / n)][1].replace(/^[^|]*/, s => k === 'killer' ? s : s.replace(/0/g, '.'))); console.log(k, l.length, '->', n); }
  for (const t in school) school[t] = school[t].slice(0, 3).map(([g, m]) => [g.replace(/0/g, '.'), m]);
  const scenes = fs.existsSync(__dirname + '/sudoku_scenes.js') ? require('./sudoku_scenes.js') : [];
  fs.writeFileSync(root + '/gamefiles/sudoku/art.js', `/* Puzzles, practice positions and travel pictures for Sudoku, made for Apne Games by tools/make_sudoku.js. Do not edit by hand. */\nwindow.ApneSudokuArt = {\nbank: ${JSON.stringify(bank).replace(/","/g, '",\n"')},\nschool: ${JSON.stringify(school).replace(/\],\[/g, '],\n[')},\nscenes: ${JSON.stringify(scenes)} };\n`); console.log(fs.statSync(root + '/gamefiles/sudoku/art.js').size, Object.keys(school).join(' '));
}
