/* Checkers screen for Apne Games. Rules and the computer player are in engine.js. */
(() => {
  'use strict';
  const ID = 'checkers', { start, moves, apply } = ApneCheckers, NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard', friends: 'Friends' }, brain = Apne.brain(ApneCheckers);
  let s = null, b, ui, el, grid, say, list = [], path = [], job = 0, busy = false, hintM = null, lastM = null;
  const pvp = () => s.mode === 'friends', turn = () => s.past.length % 2 ? -s.first : s.first, mine = () => s && !s.over && !busy && (pvp() || turn() === 1);
  const sq = i => 'abcdefgh'[i & 7] + (8 - (i >> 3)), side = p => pvp() ? p > 0 ? 'Red' : 'Cream' : p > 0 ? 'You' : 'Computer', n = p => b.filter(v => v * p > 0).length;
  const store = () => s && Apne.save(ID, { ...s, b, m: ui.pack() }, { label: `${NAME[s.mode]}, move ${(s.past.length >> 1) + 1}`, over: s.over });
  const same = (m, p) => p.every((x, i) => m.p[i] === x), next = () => { list = mine() ? moves(b, turn()) : []; };
  function begin(mode, first) { job++; busy = false; path = []; hintM = lastM = null; b = start(); s = { mode, first, past: [], quiet: 0, over: false }; ui.fresh(mode); ui.clock = true; store(); next(); draw(); reply(); }
  function draw() {
    const t = turn(), can = new Set(list.map(m => m.p[0])), dest = path.length ? new Set(list.filter(m => same(m, path) && m.p.length > path.length).map(m => m.p[path.length])) : new Set(), show = b.slice(), at = path[path.length - 1];
    if (path.length > 1) { show[at] = show[path[0]]; show[path[0]] = 0; const m = list.find(m => same(m, path)); for (let i = 0; i < path.length - 1; i++) show[m.x[i]] = 0; }
    grid.list.forEach((c, i) => {
      const v = show[i], dk = ((i >> 3) + i) % 2; c.className = (dk ? 'dk' : '') + (i === at ? ' sel' : '') + (dest.has(i) ? ' to' : '') + (!path.length && can.has(i) && list[0]?.x.length ? ' must' : '') + (hintM && (i === hintM.p[0] || i === hintM.p[hintM.p.length - 1]) ? ' hint' : '') + (lastM?.p.includes(i) ? ' last' : '');
      c.innerHTML = v ? `<i class="${v > 0 ? 'me' : 'op'}">${Math.abs(v) === 2 ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 2 7l6 4 4-7 4 7 6-4-1 11Z"/></svg>' : ''}</i>` : ''; c.setAttribute('aria-label', `${sq(i)}, ${v ? (v > 0 ? 'red ' : 'cream ') + (Math.abs(v) === 2 ? 'king' : 'piece') : 'empty'}${dest.has(i) ? ', you can move here' : ''}`);
    });
    const must = list[0]?.x.length; say.innerHTML = s.over ? 'Game over' : pvp() ? `${side(t)} to play${must ? '. You must capture.' : ''}` : t < 0 ? 'Computer is thinking...' : path.length > 1 ? 'Keep jumping.' : must ? 'Your turn. You must capture.' : 'Your turn';
    ui.set('level', NAME[s.mode]); ui.set('left', `${n(1)} : ${n(-1)}`); ui.tool('undo').disabled = s.over || !path.length && (pvp() ? !s.past.length : s.past.length < (s.first > 0 ? 1 : 2)); ui.tool('hint').disabled = s.over;
  }
  function slide(from, to) { const i = grid.list[to].querySelector('i'); if (!i || Apne.still()) return; const u = grid.list[0].offsetWidth, d = [(from & 7) - (to & 7), (from >> 3) - (to >> 3)]; grid.list[to].style.zIndex = 3; i.animate([{ transform: `translate(${d[0] * u}px,${d[1] * u}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' }).onfinish = () => grid.list[to].style.zIndex = ''; }
  async function done(m, walk) {
    const p = turn(), id = job, man = Math.abs(b[m.p[0]]) === 1; if (walk) for (let i = 1; i < m.p.length; i++) { const was = list; list = [m]; path = m.p.slice(0, i + 1); draw(); slide(m.p[i - 1], m.p[i]); Apne.play(m.x.length ? 'take' : 'move'); if (i < m.p.length - 1) await Apne.wait(330); list = was; if (id !== job) return; }
    ui.touch(); s.past.push(b.join()); if (s.past.length > 200) s.past.splice(0, 2); b = apply(b, m); s.quiet = man || m.x.length ? 0 : s.quiet + 1; path = []; hintM = null; lastM = m; busy = false;
    const reps = s.past.filter((x, i) => (i - s.past.length) % 2 === 0 && x === b.join()).length, dead = !moves(b, -p).length; if (dead || s.quiet >= 80 || reps > 1) { s.over = true; next(); draw(); store(); return finish(dead ? p : 0, dead ? n(-p) ? 'No moves are left for the other side.' : 'Every piece has been captured.' : reps > 1 ? 'The same position came up three times.' : 'Forty moves each without a capture or a new step forward.'); }
    next(); draw(); store(); reply();
  }
  function finish(p, why) { const won = p !== 0 && (pvp() || p > 0), r = ui.end({ won }); store(); Apne.play(won ? 'win' : p ? 'lose' : 'good'); ui.result(!p ? 'It is a draw' : pvp() ? `${side(p)} wins!` : p > 0 ? 'You won!' : 'Computer wins', why + (won && !pvp() && r.record ? ' Your fastest win at this level.' : ''), [[(s.past.length + 1) >> 1, 'Moves'], [Apne.time(ui.secs), 'Time'], [`${n(1)} : ${n(-1)}`, 'Pieces left']], [['Play again', () => begin(s.mode, -s.first)], ['Change game', create, 'alt']]); }
  function pick(i) {
    if (!mine() || ui.busy) return; hintM = null; const from = path[path.length - 1];
    if (path.length && i !== from) { const go = list.filter(m => same(m, path) && m.p[path.length] === i); if (go.length) { path.push(i); const full = go.find(m => m.p.length === path.length); draw(); slide(from, i); Apne.play(go[0].x.length ? 'take' : 'move'); if (full) { busy = true; draw(); setTimeout(() => done(full, false), 60); } return; } if (path.length > 1) { Apne.play('bad'); return Apne.toast('Finish this capture first.'); } }
    if (b[i] * turn() > 0 && list.some(m => m.p[0] === i)) path = path[0] === i ? [] : [i]; else { path = []; Apne.play('bad'); if (b[i] * turn() > 0) Apne.toast(list[0]?.x.length ? 'Another piece must capture. It is marked.' : 'This piece cannot move now.'); } draw();
  }
  async function reply() { if (s.over || pvp() || turn() > 0) return; busy = true; draw(); const id = ++job, t0 = Date.now(), m = await brain({ b, side: -1, level: s.mode }); await Apne.wait(Math.max(0, 550 - (Date.now() - t0))); while (ui.busy && id === job) await Apne.wait(150); if (id === job) done(m, true); }
  const create = () => ui.setup('New game', [['who', 'Play against', [['cpu', 'Computer'], ['friends', 'A friend']], s?.mode === 'friends' ? 'friends' : 'cpu'], ['level', 'Level', Apne.LEVELS, s && s.mode !== 'friends' ? s.mode : 'easy', v => v.who === 'cpu'], ['first', 'First move', [['1', 'You'], ['-1', 'Computer']], '1', v => v.who === 'cpu']], v => begin(v.who === 'friends' ? 'friends' : v.level, v.who === 'friends' ? 1 : +v.first), 'You play the red pieces at the bottom.');
  const act = {
    undo() { if (s.over) return; if (path.length) { path = []; return draw(); } if (!s.past.length) return; job++; busy = false; b = s.past.pop().split(',').map(Number); if (!pvp() && turn() < 0 && s.past.length) b = s.past.pop().split(',').map(Number); s.quiet = 0; hintM = lastM = null; Apne.play('draw'); next(); draw(); store(); reply(); },
    async hint() { if (!mine() || path.length > 1) return; path = []; const id = job, k = s.past.length, m = await brain({ b, side: turn(), level: 'hint' }); if (id !== job || k !== s.past.length || s.over || !m) return; hintM = m; draw(); Apne.toast(`Try ${sq(m.p[0])} to ${sq(m.p[m.p.length - 1])}.`); }
  };
  ui = Apne.shell({ id: ID, cls: 'chk', color: ['#8f3b25', '#5d2212'], info: [['time', 'Time'], ['level', 'Level'], ['left', 'Red : Cream']], store, resultDelay: 900, tools: [{ id: 'undo', icon: 'undo', label: 'Undo', key: 'u', run: act.undo }, { id: 'hint', icon: 'hint', label: 'Hint', key: 'h', run: act.hint }], keys: [['Arrows', 'Move around'], ['Enter', 'Choose']], onKey: (e, k) => grid.key(k),
    restart() { ui.ask('<h2>Restart this game?</h2><p>The pieces go back to the start. The level stays the same.</p>', [['Restart', () => begin(s.mode, s.first)], ['Keep playing']]); }, create });
  ui.board.innerHTML = '<div class="col"><p class="say" role="status"></p><div class="area"><div class="ck" role="group" aria-label="Checkers board"></div></div></div>';
  say = ui.board.querySelector('.say'); el = ui.board.querySelector('.ck'); grid = Apne.cells(el, 8, 64, pick); Apne.fit(el.parentNode, el, 1, 640);
  Apne.ready.then(() => { const v = Apne.load(ID); if (v && Array.isArray(v.b) && v.b.length === 64 && !v.over) { const { m = {}, b: x, ...rest } = v; s = rest; b = x; ui.unpack(m); ui.clock = true; next(); draw(); reply(); } else { begin('easy', 1); if (!v) create(); } ui.record(); ui.invited(); });
})();
