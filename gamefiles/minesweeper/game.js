/* Minesweeper screen for Apne Games. Board making and logic are in engine.js. */
(() => {
  'use strict';
  const ID = 'minesweeper', { LEVEL, near, counts, flood, deduce, make } = ApneMines, NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }, PTS = { easy: [500, 300], medium: [1500, 900], hard: [3000, 1800] };
  const MINE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="2.400"/><circle cx="12" cy="12" r="6.500" fill="currentColor"/><circle cx="10" cy="10" r="1.700" fill="#fff"/></svg>'.replace(/00"/g, '"'), FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v18M4 21h7" stroke="#17231f" stroke-width="2.4" fill="none"/><path d="M8 3l11 5-11 5Z" fill="#d3172f"/></svg>';
  let s = null, N, ui, el, area, grid, flagging = false, hintI = -1, hold = null, swallow = false, boom = -1;
  const cfg = () => LEVEL[s.level], total = () => cfg().w * cfg().h, opened = () => s.open.reduce((a, v) => a + v, 0), flags = () => s.flag.reduce((a, v) => a + v, 0);
  const store = () => s && Apne.save(ID, { ...s, m: ui.pack() }, { label: `${NAME[s.level]}, ${total() - cfg().m - opened()} squares left`, pct: opened() / (total() - cfg().m) * 100, over: s.over });
  function begin(level, same) { const L = LEVEL[level], n = L.w * L.h; N = near(L.w, L.h); boom = hintI = -1; setFlag(false); s = { level, mine: null, num: null, open: Array(n).fill(0), flag: Array(n).fill(0), first: -1, hints: 0, over: false, won: false }; if (same) { s.mine = same.mine; s.num = same.num; s.first = same.first; const o = [...s.open]; flood(s.first, s.num, N, o); s.open = o; } ui.fresh(level); ui.clock = true; build(); store(); draw(); }
  function build() { const { w, h } = cfg(); grid = Apne.cells(el, w, w * h, i => { if (!swallow) tap(i); }); fit(); }
  function draw() {
    grid.list.forEach((c, i) => {
      const o = s.open[i], f = s.flag[i], m = s.over && s.mine?.[i], v = o ? s.num[i] : 0; c.className = (o ? 'o n' + v : 'c') + (i === hintI ? ' hint' : '') + (i === boom ? ' boom' : '') + (s.over && f && !m ? ' wrong' : '');
      c.innerHTML = o ? v || '' : m && !f ? MINE : f ? FLAG : ''; c.setAttribute('aria-label', `Row ${(i / cfg().w | 0) + 1}, column ${i % cfg().w + 1}, ${o ? v ? v + ' nearby' : 'clear' : m ? 'mine' : f ? 'flagged' : 'covered'}`);
    });
    ui.set('mines', cfg().m - flags()); ui.set('level', NAME[s.level]); ui.tool('hint').disabled = s.over;
  }
  const setFlag = v => { flagging = v; const b = ui.tool('flag'); b.setAttribute('aria-pressed', v); };
  function flag(i) { if (s.over || s.open[i] || ui.busy) return; ui.touch(); s.flag[i] ^= 1; hintI = -1; Apne.play('draw'); draw(); store(); }
  function tap(i) {
    if (s.over || ui.busy) return; hintI = -1;
    if (s.open[i]) { /* a number with all its flags set opens the rest */ const k = N[i].filter(j => !s.open[j] && !s.flag[j]); if (s.num[i] && k.length && N[i].filter(j => s.flag[j]).length === s.num[i]) return open(k); return; }
    if (flagging) return flag(i); if (s.flag[i]) return Apne.toast('This square is flagged. Remove the flag first.'); open([i]);
  }
  function open(list) {
    ui.touch(); if (!s.mine) { const r = make(s.level, list[0], 900); s.mine = r.mine; s.num = counts(r.mine, N); s.first = list[0]; }
    const hit = list.find(j => s.mine[j]); if (hit !== undefined) { boom = hit; s.over = true; ui.end({ won: false }); store(); draw(); Apne.play('lose'); return ui.result('That was a mine', 'You can try the same board again. The first opening will be done for you.', [[NAME[s.level], 'Level'], [Apne.time(ui.secs), 'Time'], [total() - cfg().m - opened(), 'Squares left']], [['Same board again', () => begin(s.level, s)], ['New board', () => begin(s.level), 'alt']]); }
    const o = s.open; for (const j of list) if (!o[j]) flood(j, s.num, N, o); s.flag = s.flag.map((f, j) => o[j] ? 0 : f); Apne.play(list.length > 1 || !s.num[list[0]] ? 'good' : 'move');
    if (opened() === total() - cfg().m) { s.over = s.won = true; s.flag = s.mine.map(Number); const [base, bonus] = PTS[s.level], score = Math.max(50, base + Math.max(0, bonus - ui.secs) - s.hints * 100), r = ui.end({ won: true, score }); Apne.play('win'); draw(); store(); return ui.result('Board cleared!', r.record ? 'A new personal best.' : 'Every safe square is open.', [[score, 'Score'], [Apne.time(ui.secs), 'Time'], [s.hints, 'Hints']], [['Next board', () => begin(s.level)], ['Change level', create, 'alt']]); }
    draw(); store();
  }
  function hint() { if (s.over) return; if (!s.mine) return Apne.toast('Open any square first. The first one is always safe.'); const d = deduce(s.open, s.num, N, cfg().m), safe = d.safe.find(i => !s.flag[i]) ?? d.safe[0] ?? s.open.findIndex((v, i) => !v && !s.mine[i]); s.hints++; hintI = safe; grid.at(safe); draw(); store(); const bad = s.flag[safe]; Apne.toast(bad ? 'The marked flag is wrong. That square is safe.' : { one: 'The marked square is safe: a number beside it already has all its mines.', two: 'The marked square is safe: compare two numbers that share squares.', count: 'The marked square is safe: every mine has been found.' }[d.why] || 'The marked square is safe.'); }
  const create = () => ui.setup('New board', [['level', 'Level', Apne.LEVELS, s?.level || 'easy']], v => begin(v.level), 'Easy 9×9 with 10 mines. Medium 11×13 with 23. Hard 13×16 with 40.');
  ui = Apne.shell({ id: ID, cls: 'mns', color: ['#3f6480', '#28445a'], info: [['time', 'Time'], ['mines', 'Mines left'], ['level', 'Level']], store, tools: [{ id: 'flag', icon: 'flag', label: 'Flag', key: 'g', run: () => { setFlag(!flagging); Apne.play('move'); } }, { id: 'hint', icon: 'hint', label: 'Hint', key: 'h', run: hint }], keys: [['Arrows', 'Move around'], ['Enter', 'Open'], ['Space', 'Flag this square']],
    onKey(e, k) { if (k === ' ') { flag(grid.cur); return true; } return grid.key(k); }, puzzle: () => s.mine ? s.first + '.' + s.mine.join('').replace(/.{1,8}/g, b => parseInt(b.padEnd(8, '0'), 2).toString(16).padStart(2, '0')) : '',
    deal(c, v) { const L = LEVEL[v], [f, x] = c.split('.'), n = L ? L.w * L.h : 0; if (!L || !/^\d+$/.test(f) || !/^[0-9a-f]+$/.test(x || '') || +f >= n) return false; const mine = [...x.replace(/../g, h => parseInt(h, 16).toString(2).padStart(8, '0'))].slice(0, n).map(Number); if (mine.length !== n || mine.reduce((a, b) => a + b, 0) !== L.m || mine[f]) return false; begin(v, { mine, num: counts(mine, near(L.w, L.h)), first: +f }); return true; },
    restart() { s.mine ? ui.ask('<h2>Same board again?</h2><p>All squares are covered again and the first opening is done for you.</p>', [['Restart', () => begin(s.level, s)], ['Keep playing']]) : begin(s.level); }, create });
  ui.board.innerHTML = '<div class="col"><div class="area"><div class="mf" role="group" aria-label="Minefield"></div></div></div>'; area = ui.board.querySelector('.area'); el = area.firstChild; const fit = Apne.fit(area, el, () => s ? cfg().w / cfg().h : 1, 620, 6);
  el.addEventListener('contextmenu', e => { e.preventDefault(); const b = e.target.closest('[data-i]'); if (b && e.pointerType !== 'touch' && !swallow) flag(+b.dataset.i); });
  el.addEventListener('pointerdown', e => { const b = e.target.closest('[data-i]'); if (!b || e.button) return; clearTimeout(hold?.t); hold = { x: e.clientX, y: e.clientY, t: setTimeout(() => { hold = null; swallow = true; if (!s.open[+b.dataset.i]) flag(+b.dataset.i); }, 380) }; });
  addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 12) { clearTimeout(hold.t); hold = null; } }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { clearTimeout(hold?.t); hold = null; setTimeout(() => swallow = false, 30); });
  Apne.ready.then(() => { const v = Apne.load(ID); if (v && LEVEL[v.level] && Array.isArray(v.open) && !v.over) { const { m = {}, ...rest } = v; s = rest; N = near(cfg().w, cfg().h); ui.unpack(m); ui.clock = true; build(); draw(); } else begin(v?.level || 'easy'); ui.record(); ui.invited(); });
})();
