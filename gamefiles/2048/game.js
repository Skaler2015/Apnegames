/* 2048 for Apne Games. The board is 16 numbers; every move is worked out first, then drawn. */
(() => {
  'use strict';
  const ID = '2048';
  /* ---------- rules ---------- */
  const LINES = { left: [0,4,8,12].map(r => [0,1,2,3].map(c => r + c)), up: [0,1,2,3].map(c => [0,4,8,12].map(r => r + c)) };
  LINES.right = LINES.left.map(l => [...l].reverse()); LINES.down = LINES.up.map(l => [...l].reverse());
  const slide = (b, dir) => { /* returns the new board, points, and where each old tile went */
    const n = Array(16).fill(0), go = {}, joined = []; let gain = 0;
    for (const line of LINES[dir]) { let at = -1, open = false; for (const i of line) { if (!b[i]) continue; if (open && n[line[at]] === b[i]) { n[line[at]] *= 2; gain += n[line[at]]; joined.push(line[at]); open = false; } else { n[line[++at]] = b[i]; open = true; } go[i] = line[at]; } }
    return { b: n, gain, go, joined, moved: n.some((v, i) => v !== b[i]) };
  };
  const spawn = (b, rnd = Math.random) => { const e = b.flatMap((v, i) => v ? [] : [i]); if (!e.length) return -1; const i = e[Math.floor(rnd() * e.length)]; b[i] = rnd() < .9 ? 2 : 4; return i; };
  const stuck = b => ['left', 'right', 'up', 'down'].every(d => !slide(b, d).moved);
  window.Apne2048Rules = { slide, spawn, stuck };

  /* ---------- screen ---------- */
  const COL = { 2: ['#fff3dc', '#5b2508'], 4: ['#ffe3a3', '#5b2508'], 8: ['#ffc93c', '#4a1f00'], 16: ['#ffa11f', '#3d1600'], 32: ['#ff4d63', '#fff'], 64: ['#d61f5c', '#fff'], 128: ['#b638d8', '#fff'], 256: ['#7a2fd0', '#fff'], 512: ['#2f6bf0', '#fff'], 1024: ['#0f8d69', '#fff'], 2048: ['#ffffff', '#e84e10'] };
  let b = null, score = 0, past = [], wonIt = false, over = false, tiles = {}, ui, grid, C = 0, G = 0;
  const top = () => Math.max(...b), best = () => Math.max(score, Apne.stats(ID)['']?.bestScore || 0);
  const store = () => b && Apne.save(ID, { b, score, past: past.slice(-50), wonIt, over, m: ui.pack() }, { label: `Score ${score.toLocaleString('en-IN')}, best tile ${top()}`, pct: Math.min(100, Math.log2(top()) / 11 * 100), over });
  const place = (n, i) => n.style.transform = `translate(${G + i % 4 * (C + G)}px,${G + Math.floor(i / 4) * (C + G)}px)`;
  const el = (v, i, cls = '') => { const n = document.createElement('div'), [bg, ink] = COL[v] || ['#1b1450', '#ffc93c']; n.className = `t l${String(v).length} ${cls}`; n.textContent = v; n.style.background = bg; n.style.color = ink; place(n, i); grid.append(n); return n; };
  const draw = () => { grid.querySelectorAll('.t').forEach(n => n.remove()); tiles = {}; b.forEach((v, i) => { if (v) tiles[i] = el(v, i); }); info(); };
  const info = () => { ui.set('score', score.toLocaleString('en-IN')); ui.set('best', best().toLocaleString('en-IN')); ui.tool('undo').disabled = !past.length || over; grid.setAttribute('aria-label', 'Board: ' + [0,4,8,12].map(r => b.slice(r, r + 4).map(v => v || 'empty').join(', ')).join('; ')); };
  const size = () => { const w = Math.min(ui.board.clientWidth, ui.board.clientHeight, 640) - 16; if (w < 50) return; G = Math.round(w * .025); C = Math.floor((w - G * 5) / 4); grid.style.setProperty('--s', C * 4 + G * 5 + 'px'); grid.style.setProperty('--c', C + 'px'); grid.querySelectorAll('.cell').forEach(place); if (b) draw(); };
  const begin = () => { b = Array(16).fill(0); spawn(b); spawn(b); score = 0; past = []; wonIt = over = false; ui.fresh(''); ui.clock = true; store(); draw(); };
  function go(dir) {
    if (over || ui.busy || !b) return; const r = slide(b, dir); if (!r.moved) return;
    ui.touch(); past.push([b.join(), score]); if (past.length > 50) past.shift();
    const old = tiles, gone = []; tiles = {};
    for (const [from, to] of Object.entries(r.go)) { const n = old[from]; place(n, to); if (tiles[to]) gone.push(n, tiles[to]); tiles[to] = n; }
    b = r.b; score += r.gain; const born = spawn(b);
    for (const j of r.joined) tiles[j] = null;
    tiles[born] = el(b[born], born, 'born');
    setTimeout(() => gone.forEach(n => n.remove()), 100);
    for (const j of r.joined) { const n = el(b[j], j, 'pop'); n.style.opacity = 0; tiles[j] = n; setTimeout(() => n.style.opacity = 1, 80); }
    Apne.play(r.gain ? 'good' : 'move'); info();
    if (!wonIt && top() >= 2048) { wonIt = true; Apne.play('win'); ui.cheer(); const secs = ui.secs; store(); setTimeout(() => ui.ask(`<h2>You made 2048!</h2><p>You can stop here or keep building for a higher score.</p><div class="stats"><div><b>${score.toLocaleString('en-IN')}</b>Score</div><div><b>${Apne.time(secs)}</b>Time</div><div><b>${top()}</b>Best tile</div></div>`, [['Keep going'], ['Finish and start again', () => { finish(); begin(); }]]), 400); }
    else if (stuck(b)) { const r2 = finish(); Apne.play(wonIt ? 'win' : 'lose'); ui.result(wonIt ? 'Well played!' : 'No moves left', r2.record && score ? 'A new best score.' : 'The board is full.', [[score.toLocaleString('en-IN'), 'Score'], [Apne.time(ui.secs), 'Time'], [top(), 'Best tile']], [['Play again', begin]]); }
    store();
  }
  const finish = () => { over = true; const r = ui.end({ won: wonIt, score, keepScore: true }); store(); info(); return r; };
  const undo = () => { if (over || !past.length) return; const [x, y] = past.pop(); b = x.split(',').map(Number); score = y; Apne.play('draw'); draw(); store(); };

  ui = Apne.shell({
    id: ID, cls: 'g2048', color: ['#f8691f', '#a8380a'], info: [['time', 'Time'], ['score', 'Score'], ['best', 'Best']], store, resultDelay: 900,
    partial: () => ({ won: wonIt, score, keepScore: true }),
    tools: [{ id: 'undo', icon: 'undo', label: 'Undo', key: 'u', run: undo }], keys: [['Arrows', 'Move'], ['W A S D', 'Move']],
    onKey(e, k) { const d = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' }[k]; if (d) { go(d); return true; } },
    deal() { begin(); return true; },
    restart() { ui.ask('<h2>Restart?</h2><p>The board is cleared and the score goes back to zero.</p>', [['Restart', begin], ['Keep playing']]); },
    create() { over ? begin() : ui.ask('<h2>New game</h2><p>Your current board will end. Its score still counts for your best.</p>', [['Start new game', begin], ['Keep playing']]); }
  });
  let p = null;
  ui.board.addEventListener('pointerdown', e => { if (!p) p = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  addEventListener('pointermove', e => { if (!p || p.id !== e.pointerId) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; p = { ...p, id: -1 }; go(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => p = null);
  grid = document.createElement('div'); grid.className = 'grid2'; grid.setAttribute('role', 'img'); grid.innerHTML = '<div class="cell"></div>'.repeat(16); ui.board.append(grid);
  Apne.ready.then(() => {
    const v = Apne.load(ID); size();
    if (v && Array.isArray(v.b) && v.b.length === 16 && !v.over) { ({ b, score, past, wonIt, over } = v); ui.unpack(v.m || {}); ui.clock = true; draw(); } else begin();
    new ResizeObserver(size).observe(ui.board); ui.record(); ui.invited();
  });
})();
