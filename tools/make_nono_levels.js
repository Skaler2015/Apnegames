/* Chooses one attempt of the generator for every Nonogram level, so that no two levels show the same picture (turned and mirrored copies count as the same),
   and rates each level. Writes gamefiles/nonogram/levels.js for the game and app/data/nono_levels.php for the server's check of results.
   Run after make_nono_art.js: node tools/make_nono_levels.js        Only a report: node tools/make_nono_levels.js --dry */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), dry = process.argv.includes('--dry');
global.window = {}; require(root + '/gamefiles/nonogram/engine.js'); const R = window.ApneNonogramRules, COUNT = { 5: 1000, 10: 1000, 15: 1000, 20: 1000, 25: 500, color: 1000 }, out = {};
for (const [kind, count] of Object.entries(COUNT)) {
  const n = kind === 'color' ? 10 : +kind, seen = new Map(), mk = (l, from) => kind === 'color' ? R.make3(l, 1, from) : R.make(n, l, 1, from), moved = [], pairs = []; let t = '', d = '', far = 0; const score = [], t0 = Date.now();
  for (let l = 1; l <= count; l++) {
    let p = mk(l, 0), id = R.print(p.sol, n), again = 0; if (seen.has(id)) pairs.push([seen.get(id), l]);
    while (seen.has(id)) { if (p.spare || ++again > 200) throw Error(`no new picture for ${kind} ${l}`); p = mk(l, p.t + 1); id = R.print(p.sol, n); }
    if (p.spare || p.t > 1295) throw Error(`gave up at ${kind} ${l}`); if (again) moved.push(l); seen.set(id, l); far = Math.max(far, p.t); const a = R.analyse(p.cl, n); if (!a) throw Error('not solvable ' + kind + l);
    t += p.t.toString(36).padStart(2, '0'); d += a.level; score.push(a.score);
  }
  score.sort((a, b) => a - b); console.log(kind.padEnd(6), 'levels', count, '| repeated in the old game', pairs.length, '| most attempts', far + 1, '| score', [0, .1, .25, .5, .75, .9, .999].map(q => score[Math.floor(q * count)]).join(' '), '|', R.NAMES.map((x, i) => x + ' ' + [...d].filter(c => +c === i).length).join(', '), '|', Date.now() - t0, 'ms'); if (dry) console.log('  first repeats', pairs.slice(0, 8).join(' | '));
  out[kind] = { t, d, x: moved };
}
if (!dry) {
  fs.writeFileSync(root + '/gamefiles/nonogram/levels.js', '/* Made by tools/make_nono_levels.js, do not edit by hand. t: the attempt of the generator, two signs a level. d: difficulty 0 to 5. x: levels that repeated an earlier picture in the old game. */\nwindow.ApneNonogramLevels = ' + JSON.stringify(out).replace(/"(t|d|x|color)":/g, '$1:') + ';\n');
  global.window.ApneNonogramArt = undefined; require(root + '/gamefiles/nonogram/art.js'); const pics = {}; for (const a of R.art) pics[a.id] = a.sol.join(''); for (const c of window.ApneNonogramArt.cards) for (const p of c[2]) pics[p[0]] = [...p[2]].map(c => +(c !== '.' && c === c.toLowerCase())).join('');
  const hash = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 8), sols = {}, pd = {}, weeks = [], D = window.ApneNonogramLevels = out, day = i => new Date(Date.UTC(2025, 11, 29 + 7 * i)).toISOString().slice(0, 10);
  for (const [k, c] of Object.entries(COUNT)) { sols[k] = ''; for (let l = 1; l <= c; l++) sols[k] += hash((k === 'color' ? R.make3(l) : R.make(+k, l)).sol.join('')); }
  for (const id in pics) { const s = [...pics[id]].map(Number), n = Math.sqrt(s.length), a = R.art.find(a => a.id === id); pd[id] = R.analyse(a ? a.cl || R.clues(a.sol, n) : R.clues(s, n), n)?.level ?? 2; }
  /* the puzzle of the week, from the end of 2025 to 2045 */
  for (let i = 0; i < 1000; i++) weeks.push(hash(R.make(15, +day(i).replace(/-/g, '')).sol.join('')));
  const list = o => Object.entries(o).map(([k, v]) => `'${k}' => '${v}'`);
  fs.writeFileSync(root + '/app/data/nono_levels.php', "<?php\n/* Made by tools/make_nono_levels.js, do not edit by hand. The server uses it to check solved Nonogram puzzles.\n   sol: 8 signs a level, the start of sha256 of the solution. d: difficulty 0 to 5. pics and pd: the same for the pictures. weeks: the puzzle of each week from Monday 29 December 2025. */\ndefined('APNE') || exit;\nreturn ['sol' => [" + list(sols).join(",\n") + "],\n'd' => [" + list(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.d]))).join(",\n") + "],\n'pics' => [" + list(pics).map((x, i) => x.replace(/'[01-9]+'$/, m => `'${hash(m.slice(1, -1))}'`)).join(', ') + "],\n'pd' => [" + list(pd).join(', ') + "],\n'weeks' => '" + weeks.join('') + "'];\n");
}
