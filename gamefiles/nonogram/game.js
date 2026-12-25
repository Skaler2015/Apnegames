/* Nonogram for Apne Games. Level n of a size is always the same puzzle, made from a seeded generator and accepted only when line logic solves it. */
(() => {
  'use strict';
  const P = window.APNE, DAILY = P.game === 'daily-nonogram', KEY = DAILY ? P.game : 'nonogram', PTS = { daily: [500, 900], 5: [100, 120], 10: [500, 900], 15: [1500, 2700] };
  /* ---------- rules ---------- */
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const runs = line => { const r = []; let k = 0; for (const v of line) { if (v === 1) k++; else if (k) { r.push(k); k = 0; } } if (k) r.push(k); return r.length ? r : [0]; };
  /* Every cell of a line that is the same in all possible arrangements. known: 0 unknown, 1 filled, 2 empty. Returns null when impossible. */
  const lineLogic = (clue, known) => {
    const n = known.length, c = clue[0] === 0 ? [] : clue, m = c.length, memo = Array((n + 2) * (m + 1)).fill(-1), can1 = Array(n).fill(false), can2 = Array(n).fill(false);
    const fits = (i, len) => { if (i + len > n || known[i + len] === 1) return false; for (let k = i; k < i + len; k++) if (known[k] === 2) return false; return true; };
    const go = (i, j) => {
      if (i >= n) return j === m; const key = i * (m + 1) + j; if (memo[key] !== -1) return memo[key]; let ok = false;
      if (known[i] !== 1 && go(i + 1, j)) { ok = true; can2[i] = true; }
      if (j < m && known[i] !== 2 && fits(i, c[j]) && go(i + c[j] + 1, j + 1)) { ok = true; for (let k = i; k < i + c[j]; k++) can1[k] = true; if (i + c[j] < n) can2[i + c[j]] = true; }
      return memo[key] = ok;
    };
    if (!go(0, 0)) return null; return known.map((v, i) => v || (can1[i] && !can2[i] ? 1 : can2[i] && !can1[i] ? 2 : 0));
  };
  const clues = (sol, n) => ({ r: [...Array(n).keys()].map(r => runs(sol.slice(r * n, r * n + n))), c: [...Array(n).keys()].map(c => runs([...Array(n).keys()].map(r => sol[r * n + c]))) });
  const solve = (cl, n, start) => {
    const g = start ? [...start] : Array(n * n).fill(0); let again = true;
    while (again) { again = false; for (let k = 0; k < 2 * n; k++) { const idx = [...Array(n).keys()].map(i => k < n ? k * n + i : i * n + k - n), old = idx.map(i => g[i]); if (!old.includes(0)) continue; const now = lineLogic(k < n ? cl.r[k] : cl.c[k - n], old); if (!now) return null; idx.forEach((i, j) => { if (g[i] !== now[j]) { g[i] = now[j]; again = true; } }); } }
    return g;
  };
  const make = (n, level) => {
    for (let t = 0; ; t++) {
      const R = rng(n * 1000003 + level * 7919 + t * 104729), half = Math.ceil(n / 2), sym = R() < .72, d = n === 5 ? .58 : .5; let g = Array(n * n).fill(0);
      const put = (r, c, v) => { g[r * n + c] = v; if (sym) g[r * n + n - 1 - c] = v; };
      for (let r = 0; r < n; r++) for (let c = 0; c < (sym ? half : n); c++) put(r, c, R() < d ? 1 : 0);
      if (n > 5) for (let pass = 0; pass < 2; pass++) { /* smooth noise into solid shapes */
        const o = [...g]; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { let k = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if ((x || y) && r + y >= 0 && r + y < n && c + x >= 0 && c + x < n) k += o[(r + y) * n + c + x]; g[r * n + c] = k >= 5 ? 1 : k <= 2 ? 0 : o[r * n + c]; }
        if (pass === 0) for (let k = 0; k < n * 1.3; k++) { const r = Math.floor(R() * n), c = Math.floor(R() * (sym ? half : n)); put(r, c, 1 - g[r * n + c]); }
      }
      const fill = g.reduce((a, b) => a + b, 0) / (n * n); if (fill < .38 || fill > .74) continue;
      const cl = clues(g, n), empty = cl.r.filter(x => !x[0]).length + cl.c.filter(x => !x[0]).length; if (empty > (n > 5 ? 2 : 0)) continue;
      const s = solve(cl, n); if (s && !s.includes(0)) return { sol: g, cl, tries: t + 1 };
    }
  };
  window.ApneNonogramRules = { make, solve, clues, lineLogic, runs };

  /* ---------- screen ---------- */
  let n, level, puz, g, past = [], slips = 0, hints = 0, over = false, mode = 1, ui, cv, cx, area, D = 1, S = 0, OX = 0, OY = 0, cur = null, showCur = false, levels = { 5: 1, 10: 1, 15: 1 };
  const pct = () => { let a = 0, b = 0; puz.sol.forEach((v, i) => { b += v; a += v && g[i] === 1; }); return a / b * 100; };
  const store = () => g && Apne.save(KEY, { n, level, g: g.join(''), slips, hints, over, levels, past: past.slice(-60), m: ui.pack() }, { label: DAILY ? `Today's picture, ${Apne.time(ui.secs)}` : `${n}×${n}, level ${level}`, pct: pct(), over, ...(DAILY ? { day: P.today } : {}) });
  const begin = (size, lv) => { n = size; level = lv; puz = DAILY ? { cl: P.clues, sol: solve(P.clues, n).map(v => v === 1 ? 1 : 0) } : make(n, level); g = Array(n * n).fill(0); past = []; slips = hints = 0; over = false; ui.fresh(DAILY ? 'daily' : String(n)); ui.clock = true; cur = null; store(); info(); layout(); };
  const info = () => { ui.set('level', DAILY ? 'Daily' : level); ui.set('size', `${n}×${n}`); ui.tool('undo').disabled = !past.length || over; };
  const row = r => g.slice(r * n, r * n + n), col = c => [...Array(n).keys()].map(r => g[r * n + c]);
  const same = (line, clue) => runs(line).join() === clue.join();
  function layout() {
    const w = area.clientWidth, h = area.clientHeight; if (!w || !h) return; D = Math.min(3, devicePixelRatio || 1);
    const f = n > 10 ? .6 : .46, rw = Math.max(...puz.cl.r.map(x => x.join('').length * .6 * f + (x.length - 1) * .24)) + .34, cc = Math.max(...puz.cl.c.map(x => x.length)), k = n > 10 ? .62 : .5;
    S = Math.floor(Math.min((w - 12) / (n + rw), (h - 8) / (n + cc * (k + .12) + .25), 74)); const cw = S * rw, ch = S * (k + .12) * cc + S * .25;
    OX = Math.round((w - S * n - cw) / 2 + cw); OY = Math.round((h - S * n - ch) / 2 + ch);
    cv.width = w * D; cv.height = h * D; cv.style.width = w + 'px'; cv.style.height = h + 'px'; paint();
  }
  function paint() {
    if (!S) return; cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); const k = n > 10 ? .62 : .5, W = S * n;
    cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(OX - 3, OY - 3, W + 6, W + 6, 8); cx.fill();
    cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = `700 ${Math.max(10, Math.round(S * (n > 10 ? .6 : .46)))}px Bricolage, sans-serif`;
    puz.cl.r.forEach((cl, r) => { const ok = same(row(r), cl); if (cur && cur[0] === r) { cx.fillStyle = '#ffffff24'; cx.fillRect(4, OY + r * S, OX - 8, S); } cx.fillStyle = ok ? '#e6a8f6' : '#fff'; cx.textAlign = 'right'; let x = OX - S * .1 - 6; for (const v of [...cl].reverse()) { cx.fillText(v, x, OY + r * S + S * .55); x -= cx.measureText(v).width + S * .24; } cx.textAlign = 'center'; });
    puz.cl.c.forEach((cl, c) => { const ok = same(col(c), cl); if (cur && cur[1] === c) { cx.fillStyle = '#ffffff24'; cx.fillRect(OX + c * S, 2, S, OY - 6); } cx.fillStyle = ok ? '#e6a8f6' : '#fff'; [...cl].reverse().forEach((v, i) => cx.fillText(v, OX + c * S + S / 2, OY - S * .36 - i * S * (k + .12))); });
    g.forEach((v, i) => { const x = OX + i % n * S, y = OY + Math.floor(i / n) * S;
      cx.fillStyle = v === 1 ? '#7d1f9c' : '#f5ebfa'; cx.beginPath(); cx.roundRect(x + 1.2, y + 1.2, S - 2.4, S - 2.4, v === 1 && over ? 0 : S * .14); cx.fill();
      if (v === 2) { cx.strokeStyle = '#a06bb5'; cx.lineWidth = Math.max(1.6, S * .07); cx.lineCap = 'round'; const a = S * .32; cx.beginPath(); cx.moveTo(x + a, y + a); cx.lineTo(x + S - a, y + S - a); cx.moveTo(x + S - a, y + a); cx.lineTo(x + a, y + S - a); cx.stroke(); } });
    cx.strokeStyle = '#4d0c66'; cx.lineWidth = 2; for (let i = 5; i < n; i += 5) { cx.beginPath(); cx.moveTo(OX + i * S, OY); cx.lineTo(OX + i * S, OY + W); cx.moveTo(OX, OY + i * S); cx.lineTo(OX + W, OY + i * S); cx.stroke(); }
    if (cur && showCur) { cx.strokeStyle = '#ffb800'; cx.lineWidth = 4; cx.strokeRect(OX + cur[1] * S + 2, OY + cur[0] * S + 2, S - 4, S - 4); }
  }
  const keep = () => { past.push(g.join('')); if (past.length > 200) past.shift(); };
  function after() { ui.touch(); store(); info(); paint(); if (!over && puz.sol.every((v, i) => (g[i] === 1) === (v === 1))) finish(); }
  function finish() {
    over = true; g = puz.sol.map(v => v ? 1 : 0); const [base, lim] = PTS[DAILY ? 'daily' : n], score = Math.max(10, base + Math.max(0, lim - ui.secs) - (hints + slips) * base * .1) | 0; if (!DAILY && level === levels[n]) levels[n]++;
    const r = ui.end({ won: true, score, hints }), d = DAILY && Apne.dailyDone(P.today, ui.secs, puz.sol.join(''), 'nonogram', hints + slips); past = []; store(); info(); paint(); Apne.play('win');
    ui.result('Solved!', DAILY ? d.text : r.record ? 'A new personal best for this size.' : `Level ${level} is complete.`, [[score, 'Score'], [Apne.time(ui.secs), 'Time'], [hints, 'Hints']], DAILY ? d.next : [['Next level', () => begin(n, levels[n])]]);
  }
  const act = {
    undo() { if (over || !past.length) return; g = [...past.pop()].map(Number); Apne.play('draw'); after(); },
    check() { if (over) return; const bad = g.flatMap((v, i) => v === 1 && !puz.sol[i] || v === 2 && puz.sol[i] ? [i] : []); if (!bad.length) return Apne.toast('No mistakes so far.'); keep(); bad.forEach(i => g[i] = 0); slips += bad.length; Apne.play('bad'); Apne.toast(bad.length === 1 ? '1 wrong square was cleared.' : `${bad.length} wrong squares were cleared.`); after(); },
    hint() {
      if (over) return; const known = g.map((v, i) => v === 1 && puz.sol[i] ? 1 : v === 2 && !puz.sol[i] ? 2 : 0); let best = null;
      for (let k = 0; k < 2 * n; k++) { const idx = [...Array(n).keys()].map(i => k < n ? k * n + i : i * n + k - n), now = lineLogic(k < n ? puz.cl.r[k] : puz.cl.c[k - n], idx.map(i => known[i])), hit = idx.filter((i, j) => !known[i] && now[j] && (now[j] === 1 || !best)); const f = hit.find(i => puz.sol[i]); if (f !== undefined) { best = [f, k]; break; } if (!best && hit.length) best = [hit[0], k]; }
      if (!best) return; keep(); const [i, k] = best; g[i] = puz.sol[i] ? 1 : 2; hints++; cur = [Math.floor(i / n), i % n]; showCur = true; Apne.play('good'); Apne.toast(`${k < n ? 'Row' : 'Column'} ${k % n + 1} proves this square is ${puz.sol[i] ? 'filled' : 'empty'}.`); after();
    }
  };
  const setMode = m => { mode = m; ui.board.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === m)); };
  ui = Apne.shell({
    id: 'nonogram', only: DAILY ? 'daily' : undefined, cls: 'nono', color: ['#8f22b3', '#5a1073'], info: [['time', 'Time'], ['level', 'Level'], ['size', 'Size']], store,
    tools: [{ id: 'undo', icon: 'undo', label: 'Undo', key: 'u', run: act.undo }, { id: 'check', icon: 'check', label: 'Check', key: 'c', run: act.check }, { id: 'hint', icon: 'hint', label: 'Hint', key: 'h', run: act.hint }],
    keys: [['Arrows', 'Move'], ['Space', 'Fill'], ['X', 'Cross']],
    onKey(e, k) {
      const d = { arrowleft: [0, -1], arrowright: [0, 1], arrowup: [-1, 0], arrowdown: [1, 0] }[k];
      if (d) { cur = cur ? [(cur[0] + d[0] + n) % n, (cur[1] + d[1] + n) % n] : [0, 0]; showCur = true; paint(); return true; }
      if ((k === ' ' || k === 'x') && cur && !over && !e.target.closest('button,a')) { const i = cur[0] * n + cur[1], v = k === 'x' ? 2 : 1; keep(); g[i] = g[i] === v ? 0 : v; Apne.play('move'); after(); return true; }
    },
    puzzle: () => `${n}-${level}`,
    deal(c, v) { const m = c.match(/^(5|10|15)-(\d{1,4})$/); if (!m || m[1] !== v || !+m[2]) return false; begin(+m[1], +m[2]); return true; },
    restart() { if (DAILY && over) return Apne.toast('You have solved today\'s puzzle. A new one arrives at midnight.'); ui.ask(`<h2>Restart this ${DAILY ? 'puzzle' : 'level'}?</h2><p>${DAILY ? 'All squares are cleared. The clock keeps running, so the daily result stays fair.' : 'All squares are cleared and the clock starts again.'}</p>`, [['Restart', () => { if (DAILY) { g = Array(n * n).fill(0); past = []; store(); info(); paint(); } else begin(n, level); }], ['Keep playing']]); },
    create: DAILY ? null : () => {
      ui.ask('<h2>Choose a size</h2><p>Each size continues from your own level.</p>', [[`5×5, level ${levels[5]}`, () => begin(5, levels[5]), ''], [`10×10, level ${levels[10]}`, () => begin(10, levels[10]), ''], [`15×15, level ${levels[15]}`, () => begin(15, levels[15]), ''], ['Keep playing', null, 'alt']]);
    }
  });
  ui.board.innerHTML = `<div class="area"><canvas role="img" aria-label="Nonogram grid"></canvas></div><div class="mode"><button data-m="1" aria-pressed="true">${Apne.ico('fill')}Fill</button><button data-m="2" aria-pressed="false">${Apne.ico('cross')}Cross</button></div>`;
  area = ui.board.querySelector('.area'); cv = area.querySelector('canvas'); cx = cv.getContext('2d');
  ui.board.addEventListener('click', e => { const m = e.target.closest('[data-m]'); if (m) setMode(+m.dataset.m); });
  /* drag to paint: the first square decides what the stroke does, and the stroke stays in one row or column */
  let st = null; const at = e => { const r = cv.getBoundingClientRect(), c = Math.floor((e.clientX - r.left - OX) / S), y = Math.floor((e.clientY - r.top - OY) / S); return c >= 0 && c < n && y >= 0 && y < n ? [y, c] : null; };
  const dab = p => { const i = p[0] * n + p[1]; if (g[i] === st.set || st.seen.has(i) || (st.from !== undefined && g[i] !== st.from && st.set !== 0)) return; st.seen.add(i); g[i] = st.set; Apne.play('move'); };
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => { if (over || ui.busy || st) return; const p = at(e); if (!p) return; e.preventDefault(); const v = e.button === 2 ? 2 : mode, old = g[p[0] * n + p[1]]; keep(); st = { id: e.pointerId, a: p, set: old === v ? 0 : v, from: old, axis: null, last: p, seen: new Set() }; showCur = false; cur = p; dab(p); paint(); });
  addEventListener('pointermove', e => { if (!st || e.pointerId !== st.id) return; let p = at(e); if (!p) return; if (!st.axis && (p[0] !== st.a[0] || p[1] !== st.a[1])) st.axis = Math.abs(p[1] - st.a[1]) >= Math.abs(p[0] - st.a[0]) ? 'r' : 'c'; if (st.axis === 'r') p = [st.a[0], p[1]]; else if (st.axis) p = [p[0], st.a[1]]; const q = st.last, steps = Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])); for (let i = 1; i <= steps; i++) dab([q[0] + Math.sign(p[0] - q[0]) * i, q[1] + Math.sign(p[1] - q[1]) * i]); st.last = p; cur = p; paint(); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (st && e.pointerId === st.id) { if (!st.seen.size) past.pop(); st = null; after(); } });
  Apne.ready.then(async () => {
    try { await document.fonts.load('700 20px Bricolage'); } catch {}
    const v = Apne.load(KEY), old = DAILY && Apne.peek(KEY)?.data?.day !== P.today; if (v?.levels) levels = { ...levels, ...v.levels };
    if (v && v.g && !old && (DAILY ? v.n === 10 : !v.over) && v.g.length === v.n * v.n) { ({ n, level, slips, hints, over } = v); past = v.past || []; g = [...v.g].map(Number); puz = DAILY ? { cl: P.clues, sol: solve(P.clues, n).map(v => v === 1 ? 1 : 0) } : make(n, level); ui.unpack(v.m || {}); ui.clock = !over; info(); layout(); } else if (DAILY) { begin(10, 0); if (Apne.daily('nonogram')[P.today]) { over = true; g = [...puz.sol]; ui.meta.ended = true; ui.clock = false; store(); info(); paint(); } } else begin(v?.n || 5, levels[v?.n || 5]);
    new ResizeObserver(() => layout()).observe(area); ui.record(); ui.invited();
  });
})();
