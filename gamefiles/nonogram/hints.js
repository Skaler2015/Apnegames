/* Nonogram for Apne Games: hints that teach. A hint names a line, says why something is certain, shows the arrangements that still fit, and only then the squares.
   It is found from the numbers and from the marks on the board. When it needs the finished picture (a mark that no single line can prove wrong), it says so. */
(() => {
  'use strict';
  window.ApneNonogramHints = G => {
    const R = window.ApneNonogramRules, V = G.V, T = G.T, right = i => { const v = G.g[i]; return !v || (v === 2 ? !G.puz.sol[i] : G.puz.sol[i] === v); };
    const place = k => T(k < G.n ? 'Row {0}' : 'Column {0}', k % G.n + 1);
    /* the numbers of a line; in a colour puzzle each one stands in its colour */
    const numbers = k => { const c = V.clue(k), s = V.shade(); return G.puz.color ? c.length ? c.map(([l, v]) => `<i class="chip" style="background:${s[v]};color:${V.onto(s[v])}">${l}</i>`).join(' ') : '0' : c.join(' '); };
    /* the squares of a line as the player sees them: automatic crosses count as crosses */
    const seen = k => { const l = V.line(k); if (!G.auto()) return l; const n = G.n, c = V.cells(k); return l.map((v, j) => v || (V.ok[Math.floor(c[j] / n)] || V.ok[n + c[j] % n] ? 2 : 0)); };
    const find = () => {
      const n = G.n, lines = [...Array(2 * n).keys()];
      /* first the marks that are already there */
      const clash = lines.find(k => !R.logic3(R.pairs(V.clue(k)), V.line(k))); if (clash !== undefined) return { k: clash, tech: 'clash', cells: V.cells(clash).filter(i => !right(i)), val: [], level: 1 };
      const bad = G.g.flatMap((v, i) => right(i) ? [] : [i]); if (bad.length) return { k: Math.floor(bad[0] / n), tech: 'mark', cells: bad.filter(i => Math.floor(i / n) === Math.floor(bad[0] / n)), val: [], level: 1 };
      /* the easiest reason that brings something new; among equals the one that shows the most */
      let best = null; for (const k of lines) { const w = R.why(V.clue(k), seen(k)); if (!w || !w.cells) continue; const p = R.TECH.indexOf(w.tech); if (!best || p < best.p || p === best.p && w.cells.length > best.w.cells.length) best = { k, w, p }; }
      if (!best) return null; const idx = V.cells(best.k); return { k: best.k, tech: best.w.tech, w: best.w, cells: best.w.cells.map(i => idx[i]), val: best.w.cells.map(i => best.w.now[i]), level: 1 };
    };
    const NAMES = { empty: 'Empty line', full: 'Full line', done: 'Completed line', overlap: 'Simple overlap', reach: 'Out of reach', forced: 'Forced squares', combine: 'Comparing arrangements', clash: 'Contradiction', mark: 'A wrong mark' };
    const reason = h => {
      const w = h.w, n = G.n, run = w?.run === undefined ? 0 : R.pairs(V.clue(h.k))[w.run][0];
      if (h.tech === 'clash') return T('With the marks on the board there is no way left to place {0} in this line. At least one mark here must be wrong.', numbers(h.k));
      if (h.tech === 'mark') return T('One of the marks in this line does not fit the picture. No single line proves it yet: this comes from comparing with the answer.');
      const t = { empty: () => T('The clue is 0, so every square of this line is empty.'), full: () => w.gaps ? T('{0} filled squares and {1} gaps between them make {2}. That is the whole line, so there is only one way.', w.sum, w.gaps, n) : T('{0} filled squares are the whole line, so there is only one way.', w.sum), done: () => T('All {0} filled squares of this line are already there, so the rest is empty.', w.sum),
        overlap: () => T('The block of {0} can move by {1} at most. Push it to one end, then to the other: the squares that are covered both times are filled.', run, w.slack), reach: () => T('Look at the squares you know and try to reach these squares with a block. None is long enough, so they are empty.'), forced: () => T('The marks you have made leave few places for the block of {0}. All of them cover these squares.', run), combine: () => T('Compare every arrangement that still fits this line. These squares are the same in all of them.') }[h.tech]();
      return t + (w.touch && h.tech !== 'empty' ? ' ' + T('Blocks of different colours may touch. Blocks of the same colour need a gap.') : '');
    };
    /* the arrangements that still fit, as small rows; the last row shows what they have in common */
    const picture = h => {
      if (!h.w || h.tech === 'empty' || h.tech === 'done') return ''; const n = G.n, s = V.shade(), a = R.arrange(V.clue(h.k), seen(h.k)); if (!a.all.length || a.all.length < 2 && h.tech !== 'full') return ''; const u = 10, rows = [...a.all.map(l => [l, 0]), [a.all[0].map((v, i) => a.all.every(l => l[i] === v) && h.w.now[i] === v ? v : 0), 1]], H = rows.length * (u + 3) + 5;
      return `<svg class="ways" viewBox="0 0 ${n * u + 2} ${H}" role="img" aria-label="${T(a.more ? 'Two of the arrangements that fit, and the squares they share' : 'All arrangements that fit, and the squares they share')}">${rows.map(([l, sum], r) => { const y = r * (u + 3) + (sum ? 5 : 1); return l.map((v, i) => `<rect x="${i * u + 1.5}" y="${y}" width="${u - 1}" height="${u - 1}" rx="1.500" fill="${v && v !== 2 ? s[v] : 'none'}" stroke="${sum ? '#c46a00' : '#8b8f94'}" stroke-width="${sum ? 1.2 : .6}"/>${v === 2 ? `<path d="M${i * u + 4} ${y + 2.500}l4 4m0-4l-4 4" stroke="#6d7378" stroke-width="1" fill="none"/>` : ''}`).join(''); }).join('')}</svg>`;
    };
    /* what the note under the board says at each step */
    const note = h => {
      const head = `<b>${place(h.k)}: ${numbers(h.k)}</b>`; if (h.level === 1) return `${head} ${h.tech === 'clash' || h.tech === 'mark' ? T('Look at your marks in this line again.') : T('Look here. Something in this line is certain.')}`;
      return `<b class="tech">${T(NAMES[h.tech])}</b> ${head}<span>${reason(h)}</span>${h.level > 1 ? picture(h) : ''}`;
    };
    const spoken = h => `${place(h.k)}. ${h.level > 1 ? T(NAMES[h.tech]) + '. ' + reason(h).replace(/<[^>]+>/g, '') : T('Look here. Something in this line is certain.')}`;
    return { find, note, spoken, place, numbers, NAMES };
  };
})();
