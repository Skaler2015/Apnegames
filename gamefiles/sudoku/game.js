/* Sudoku for Apne Games. Also runs the Daily Sudoku page, where the puzzle comes from the server. */
(() => {
  'use strict';
  /* ---------- rules ---------- */
  const UNIT = [], PEER = Array.from({ length: 81 }, () => new Set());
  for (let i = 0; i < 9; i++) { UNIT.push([...Array(9).keys()].map(k => i * 9 + k)); UNIT.push([...Array(9).keys()].map(k => k * 9 + i)); UNIT.push([...Array(9).keys()].map(k => Math.floor(i / 3) * 27 + i % 3 * 3 + Math.floor(k / 3) * 9 + k % 3)); }
  for (const u of UNIT) for (const a of u) for (const b of u) if (a !== b) PEER[a].add(b);
  const PL = PEER.map(s => [...s]), ROW = i => i / 9 | 0, COL = i => i % 9, BOX = i => (i / 27 | 0) * 3 + (i % 9 / 3 | 0);
  const COUNT = Uint8Array.from({ length: 1024 }, (_, m) => { let k = 0; for (; m; m &= m - 1) k++; return k; });
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const search = (grid, limit, random) => { /* { n, first }: number of solutions up to limit */
    const g = [...grid], r = Array(9).fill(0), c = Array(9).fill(0), b = Array(9).fill(0); let n = 0, first = null;
    for (let i = 0; i < 81; i++) if (g[i]) { const m = 1 << g[i]; if ((r[ROW(i)] | c[COL(i)] | b[BOX(i)]) & m) return { n: 0, first }; r[ROW(i)] |= m; c[COL(i)] |= m; b[BOX(i)] |= m; }
    const go = () => {
      let at = -1, mask = 0, k = 10; for (let i = 0; i < 81; i++) if (!g[i]) { const m = 1022 & ~(r[ROW(i)] | c[COL(i)] | b[BOX(i)]), q = COUNT[m]; if (q < k) { at = i; mask = m; k = q; if (q < 2) break; } }
      if (at < 0) { if (!n++) first = [...g]; return; } if (!k) return;
      const ds = []; for (let d = 1; d < 10; d++) if (mask & 1 << d) ds.push(d); if (random) shuffle(ds);
      for (const d of ds) { const m = 1 << d; g[at] = d; r[ROW(at)] |= m; c[COL(at)] |= m; b[BOX(at)] |= m; go(); g[at] = 0; r[ROW(at)] ^= m; c[COL(at)] ^= m; b[BOX(at)] ^= m; if (n >= limit) return; }
    };
    go(); return { n, first };
  };
  const cands = g => g.map((v, i) => { if (v) return 0; let m = 1022; for (const p of PL[i]) m &= ~(1 << g[p]); return m & 1022; });
  const single = (g, m) => { /* the next easy step */
    for (let u = 0; u < 27; u++) for (let d = 1; d < 10; d++) { const at = UNIT[u].filter(i => m[i] & 1 << d); if (at.length === 1) return { i: at[0], d, why: `In this ${['row', 'column', 'box'][u % 3]}, only one cell can hold ${d}.` }; }
    for (let i = 0; i < 81; i++) if (COUNT[m[i]] === 1) { const d = 31 - Math.clz32(m[i]); return { i, d, why: `${d} is the only digit that fits here.` }; }
    return null;
  };
  const reduce = m => { /* locked digits, pairs, triples, hidden pairs; true when something was removed */
    let hit = false; const cut = (i, x) => { if (m[i] & x) { m[i] &= ~x; hit = true; } };
    for (let u = 0; u < 27; u++) for (let d = 1; d < 10; d++) { const at = UNIT[u].filter(i => m[i] & 1 << d); if (at.length < 2 || at.length > 3) continue; for (const f of [ROW, COL, BOX]) { const k = f(at[0]); if (at.every(i => f(i) === k)) for (let j = 0; j < 81; j++) if (f(j) === k && !at.includes(j)) cut(j, 1 << d); } }
    if (hit) return true;
    for (const u of UNIT) { const e = u.filter(i => m[i]);
      for (let a = 0; a < e.length; a++) for (let b = a + 1; b < e.length; b++) { const x = m[e[a]] | m[e[b]]; if (COUNT[x] === 2) for (const i of e) if (i !== e[a] && i !== e[b]) cut(i, x); for (let c = b + 1; c < e.length; c++) { const y = x | m[e[c]]; if (COUNT[y] === 3) for (const i of e) if (i !== e[a] && i !== e[b] && i !== e[c]) cut(i, y); } }
      if (hit) return true;
      for (let p = 1; p < 10; p++) for (let q = p + 1; q < 10; q++) { const x = 1 << p | 1 << q, at = e.filter(i => m[i] & x); if (at.length === 2 && at.some(i => m[i] & 1 << p) && at.some(i => m[i] & 1 << q) && UNIT) { if (e.filter(i => m[i] & 1 << p).length && e.filter(i => m[i] & 1 << q).length) for (const i of at) cut(i, 1022 & ~x); } } if (hit) return true; }
    return false;
  };
  const grade = grid => { /* 1 singles only, 2 needs pairs or locked digits, 3 needs more */
    const g = [...grid]; let m = cands(g), top = 1;
    while (g.includes(0)) { const s = single(g, m); if (s) { g[s.i] = s.d; m[s.i] = 0; for (const p of PL[s.i]) m[p] &= ~(1 << s.d); } else if (reduce(m)) top = 2; else return 3; }
    return top;
  };
  const WANT = { easy: [1, 40], medium: [1, 31], hard: [2, 24], expert: [3, 22] };
  const make = level => {
    const [want, clues] = WANT[level], end = Date.now() + 4000; let near = null;
    for (;;) {
      const sol = search(Array(81).fill(0), 1, true).first, g = [...sol]; let n = 81;
      for (const i of shuffle([...Array(81).keys()])) { if (n <= clues) break; const v = g[i]; g[i] = 0; if (search(g, 2).n !== 1 || want === 1 && grade(g) > 1) g[i] = v; else n--; }
      const got = grade(g); if (got === want) return { g, sol, grade: got };
      if (!near || Math.abs(got - want) < Math.abs(near.grade - want)) near = { g, sol, grade: got }; if (Date.now() > end) return near;
    }
  };
  window.ApneSudokuRules = { search, make, grade, cands, single, UNIT };

  /* ---------- screen ---------- */
  const P = window.APNE, DAILY = P.game === 'daily', KEY = DAILY ? 'daily' : 'sudoku', NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert', daily: 'Daily' }, PTS = { easy: [1000, 900], medium: [2000, 1500], hard: [3500, 2400], expert: [5000, 3600], daily: [2000, 1500] };
  let s = null, past = [], sel = 40, noting = false, check = Apne.pref('sudoku.check', true), ui, cells, pad, area, box;
  const store = () => s && Apne.save(KEY, { ...s, past: past.slice(-60), m: ui.pack() }, { label: `${NAME[s.level]}, ${Apne.time(ui.secs)}`, pct: s.g.filter((v, i) => v && !s.p[i]).length / s.p.filter(v => !v).length * 100, over: s.over, ...(DAILY ? { day: P.today } : {}) });
  const begin = (level, puzzle) => {
    const z = puzzle ? { g: puzzle, sol: search(puzzle, 1).first } : make(level);
    s = { level, p: [...z.g], g: [...z.g], sol: z.sol, n: Array(81).fill(0), miss: 0, hints: 0, over: false }; past = []; noting = false; sel = s.p.indexOf(0); ui.fresh(level); ui.clock = true; store(); draw();
  };
  const wrong = i => s.g[i] && !s.p[i] && s.g[i] !== s.sol[i];
  function draw() {
    const v = s.g[sel];
    cells.forEach((b, i) => {
      const x = s.g[i], bad = check && wrong(i);
      b.className = [s.p[i] ? 'giv' : '', i === sel ? 'sel' : v && x === v ? 'same' : PEER[sel].has(i) ? 'peer' : '', bad ? 'bad' : ''].join(' ').trim();
      const notes = !x && s.n[i] ? '<small>' + [1,2,3,4,5,6,7,8,9].map(d => `<i style="font-style:normal">${s.n[i] & 1 << d ? d : ''}</i>`).join('') + '</small>' : '', html = x ? String(x) : notes; if (b.innerHTML !== html) b.innerHTML = html;
      b.tabIndex = i === sel ? 0 : -1; b.setAttribute('aria-label', `Row ${ROW(i) + 1}, column ${COL(i) + 1}, ${x ? x + (s.p[i] ? ', given' : bad ? ', wrong' : '') : 'empty'}`);
    });
    pad.forEach((b, k) => { const left = 9 - s.g.filter(x => x === k + 1).length; b.lastElementChild.textContent = Math.max(0, left); b.disabled = left <= 0 || s.over; });
    ui.set('level', NAME[s.level]); ui.set('miss', check ? s.miss : 'Off'); ui.tool('undo').disabled = !past.length || s.over; ui.tool('check').setAttribute('aria-pressed', check); box.querySelector('[data-n]').setAttribute('aria-pressed', noting);
  }
  const keep = () => { past.push([[...s.g], [...s.n]]); if (past.length > 200) past.shift(); };
  function put(d) {
    if (s.over || ui.busy) return; if (s.p[sel]) return Apne.play('bad');
    keep(); ui.touch();
    if (noting) { if (s.g[sel]) { past.pop(); return; } s.n[sel] ^= 1 << d; Apne.play('move'); }
    else if (s.g[sel] === d) { s.g[sel] = 0; Apne.play('draw'); }
    else { s.g[sel] = d; s.n[sel] = 0; if (d === s.sol[sel]) for (const q of PL[sel]) s.n[q] &= ~(1 << d); const bad = check && d !== s.sol[sel]; if (bad) s.miss++; Apne.play(bad ? 'bad' : 'move'); }
    done();
  }
  function done() { draw(); if (!s.over && s.g.every((v, i) => v === s.sol[i])) finish(); else { store(); if (!s.g.includes(0) && !check) Apne.toast('The grid is full, but something is not right yet.'); } }
  function finish() {
    s.over = true; past = []; const [base, lim] = PTS[s.level], score = Math.max(100, base - s.miss * 50 - s.hints * 100 + Math.max(0, lim - ui.secs));
    const r = ui.end({ won: true, score, hints: s.hints }), d = DAILY && Apne.dailyDone(P.today, ui.secs, s.sol.join(''), 'sudoku', s.hints + s.miss); store(); draw(); Apne.play('win');
    cells.forEach((b, i) => { b.style.animationDelay = (ROW(i) + COL(i)) * 35 + 'ms'; b.classList.add('pop'); });
    ui.result('Solved!', DAILY ? d.text : r.record ? 'A new personal best for this level.' : 'Every row, column and box is complete.', [[score, 'Score'], [Apne.time(ui.secs), 'Time'], [s.miss, 'Mistakes']], DAILY ? d.next : [[`New ${NAME[s.level]} puzzle`, () => begin(s.level)]]);
  }
  const act = {
    undo() { if (s.over || !past.length) return; [s.g, s.n] = past.pop(); Apne.play('draw'); store(); draw(); },
    erase() { if (s.over || s.p[sel] || !s.g[sel] && !s.n[sel]) return; keep(); s.g[sel] = 0; s.n[sel] = 0; Apne.play('draw'); store(); draw(); },
    check() { check = !check; Apne.setPref('sudoku.check', check); Apne.toast(check ? 'Mistakes are shown in red.' : 'Mistakes are hidden.'); draw(); },
    hint() {
      if (s.over) return; const bad = s.g.findIndex((v, i) => wrong(i)); keep(); ui.touch();
      if (bad >= 0) { sel = bad; s.g[bad] = 0; s.hints++; Apne.toast('This number was wrong, so it has been cleared.'); Apne.play('bad'); return done(); }
      const m = cands(s.g), h = single(s.g, m) || (() => { let b = -1; m.forEach((x, i) => { if (x && (b < 0 || COUNT[x] < COUNT[m[b]])) b = i; }); return { i: b, d: s.sol[b], why: `This one needs a longer chain of steps. The answer is ${s.sol[b]}.` }; })();
      sel = h.i; s.g[h.i] = h.d; s.n[h.i] = 0; for (const q of PL[h.i]) s.n[q] &= ~(1 << h.d); s.hints++; Apne.play('good'); Apne.toast(h.why); done();
    }
  };
  const note = () => { noting = !noting; draw(); };
  ui = Apne.shell({
    id: 'sudoku', only: DAILY ? 'daily' : undefined, cls: 'sud', color: ['#2473f5', '#0f42ab'], info: [['time', 'Time'], ['level', 'Level'], ['miss', 'Mistakes']], store, resultDelay: 1000,
    tools: [{ id: 'undo', icon: 'undo', label: 'Undo', key: 'u', run: act.undo }, { id: 'hint', icon: 'hint', label: 'Hint', key: 'h', run: act.hint }, { id: 'check', icon: 'check', label: 'Check', key: 'c', run: act.check }],
    keys: [['Arrows', 'Move'], ['1 to 9', 'Fill'], ['T', 'Notes'], ['Delete', 'Erase']],
    onKey(e, k) {
      if (!s) return; const d = { arrowleft: -1, arrowright: 1, arrowup: -9, arrowdown: 9 }[k];
      if (d) { sel = Math.abs(d) === 1 ? ROW(sel) * 9 + (COL(sel) + d + 9) % 9 : (sel + d + 81) % 81; draw(); if (area.contains(document.activeElement)) cells[sel].focus(); return true; }
      if (/^[1-9]$/.test(k)) { put(+k); return true; } if (k === 't') { note(); return true; } if (['backspace', 'delete', '0'].includes(k)) { act.erase(); return true; }
    },
    puzzle: () => s.p.join(''),
    deal(c, v) { if (!WANT[v] || !/^\d{81}$/.test(c)) return false; const g = [...c].map(Number); if (g.filter(Boolean).length < 20 || search(g, 2).n !== 1) return false; begin(v, g); return true; },
    restart() { if (DAILY && s.over) return Apne.toast('You have solved today\'s puzzle. A new one arrives at midnight.'); ui.ask(`<h2>Restart this puzzle?</h2><p>Your numbers and notes are cleared.${DAILY ? ' The clock keeps running, so the daily result stays fair.' : ''}</p>`, [['Restart', () => { if (DAILY) { s.g = [...s.p]; s.n = Array(81).fill(0); past = []; store(); draw(); return; } const p = s.p, l = s.level; begin(l, p); }], ['Keep playing']]); },
    create: DAILY ? null : () => ui.ask('<h2>New puzzle</h2><p>How hard should it be?</p>', [...['easy', 'medium', 'hard', 'expert'].map(l => [NAME[l], () => { ui.set('level', '...'); setTimeout(() => begin(l), 30); }, '']), ['Keep playing', null, 'alt']])
  });
  ui.board.innerHTML = `<div class="area"><div class="g" role="group" aria-label="Sudoku grid">${'<button></button>'.repeat(81)}</div></div><div class="two"><button data-n aria-pressed="false">${Apne.ico('notes')}Notes</button><button data-e>${Apne.ico('erase')}Erase</button></div><div class="pad">${[1,2,3,4,5,6,7,8,9].map(d => `<button aria-label="${d}">${d}<small></small></button>`).join('')}</div>`;
  area = ui.board.querySelector('.area'); box = ui.board.querySelector('.two'); cells = [...area.querySelectorAll('button')]; pad = [...ui.board.querySelectorAll('.pad button')];
  cells.forEach((b, i) => b.onclick = () => { sel = i; draw(); }); pad.forEach((b, i) => b.onclick = () => put(i + 1)); box.firstElementChild.onclick = note; box.lastElementChild.onclick = act.erase;
  const size = () => { const w = Math.min(area.clientWidth, area.clientHeight, 660); area.firstElementChild.style.setProperty('--s', Math.floor(w) + 'px'); };
  new ResizeObserver(size).observe(area); size();
  Apne.ready.then(() => {
    const v = Apne.load(KEY), day = Apne.peek('daily')?.data?.day, ok = v && v.g?.length === 81 && (DAILY ? day === P.today && v.p.join('') === P.puzzle : !v.over);
    if (ok) { const { past: p = [], m = {}, ...rest } = v; s = rest; past = p; sel = Math.max(0, s.p.indexOf(0)); ui.unpack(m); ui.clock = !s.over; draw(); }
    else if (DAILY) begin('daily', [...P.puzzle].map(Number)); else begin(v?.level && NAME[v.level] ? v.level : 'easy');
    ui.record(); ui.invited();
  });
})();
