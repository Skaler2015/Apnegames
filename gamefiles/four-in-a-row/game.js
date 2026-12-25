/* Four in a Row screen for Apne Games. Rules and the computer player are in engine.js. */
(() => {
  'use strict';
  const ID = 'four-in-a-row', { land, wins } = ApneFour, NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard', friends: 'Friends' }, brain = Apne.brain(ApneFour);
  let s = null, ui, el, grid, say, job = 0, busy = false, hintC = -1, line = null;
  const pvp = () => s.mode === 'friends', turn = () => s.moves.length % 2 ? -s.first : s.first, mine = () => s && !s.over && !busy && (pvp() || turn() === 1);
  const board = () => { const b = Array(42).fill(0); let p = s.first; for (const c of s.moves) { b[land(b, c)] = p; p = -p; } return b; };
  const who = p => pvp() ? p > 0 ? 'Yellow' : 'Red' : p > 0 ? 'You' : 'Computer';
  const store = () => s && Apne.save(ID, { ...s, m: ui.pack() }, { label: `${NAME[s.mode]}, move ${s.moves.length + 1}`, over: s.over });
  function begin(mode, first) { job++; busy = false; hintC = -1; line = null; s = { mode, first, moves: [], over: false }; ui.fresh(mode); ui.clock = true; store(); draw(); reply(); }
  function draw(drop = -1) {
    const b = board(), t = turn();
    grid.list.forEach((n, i) => {
      const v = b[i], c = i % 7; n.className = (v ? v > 0 ? 'y' : 'r' : '') + (line?.includes(i) ? ' win' : '') + (c === hintC && land(b, c) === i ? ' hint' : '') + (i === drop ? ' last' : ''); n.innerHTML = v ? '<i></i>' : '';
      n.setAttribute('aria-label', `Column ${c + 1}, row ${6 - (i / 7 | 0)}, ${v ? who(v) + (pvp() ? '' : v > 0 ? 'r piece' : ' piece').replace('Your', 'your') : 'empty'}`);
    });
    if (drop >= 0) grid.list[drop].firstChild.animate([{ transform: `translateY(${-((drop / 7 | 0) + 1) * 110}%)` }, { transform: 'none', offset: .8 }, { transform: 'translateY(-9%)', offset: .9 }, { transform: 'none' }], { duration: Apne.still() ? 0 : 200 + (drop / 7 | 0) * 40, easing: 'ease-in' });
    say.innerHTML = s.over ? 'Game over' : `<i class="dot ${t > 0 ? 'y' : 'r'}"></i>${pvp() ? who(t) + ' to play' : t > 0 ? 'Your turn. Tap a column.' : 'Computer is thinking...'}`;
    ui.set('level', NAME[s.mode]); ui.set('move', s.moves.length + (s.over ? 0 : 1)); ui.tool('undo').disabled = s.over || !s.moves.length || !pvp() && s.moves.length < 2 && s.first < 0; ui.tool('hint').disabled = s.over;
  }
  function play(c) {
    const b = board(), i = land(b, c); if (i < 0) { Apne.play('bad'); return Apne.toast('That column is full.'); }
    ui.touch(); hintC = -1; const p = turn(); b[i] = p; s.moves.push(c); line = wins(b, i); s.over = !!line || s.moves.length === 42; Apne.play('move'); draw(i); store();
    if (s.over) finish(line ? p : 0); else reply();
  }
  function finish(p) {
    const won = p !== 0 && (pvp() || p > 0), r = ui.end({ won }); store(); Apne.play(won ? 'win' : p ? 'lose' : 'good');
    ui.result(!p ? 'It is a draw' : pvp() ? `${who(p)} wins!` : p > 0 ? 'You won!' : 'Computer wins', !p ? 'The board is full and nobody has four.' : p > 0 && !pvp() && r.record ? 'Your fastest win at this level.' : 'Four in a row.', [[s.moves.length, 'Moves'], [Apne.time(ui.secs), 'Time'], [NAME[s.mode], pvp() ? 'Mode' : 'Level']], [['Play again', () => begin(s.mode, -s.first)], ['Change game', create, 'alt']]);
  }
  async function reply() {
    if (s.over || pvp() || turn() > 0) return; busy = true; draw(-1); const id = ++job, t0 = Date.now(), c = await brain({ b: board(), me: -1, level: s.mode });
    await Apne.wait(Math.max(0, 550 - (Date.now() - t0))); while (ui.busy && id === job) await Apne.wait(150); if (id !== job) return; busy = false; play(c);
  }
  const create = () => ui.setup('New game', [['who', 'Play against', [['cpu', 'Computer'], ['friends', 'A friend']], s?.mode === 'friends' ? 'friends' : 'cpu'], ['level', 'Level', Apne.LEVELS, s && s.mode !== 'friends' ? s.mode : 'easy', v => v.who === 'cpu'], ['first', 'First move', [['1', 'You'], ['-1', 'Computer']], '1', v => v.who === 'cpu']], v => begin(v.who === 'friends' ? 'friends' : v.level, v.who === 'friends' ? 1 : +v.first), 'Two friends share this device and take turns.');
  const act = {
    undo() { if (s.over || !s.moves.length) return; job++; busy = false; s.moves.pop(); if (!pvp()) while (s.moves.length && turn() < 0) s.moves.pop(); hintC = -1; Apne.play('draw'); store(); draw(); reply(); },
    async hint() { if (!mine() || hintC >= 0) return; const id = job, n = s.moves.length, c = await brain({ b: board(), me: turn(), level: 'hint' }); if (id !== job || n !== s.moves.length || s.over) return; hintC = c; draw(); Apne.toast(`Try column ${c + 1}.`); }
  };
  ui = Apne.shell({ id: ID, cls: 'four', color: ['#5a45c9', '#38279a'], info: [['time', 'Time'], ['level', 'Level'], ['move', 'Move']], store, resultDelay: 1100, tools: [{ id: 'undo', icon: 'undo', label: 'Undo', key: 'u', run: act.undo }, { id: 'hint', icon: 'hint', label: 'Hint', key: 'h', run: act.hint }], keys: [['1 to 7', 'Drop in a column'], ['Arrows', 'Move around'], ['Enter', 'Drop']],
    onKey(e, k) { if (/^[1-7]$/.test(k)) { if (mine()) play(+k - 1); return true; } return grid.key(k); },
    restart() { ui.ask('<h2>Restart this game?</h2><p>The board is cleared. The level stays the same.</p>', [['Restart', () => begin(s.mode, s.first)], ['Keep playing']]); }, create });
  ui.board.innerHTML = '<div class="col"><p class="say" role="status"></p><div class="area"><div class="fb" role="group" aria-label="Board with seven columns"></div></div></div>';
  say = ui.board.querySelector('.say'); el = ui.board.querySelector('.fb'); grid = Apne.cells(el, 7, 42, i => { if (mine() && !ui.busy) play(i % 7); }); Apne.fit(el.parentNode, el, 7 / 6, 600);
  Apne.ready.then(() => { const v = Apne.load(ID); if (v && Array.isArray(v.moves) && !v.over) { const { m = {}, ...rest } = v; s = rest; ui.unpack(m); ui.clock = true; draw(); reply(); } else { begin('easy', 1); if (!v) create(); } ui.record(); ui.invited(); });
})();
