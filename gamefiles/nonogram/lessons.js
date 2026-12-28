/* Nonogram for Apne Games: nine short lessons and a guided first puzzle. Every step follows from the numbers of its line. */
(() => {
  'use strict';
  /* [name, colour?, picture, squares already given (some lessons start partly solved: . open, x crossed, # filled), steps: [line 0-4 row, 5-9 column, text, squares, value]] */
  const LESSONS = [
    ['Rows and columns', 0, '..#..' + '..#..' + '#####' + '..#..' + '..#..', '.........................', [[2, 'The numbers on the left belong to the rows. Row 3 says 5, and the grid is 5 wide: drag across the whole row.', [10, 11, 12, 13, 14], 1], [7, 'The numbers on top belong to the columns. Column 3 says 5 as well. Fill the rest of it.', [2, 7, 17, 22], 1]]],
    ['What the numbers mean', 0, '##...' + '###..' + '####.' + '##...' + '#....', '.........................', [[5, 'A number tells you how many filled squares stand side by side. Column 1 says 5: fill all of it.', [0, 5, 10, 15, 20], 1], [0, 'Row 1 says 2, and its first square is already filled. The second one must be next to it.', [1], 1], [2, 'Row 3 says 4: four filled squares in one block, starting from the first.', [11, 12, 13], 1]]],
    ['Full lines', 0, '##.##' + '#.###' + '#####' + '###.#' + '.###.', '.........................', [[0, 'Row 1 says 2 2. Two, one gap and two make 5: the whole line. Fill the two blocks.', [0, 1, 3, 4], 1], [1, 'Row 2 says 1 3. Again 1 + gap + 3 = 5. Fill it.', [5, 7, 8, 9], 1], [3, 'Row 4 says 3 1. Fill it in the right order: first the 3, then the 1.', [15, 16, 17, 19], 1]]],
    ['Crosses', 0, '..#..' + '.###.' + '#####' + '.###.' + '..#..', '..#....#..#####..#....#..', [[0, 'Row 1 says 1, and its one square is already filled. The rest must be empty. Press Cross and mark those squares.', [0, 1, 3, 4], 2], [4, 'Row 5 is finished too. Cross out its open squares. Crosses are notes for you: they show where nothing can go.', [20, 21, 23, 24], 2], [5, 'Column 1 says 1 and has it. Cross out the open squares that are left.', [5, 15], 2]]],
    ['Gaps', 0, '#.#.#' + '##.##' + '.###.' + '#.#..' + '#####', '.........................', [[0, 'Row 1 says 1 1 1. Between two blocks there is always at least one empty square, so only one way fits.', [0, 2, 4], 1], [0, 'Now press Cross and mark the gaps of row 1.', [1, 3], 2], [1, 'Row 2 says 2 2. Choose Fill again and leave the gap in the middle.', [5, 6, 8, 9], 1]]],
    ['Overlap', 0, '####.' + '.###.' + '..###' + '.####' + '..#..', '.........................', [[0, 'Row 1 says 4. It can start at the first or at the second square. The three in the middle are filled both times.', [1, 2, 3], 1], [1, 'Row 2 says 3. Push it to the left, then to the right: only the middle square is always filled.', [7], 1], [3, 'Row 4 says 4. The three in the middle are certain again.', [16, 17, 18], 1]]],
    ['Several numbers', 0, '##.#.' + '.#.##' + '#..#.' + '##..#' + '#.###', '....................#....', [[0, 'Row 1 says 2 1. The numbers stand in the same order as the blocks: first the 2, then the 1. Four of five squares are needed, so there is one square of room, and the 2 always covers square 2.', [1], 1], [4, 'Row 5 says 1 3 and its first square is filled. 1 + gap + 3 = 5: fill the 3.', [22, 23, 24], 1], [4, 'Cross out the gap between them.', [21], 2]]],
    ['Working it out', 0, '.##..' + '.##..' + '.###.' + '##...' + '.####', '......#...........x......', [[1, 'Row 2 says 2, and square 2 is filled. A block of 2 that covers square 2 cannot reach squares 4 and 5: cross them out.', [8, 9], 2], [3, 'Row 4 says 2 and square 4 is crossed out. A 2 does not fit behind it, so it must cover square 2. Fill that one.', [16], 1], [3, 'Square 5 of row 4 cannot be used any more. Cross it out.', [19], 2]]],
    ['Colours', 1, '11333' + '1.333' + '11.33' + '.1133' + '11111', '.........................', [[0, 'In a colour puzzle every number has its own colour. Row 1 says 2 and 3. Different colours may touch, so 2 + 3 fill the whole line. Start with the first colour.', [0, 1], 1], [0, 'Now choose the second colour and fill the other three.', [2, 3, 4], 3], [4, 'Row 5 says 5 in the first colour. Change the colour back and fill it.', [20, 21, 22, 23, 24], 1]]]
  ];
  const HEART = '.#.#.' + '#####' + '#####' + '.###.' + '..#..', FIRST = [[1, 'Row 2 says 5 and the grid is 5 wide, so every square is filled. Drag across the row.', [5, 6, 7, 8, 9], 1], [2, 'Row 3 says 5 as well. Fill it too.', [10, 11, 12, 13, 14], 1], [5, 'Column 1 says 2, and it already has two. Press Cross and mark its other squares as empty.', [0, 15, 20], 2], [9, 'Column 5 is the same: two are there, so cross out the rest.', [4, 19, 24], 2], [3, 'Row 4 says 3. Both ends are crossed out, so the three in the middle are filled. Press Fill first.', [16, 17, 18], 1], [0, 'Row 1 says 1 1: two single squares with a gap between them. Only one way fits.', [1, 3], 1], [0, 'Cross out the gap between them.', [2], 2], [7, 'Column 3 says 4 and has three. Row 1 is finished, so the last one is at the bottom.', [22], 1]];
  LESSONS.push(['Your first puzzle', 0, HEART, '.'.repeat(25), FIRST]);
  const sol = s => [...s].map(c => c === '#' ? 1 : c === '.' ? 0 : +c), given = s => [...s].map(c => c === '#' ? 1 : c === 'x' ? 2 : 0);
  const make = G => {
    const T = G.T, all = LESSONS.length; let at = 0, step = 0;
    const list = () => LESSONS[at][4], done = i => G.B.les >> i & 1;
    const start = i => {
      if (!G.side) G.flush(); at = i; step = 0; const [name, color, s, g] = LESSONS[i], R = G.R, a = sol(s); G.go('idle'); G.place('tut', i, { n: 5, color: !!color, sol: a, cl: color ? R.clues3(a, 5) : R.clues(a, 5), name }, 2); G.clean(); G.g = given(g); G.slips = G.hints = 0; G.fixed.clear(); G.hi = []; G.re = []; G.ui.unpack({ variant: 'own' }); G.ui.clock = false; G.go('tut'); G.setTool(1); G.dress(); next();
    };
    const next = () => {
      const l = list(); while (step < l.length && l[step][2].every(i => G.g[i] === l[step][3])) { step++; Apne.play('good'); }
      if (step >= l.length) return finish(); G.lit = l[step][0]; const t = T(l[step][1]); G.coach(`<b>${T('Step {0} of {1}.', step + 1, l.length)}</b> ${t}`, [[T('Show me'), show], [T('Leave the lesson'), leave]]); G.say(t); G.V.paint();
    };
    const show = () => { const [, , c, v] = list()[step]; for (const i of c) { G.set(i, v); G.V.pop(i); } next(); };
    const finish = () => {
      G.lit = null; G.coach(); G.g = G.puz.sol.map((v, i) => v || (G.g[i] === 2 ? 2 : 0)); G.V.settle(); G.V.paint(); G.B.les |= 1 << at; G.B.seen = true; Apne.play('reveal'); G.write('nonogram', G.B, Apne.peek('nonogram')?.data ? (({ s, ...m }) => m)(Apne.peek('nonogram').data) : { label: '', pct: 0, over: true }); const last = at === all - 1;
      G.ui.ask(`<h2>${T(last ? 'It is a heart!' : 'Well done!')}</h2><p>${T(last ? 'That is all there is to it. Numbers, gaps and a little logic.' : 'You finished lesson {0}: {1}.', at + 1, T(LESSONS[at][0]))}</p>`, [last ? [T('Start playing'), leave] : [T('Next: {0}', T(LESSONS[at + 1][0])), () => start(at + 1)], [T('All lessons'), menu, 'alt'], ...(last ? [] : [[T('Leave the lessons'), leave, 'alt']])], false);
    };
    const leave = () => { G.B.seen = true; const c = G.ST.parse(G.B.cur || ''); G.go('idle'); if (!(G.B.runs[G.B.cur] && c && G.begin(...c))) G.begin('5', G.ST.next(G.B, '5')); };
    const menu = () => {
      const first = LESSONS.findIndex((_, i) => !done(i)), d = G.ui.ask(`<h2>${T('Lessons')}</h2><p>${T('Each one takes about a minute.')}</p><div class="opts">${LESSONS.map(([n], i) => `<button type="button" class="switch" data-les="${i}">${i + 1}. ${T(n)}<b>${done(i) ? '✓' : ''}</b><span class="vh">${done(i) ? T('Finished') : ''}</span></button>`).join('')}</div>`, [[first < 0 ? T('Start again from lesson 1') : T('Start lesson {0}', first + 1), () => start(Math.max(0, first))], [T('Skip the lessons'), () => { G.B.seen = true; if (G.kind === 'tut') leave(); else G.store(); }, 'alt']]);
      d.classList.add('big'); d.querySelectorAll('[data-les]').forEach(b => b.onclick = () => { G.ui.close(); start(+b.dataset.les); });
    };
    return { start, next, menu, leave, count: () => LESSONS.filter((_, i) => done(i)).length, all };
  };
  window.ApneNonogramLessons = make; window.ApneNonogramLessons.LESSONS = LESSONS; window.ApneNonogramLessons.read = { sol, given };
})();
