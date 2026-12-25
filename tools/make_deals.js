/* Finds Klondike deals (draw 1) that can be won and writes them to app/data/deals.txt, one deck per line.
   Every deck is solved here and the solution is played through before it is kept. Usage: node tools/make_deals.js [count] */
const fs = require('fs'), crypto = require('crypto'), want = +(process.argv[2] || 1000), ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const rank = c => c % 13, suit = c => c / 13 | 0, red = c => suit(c) % 2;
const deal = d => { d = [...d]; const t = []; for (let i = 0; i < 7; i++) t.push({ d: d.splice(0, i), u: d.splice(0, 1) }); return { t, f: [0, 0, 0, 0], k: d.reverse() }; }; /* k: the talon in drawing order */
const fits = (t, c) => { const u = t.u, x = u[u.length - 1]; return x === undefined ? rank(c) === 12 : red(x) !== red(c) && rank(x) === rank(c) + 1; };
function solve(deck, limit) { /* every talon card can be reached when one card is drawn at a time, so draws are not part of the search */
  const seen = new Set(), path = []; let n = 0;
  const go = s => {
    if (s.f.every(x => x === 13)) return true; if (++n > limit || path.length > 160) return false;
    const key = s.f.join() + '|' + s.t.map(c => c.d.length + ':' + c.u.join('.')).sort().join('/') ; if (seen.has(key)) return false; seen.add(key);
    const mv = [], low = Math.min(...s.f), top = i => s.t[i].u[s.t[i].u.length - 1];
    for (let i = 0; i < 7; i++) { const c = top(i); if (c !== undefined && s.f[suit(c)] === rank(c)) mv.push([rank(c) <= low + 1 ? 100 : 60 + (s.t[i].u.length === 1 && s.t[i].d.length ? 20 : 0), 't', i, c, 'f']); }
    s.k.forEach(c => { if (s.f[suit(c)] === rank(c)) mv.push([rank(c) <= low + 1 ? 99 : 50, 'k', 0, c, 'f']); });
    for (let i = 0; i < 7; i++) s.t[i].u.forEach((c, x) => { if (x && !(s.f[suit(s.t[i].u[x - 1])] === rank(s.t[i].u[x - 1]))) return; if (!x && !s.t[i].d.length && rank(c) === 12) return; let em = false; for (let j = 0; j < 7; j++) if (j !== i && fits(s.t[j], c)) { if (!s.t[j].u.length) { if (em) continue; em = true; } mv.push([x ? 15 : 70 + s.t[i].d.length, 't', i, c, j]); } });
    s.k.forEach(c => { let em = false; for (let j = 0; j < 7; j++) if (fits(s.t[j], c)) { if (!s.t[j].u.length) { if (em) continue; em = true; } mv.push([30 + (rank(c) === 12 ? 5 : 0), 'k', 0, c, j]); } });
    mv.sort((a, b) => b[0] - a[0]);
    for (const [w, a, i, c, to] of mv) {
      const z = { t: s.t.map(x => ({ d: x.d, u: x.u })), f: [...s.f], k: s.k }; let run = [c];
      if (a === 'k') z.k = s.k.filter(x => x !== c); else { const o = s.t[i], x = o.u.indexOf(c); run = o.u.slice(x); z.t[i] = x || !o.d.length ? { d: o.d, u: o.u.slice(0, x) } : { d: o.d.slice(0, -1), u: [o.d[o.d.length - 1]] }; }
      if (to === 'f') z.f[suit(c)]++; else z.t[to] = { d: z.t[to].d, u: [...z.t[to].u, ...run] };
      path.push([c, to]); if (go(z)) return true; path.pop(); if (n > limit) return false; if (w === 100) return false;
    }
    return false;
  };
  return go(deal(deck)) ? path : null;
}
/* the same moves with the draws written out: '.' draws, otherwise card letter + column 0-6 or f */
const log = (deck, path) => { const stock = deck.slice(28), waste = []; let out = ''; const used = new Set();
  for (const [c, to] of path) { if (deck.indexOf(c) >= 28 && !used.has(c)) { used.add(c); while (waste[waste.length - 1] !== c) { if (stock.length) waste.push(stock.pop()); else { while (waste.length) stock.push(waste.pop()); } out += '.'; } waste.pop(); } out += ABC[c] + to; } return out; };
if (require.main === module) {
  const out = [], logs = []; let tried = 0;
  while (out.length < want) { const d = [...Array(52).keys()]; for (let i = 51; i; i--) { const j = crypto.randomInt(i + 1); [d[i], d[j]] = [d[j], d[i]]; } tried++; const p = solve(d, 3000); if (p) { out.push(d.map(c => ABC[c]).join('')); logs.push(log(d, p)); } }
  fs.writeFileSync(__dirname + '/../app/data/deals.txt', out.join('\n') + '\n'); if (process.argv[3]) fs.writeFileSync(process.argv[3], logs.join('\n') + '\n'); console.log(out.length, 'of', tried, 'tried; longest solution', Math.max(...logs.map(x => x.length)));
}
module.exports = { solve, log, ABC };
