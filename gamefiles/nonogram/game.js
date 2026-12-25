/* Nonogram for Apne Games: the board, the level map, pictures, play modes, lessons and the puzzle maker. The rules are in engine.js. */
(() => {
  'use strict';
  const P = window.APNE, R = window.ApneNonogramRules, DAILY = P.game === 'daily-nonogram', KEY = DAILY ? P.game : 'nonogram', SIZES = ['5', '10', '15', '20'];
  /* base score and the seconds in which there is a time bonus; the server checks the same numbers */
  const PTS = { daily: [500, 900], 5: [100, 120], 10: [500, 900], 15: [1500, 2700], 20: [3000, 5400], color: [700, 900], picture: [600, 900] };
  const PAR = { 5: 60, 10: 360, 15: 1200, 20: 2700 }, MODES = { classic: ['Classic', 'The clock counts up. Take the time you need.'], race: ['Race', 'Finish before the time runs out.'], three: ['3 mistakes', 'Wrong squares are shown at once. The third one ends the round.'], calm: ['Relaxed', 'No clock to see and no time bonus.'] };
  const HEART = [0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0];
  const still = Apne.still, $ = s => ui.board.querySelector(s), range = n => [...Array(n).keys()], filled = v => v === 0 || v === 2 ? 0 : v;

  let kind, key, n, puz, g, past = [], slips = 0, hints = 0, over = false, play = 'classic', trial = null, before = [], ui;
  let levels = { 5: 1, 10: 1, 15: 1, 20: 1, color: 1 }, stars = {}, album = {}, mine = [], seen = false, view = '5', page = null;
  let mode = 1, cur = null, showCur = false, lit = null, pend = null, unsure = null, base = null, step = 0, reveal = 1, switched = false;
  const side = () => kind === 'tut' || kind === 'edit', opt = Apne.pref('nono', {}), auto = () => opt.auto !== false && kind !== 'tut';

  /* ---------- which puzzle ---------- */
  const unhex = (n, h) => { const b = [...h].flatMap(c => [8, 4, 2, 1].map(k => parseInt(c, 16) & k ? 1 : 0)); return b.slice(0, n * n); };
  const hex = sol => { let h = ''; for (let i = 0; i < sol.length; i += 4) h += (sol[i] * 8 + (sol[i + 1] || 0) * 4 + (sol[i + 2] || 0) * 2 + (sol[i + 3] || 0)).toString(16); return h; };
  const own = c => { const m = /^(5|10|15)-([0-9a-f]{2,57})-(.{0,24})$/su.exec(c); if (!m || m[2].length !== Math.ceil(m[1] ** 2 / 4)) return null; const n = +m[1], sol = unhex(n, m[2]); if (!sol.includes(1)) return null; const cl = R.clues(sol, n), s = R.solve(cl, n); return s && !s.includes(0) ? { n, sol, cl, name: m[3] } : null; };
  const get = (k, x) => {
    if (k === 'daily') return { n: 10, cl: P.clues, sol: R.solve(P.clues, 10).map(v => v === 1 ? 1 : 0) };
    if (k === 'tut') return { n: 5, sol: HEART, cl: R.clues(HEART, 5), name: 'Heart' };
    if (k === 'color') return { n: 10, color: true, ...R.make3(x) };
    if (k === 'picture') return R.art.find(a => a.id === x) || null;
    if (k === 'own') return own(x);
    return SIZES.includes(k) ? { n: +k, ...R.make(+k, x) } : null;
  };
  const title = () => kind === 'daily' ? 'Daily' : kind === 'picture' ? 'Picture ' + (R.art.findIndex(a => a.id === key) + 1) : kind === 'own' ? 'A friend\'s puzzle' : kind === 'color' ? `Colour level ${key}` : `${n}×${n}, level ${key}`;
  const right = i => filled(g[i]) === puz.sol[i], pct = () => { let a = 0, b = 0; puz.sol.forEach((v, i) => { if (v) { b++; if (g[i] === v) a++; } }); return a / b * 100; };
  const book = () => ({ levels, stars, album, mine, seen, play, view });
  const store = () => {
    if (!g) return; if (side()) { if (base) Apne.save(KEY, { ...base.s, ...book() }, base.meta); return; }
    const s = { n, level: DAILY ? 0 : key, kind, g: g.join(''), slips, hints, over, past: past.slice(-60), trial, m: ui.pack(), ...(DAILY ? { levels } : book()) };
    base = { s, meta: { label: DAILY ? `Today's picture, ${Apne.time(ui.secs)}` : title(), pct: pct(), over, ...(DAILY ? { day: P.today } : {}) } }; Apne.save(KEY, s, base.meta);
  };
  const clean = () => { past = []; before = []; trial = null; lit = pend = unsure = cur = null; showCur = false; reveal = 1; Z = 1; px = py = 0; coach(); };
  const begin = (k, x) => {
    k = String(k); const p = get(k, x); if (!p) return false; switched = false; if (side()) ui.unpack(base?.s.m || {}); kind = k; key = x; puz = p; n = p.n; g = Array(n * n).fill(0); slips = hints = 0; over = false; ui.stars = 0; clean(); setMode(1);
    ui.fresh(DAILY ? 'daily' : k); ui.clock = true; if (!DAILY) view = SIZES.includes(k) || k === 'color' ? k : k === 'picture' ? 'picture' : view; store(); dress(); return true;
  };
  const again = () => begin(kind, key), lim = () => Math.round((kind === 'color' ? 420 : PAR[n]) * 1.5 / 30) * 30;
  const nextPic = () => { const i = R.art.findIndex(a => a.id === key), l = [...R.art.slice(i + 1), ...R.art.slice(0, i + 1)]; return l.find(a => !album[a.id]); };
  const nextUp = () => kind === 'picture' ? nextPic() ? ['picture', nextPic().id] : null : kind === 'own' ? null : [kind, key < levels[kind] ? key + 1 : levels[kind]];
  /* everything on the screen that depends on the puzzle */
  const dress = () => { tools(); info(); layout(); map(); };
  const label = (k, t) => { const s = ui.root.querySelector(`[data-t="${k}"]`)?.nextElementSibling; if (s) s.textContent = t; };
  const hearts = () => '♥'.repeat(3 - slips) + '♡'.repeat(slips);
  const info = () => {
    ui.set('level', kind === 'edit' ? 'Maker' : kind === 'tut' ? 'Lesson' : DAILY ? 'Daily' : kind === 'own' ? 'Friend' : kind === 'picture' ? R.art.findIndex(a => a.id === key) + 1 : key); label('level', kind === 'picture' ? 'Picture' : kind === 'tut' || kind === 'edit' || kind === 'own' || DAILY ? 'Puzzle' : 'Level');
    const three = play === 'three' && !side() && !DAILY; ui.set('size', three ? hearts() : `${n}×${n}`); label('size', three ? 'Chances' : 'Size'); label('time', play === 'race' && !side() && !DAILY ? 'Left' : 'Time'); ui.set('time', clock(ui.secs));
    ui.tool('undo').disabled = !past.length || over; for (const t of ['check', 'hint', 'guess']) ui.tool(t).disabled = over || side(); if (three) ui.tool('check').disabled = true; ui.tool('guess').setAttribute('aria-pressed', trial !== null);
  };

  /* ---------- drawing ---------- */
  let cv, cx, area, D = 1, S = 0, S0 = 0, OX = 0, OY = 0, CX = 0, CY = 0, Z = 1, px = 0, py = 0, F = 12, CW = 0, CH = 0, AW = 0, AH = 0;
  const row = r => g.slice(r * n, r * n + n), col = c => range(n).map(r => g[r * n + c]), clue = k => k < n ? puz.cl.r[k] : puz.cl.c[k - n], cells = k => range(n).map(i => k < n ? k * n + i : i * n + k - n);
  const len = x => puz.color ? x[0] : x, ink = x => puz.color ? x[1] : 1;
  const same = (line, cl) => (puz.color ? R.runs3(line) : R.runs(line)).join() === cl.join();
  const shade = () => {
    if (Apne.cb) return { 1: '#0072b2', 3: '#e69f00', 4: '#2b2b2b' }; const t = ui.theme === 'classic' ? '#7d1f9c' : ui.color[1];
    if (puz.pal) return { 1: puz.pal[0], 3: puz.pal[1], 4: puz.pal[2] }; return { 1: puz.color ? '#7d1f9c' : t, 3: '#e08600', 4: '#0b7f5f' };
  };
  const onto = c => { const v = c.length === 4 ? [...c.slice(1)].map(x => parseInt(x + x, 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return v[0] * .299 + v[1] * .587 + v[2] * .114 > 125 ? '#1c1204' : '#fff'; }; /* readable on that colour */
  function layout() {
    const w = area.clientWidth, h = area.clientHeight; if (!w || !h || !puz) return; D = Math.min(3, devicePixelRatio || 1); AW = w; AH = h;
    const big = opt.big ? 1.25 : 1, f = (n > 10 ? .6 : .46) * big, L = puz.color ? .34 : 0, rows = puz.cl.r, cols = puz.cl.c, gap = puz.color ? .1 : .24, k = (n > 10 ? .62 : .5) * big + .12 + L * .4;
    const rw = Math.max(...rows.map(x => x.reduce((a, v) => a + Math.max(String(len(v)).length * .6 * f, puz.color ? f * .95 : 0) + gap + (puz.color ? .08 : 0), 0))) + .2, cc = Math.max(1, ...cols.map(x => x.length));
    S0 = Math.floor(Math.min((w - 12) / (n + rw), (h - 8) / (n + cc * k + .25), 84)); S = Math.round(S0 * Z); const u = S0 * Math.min(Z, 1.5); F = u; CW = u * rw; CH = u * (cc * k + .25);
    const fit = (all, sn, c, p) => { const room = all - c - 4; if (sn <= room) return [Math.round((all - sn - c) / 2 + c), null, 0]; const q = Math.max(0, Math.min(p, sn - room)); return [Math.round(c - q), Math.round(c), q]; };
    let a; [OX, a, px] = fit(w, S * n, CW, px); CX = a ?? OX; [OY, a, py] = fit(h, S * n, CH, py); CY = a ?? OY;
    cv.width = w * D; cv.height = h * D; cv.style.width = w + 'px'; cv.style.height = h + 'px'; ui.board.classList.toggle('small', S0 < 30 || Z > 1); paint(); layout.f = f; layout.k = k; layout.gap = gap; paint();
  }
  function paint() {
    if (!S || !puz) return; const { f = .46, k = .62, gap = .24 } = layout, W = S * n, C = shade(), edit = kind === 'edit';
    cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, AW, AH); cx.textBaseline = 'middle';
    const font = () => cx.font = `700 ${Math.max(10, Math.round(F * f))}px "Bricolage Grotesque", sans-serif`, right = Math.min(AW, OX + W + 4), low = Math.min(AH, OY + W + 4);
    const lines = range(2 * n).map(q => same(q < n ? row(q) : col(q - n), clue(q)));
    const band = (q, c) => { cx.fillStyle = c; if (q < n) cx.fillRect(4, Math.max(CY, OY + q * S), CX - 6, S); else cx.fillRect(Math.max(CX, OX + (q - n) * S), 2, S, CY - 5); };
    font();
    const num = (v, x, y, ok, w) => { cx.globalAlpha = ok ? .55 : 1; if (puz.color) { const z = F * f * 1.12; cx.fillStyle = C[ink(v)]; cx.beginPath(); cx.roundRect(x - Math.max(z, w + 6) / 2, y - z / 2 - 1, Math.max(z, w + 6), z, z * .28); cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = '#fff'; cx.stroke(); cx.fillStyle = onto(C[ink(v)]); } else cx.fillStyle = '#fff'; cx.fillText(len(v), x, y); if (ok) { cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(1.5, F * .05); cx.beginPath(); cx.moveTo(x - w * .7, y + F * f * .32); cx.lineTo(x + w * .7, y - F * f * .38); cx.stroke(); } cx.globalAlpha = 1; };
    {
      cx.save(); cx.beginPath(); cx.rect(0, CY - 2, CX, AH - CY + 2); cx.clip(); if (cur && !over) band(cur[0], '#ffffff24'); if (lit !== null && lit < n) band(lit, '#ffb52e66');
      puz.cl.r.forEach((cl, r) => { let x = CX - F * .1 - 6; cx.textAlign = 'center'; for (const v of [...cl].reverse()) { const w = cx.measureText(len(v)).width, W2 = puz.color ? Math.max(F * f * 1.12, w + 6) : w; num(v, x - W2 / 2, OY + r * S + S * .53, lines[r] && !edit, w); x -= W2 + F * gap; } }); cx.restore();
      cx.save(); cx.beginPath(); cx.rect(CX - 2, 0, AW - CX + 2, CY); cx.clip(); if (cur && !over) band(cur[1] + n, '#ffffff24'); if (lit !== null && lit >= n) band(lit, '#ffb52e66');
      puz.cl.c.forEach((cl, c) => [...cl].reverse().forEach((v, i) => { cx.textAlign = 'center'; num(v, OX + c * S + S / 2, CY - F * (.36 + (puz.color ? .06 : 0)) - i * F * k, lines[n + c] && !edit, cx.measureText(len(v)).width); })); cx.restore();
    }
    cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(CX - 3, CY - 3, right - CX + 2, low - CY + 2, 8); cx.fill();
    cx.save(); cx.beginPath(); cx.rect(CX, CY, right - CX - 3, low - CY - 3); cx.clip();
    const tint = ui.theme === 'classic' ? '#f5ebfa' : '#eef3f4', hot = ui.theme === 'classic' ? '#ecd6f5' : '#d9e5e8', mid = (n - 1) / 2, helped = auto() && !over && !edit;
    g.forEach((v, i) => {
      const r = Math.floor(i / n), c = i % n, x = OX + c * S, y = OY + r * S; if (x > AW || y > AH || x + S < CX || y + S < CY) return; let pop = 1;
      if (reveal < 1) { const t = Math.max(0, Math.min(1, reveal * 2 - Math.hypot(r - mid, c - mid) / n * 1.4)); pop = 1 + Math.sin(t * Math.PI) * .22; }
      const near = !over && cur && (cur[0] === r || cur[1] === c), on = filled(v), sh = over ? 0 : S * .14, z = over ? S * pop : S - 2.4, o = over ? (S - z) / 2 : 1.2;
      cx.fillStyle = on ? C[on] : near ? hot : over ? '#fff' : tint; cx.beginPath(); cx.roundRect(x + o, y + o, z + (over ? .6 : 0), z + (over ? .6 : 0), sh); cx.fill();
      if (on && !over && (puz.color && on !== 1)) { cx.fillStyle = onto(C[on]); cx.beginPath(); on === 3 ? cx.arc(x + S / 2, y + S / 2, S * .13, 0, 7) : cx.rect(x + S * .28, y + S * .43, S * .44, S * .14); cx.fill(); }
      if (trial !== null && on && filled(+trial[i]) !== on) { cx.strokeStyle = '#ffb52e'; cx.lineWidth = Math.max(2, S * .1); cx.setLineDash([S * .18, S * .12]); cx.strokeRect(x + S * .16, y + S * .16, S * .68, S * .68); cx.setLineDash([]); }
      const made = !v && helped && (lines[r] || lines[n + c]); if (v === 2 || made) { cx.globalAlpha = made ? .5 : 1; cx.strokeStyle = ui.theme === 'classic' ? '#8d55a5' : '#55707a'; cx.lineWidth = Math.max(1.6, S * .07); cx.lineCap = 'round'; const a = S * .32; cx.beginPath(); cx.moveTo(x + a, y + a); cx.lineTo(x + S - a, y + S - a); cx.moveTo(x + S - a, y + a); cx.lineTo(x + a, y + S - a); cx.stroke(); cx.globalAlpha = 1; }
      if (unsure?.has(i)) { cx.strokeStyle = '#c5363c'; cx.lineWidth = 3; cx.strokeRect(x + 3, y + 3, S - 6, S - 6); cx.fillStyle = '#c5363c'; cx.textAlign = 'center'; cx.font = `700 ${S * .5}px Figtree, sans-serif`; cx.fillText('?', x + S / 2, y + S * .54); }
    });
    if (!over) { cx.strokeStyle = ui.theme === 'classic' ? '#4d0c66' : ui.color[1]; cx.lineWidth = 2; for (let i = 5; i < n; i += 5) { cx.beginPath(); cx.moveTo(OX + i * S, OY); cx.lineTo(OX + i * S, OY + W); cx.moveTo(OX, OY + i * S); cx.lineTo(OX + W, OY + i * S); cx.stroke(); } }
    if (lit !== null) { cx.strokeStyle = '#c46a00'; cx.lineWidth = 4; lit < n ? cx.strokeRect(OX + 2, OY + lit * S + 2, W - 4, S - 4) : cx.strokeRect(OX + (lit - n) * S + 2, OY + 2, S - 4, W - 4); }
    if (cur && showCur && !over) { cx.strokeStyle = '#17231f'; cx.lineWidth = 6; cx.strokeRect(OX + cur[1] * S + 3, OY + cur[0] * S + 3, S - 6, S - 6); cx.strokeStyle = '#ffb800'; cx.lineWidth = 3; cx.strokeRect(OX + cur[1] * S + 3, OY + cur[0] * S + 3, S - 6, S - 6); }
    cx.restore();
    /* how many squares this stroke covers */
    if (st && st.axis) { const m = Math.max(Math.abs(st.last[0] - st.a[0]), Math.abs(st.last[1] - st.a[1])) + 1, x = Math.max(24, Math.min(AW - 24, OX + (st.last[1] + .5) * S)), y = Math.max(20, OY + st.last[0] * S - 26); cx.fillStyle = '#17231f'; cx.beginPath(); cx.roundRect(x - 21, y - 16, 42, 32, 12); cx.fill(); cx.fillStyle = '#ffb52e'; cx.font = '800 20px "Bricolage Grotesque", sans-serif'; cx.textAlign = 'center'; cx.fillText(m, x, y + 1); }
  }
  /* zoom keeps the point under the fingers in place */
  const zoom = (z, x = AW / 2, y = AH / 2) => { z = Math.max(1, Math.min(S0 ? Math.max(2, 64 / S0) : 2, z)); if (z === Z) return; const gx = (x - OX) / S, gy = (y - OY) / S; Z = z; S = Math.round(S0 * Z); const u = S0 * Math.min(Z, 1.5) / F; px = CW * u - (x - gx * S); py = CH * u - (y - gy * S); layout(); };
  const pan = (dx, dy) => { px -= dx; py -= dy; layout(); };

  /* ---------- the note under the board ---------- */
  const coach = (text, buttons = []) => {
    const b = $('.coach'); if (!b || !text && b.hidden) return; b.hidden = !text; b.innerHTML = text ? `<p>${text}</p><div></div>` : '';
    for (const [t, fn, c = 'alt'] of buttons) { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn small ' + c; x.textContent = t; x.onclick = fn; b.lastChild.append(x); } if (puz && g) layout();
  };
  const tools = () => {
    const c = shade(), l = kind === 'edit' ? [] : puz.color ? [...new Set(puz.sol.filter(Boolean))].sort() : [1], chip = v => `<i style="background:${c[v]}">${v === 1 ? '' : `<u class="${v === 3 ? 'd' : 'b'}" style="background:${onto(c[v])}"></u>`}</i>`;
    const names = { 1: 'First colour', 3: 'Second colour, dot', 4: 'Third colour, bar' };
    $('.mode').innerHTML = (kind === 'edit' ? '' : l.map(v => `<button type="button" data-m="${v}"${puz.color ? ` aria-label="${names[v]}"` : ''}>${puz.color ? chip(v) : Apne.ico('fill') + 'Fill'}</button>`).join('') + `<button type="button" data-m="2"${puz.color ? ' aria-label="Cross"' : ''}>${Apne.ico('cross')}${puz.color ? '' : 'Cross'}</button>`) + `<span class="zoom"><button type="button" data-z="-1" aria-label="Zoom out">${Apne.ico('out')}</button><button type="button" data-z="1" aria-label="Zoom in">${Apne.ico('add')}</button></span>`; setMode(l.includes(mode) || mode === 2 ? mode : 1);
  };
  const setMode = m => { mode = m; ui.board.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === m)); };

  /* ---------- a move ---------- */
  const keep = () => { past.push(g.join('')); if (past.length > 200) past.shift(); };
  function after() {
    if (kind === 'edit') { unsure = null; puz.cl = R.clues(g.map(v => v === 1 ? 1 : 0), n); layout(); info(); return; }
    if (kind !== 'tut') ui.touch(); if (pend && pend.cells.every(i => g[i] === (puz.sol[i] || 2))) drop(); store(); info(); paint();
    if (kind === 'tut') return lesson(); if (!over && puz.sol.every((v, i) => right(i))) finish();
  }
  const drop = () => { pend = null; lit = null; coach(trial !== null ? GUESS : '', trial !== null ? guessing() : []); };
  /* one square of a stroke. In "3 mistakes" a wrong square is put right at once. */
  const put = (i, v) => { if (play === 'three' && !side() && !DAILY && filled(v) && puz.sol[i] !== v) { g[i] = puz.sol[i] ? 0 : 2; slips++; Apne.play('bad'); info(); if (slips >= 3) lose('Three mistakes', 'The round is over, but the level is still yours to try.'); else Apne.toast(`That square is wrong. ${3 - slips} ${slips === 2 ? 'chance' : 'chances'} left.`); return false; } g[i] = v; Apne.play('move'); return true; };
  function lose(t, text) {
    if (over) return; over = true; st = null; ui.end({ won: false, hints }); clean(); store(); info(); paint(); Apne.play('lose');
    ui.result(t, text, [[`${Math.floor(pct())}%`, 'Found'], [Apne.time(ui.secs), 'Time'], [hints, 'Hints']], [['Try again', again], ['Another puzzle', () => chooser(), 'alt']]);
  }
  function finish() {
    over = true; trial = null; g = [...puz.sol]; const pk = DAILY ? 'daily' : kind, [b, l] = PTS[pk] || [100, 0], calm = play === 'calm' && !DAILY, score = Math.max(10, b + (calm ? 0 : Math.max(0, l - ui.secs)) - (hints + slips) * b * .1) | 0;
    const quick = !calm && ui.secs <= (kind === 'color' ? 420 : PAR[n]), got = 1 + (hints + slips === 0) + quick; ui.stars = DAILY || kind === 'own' ? 0 : got;
    if (SIZES.includes(kind) || kind === 'color') { const a = (stars[kind] || '').padEnd(key, '0').split(''); a[key - 1] = String(Math.max(got, +a[key - 1])); stars[kind] = a.join(''); if (key === levels[kind]) levels[kind]++; }
    if (kind === 'picture') album[key] = Math.max(got, album[key] || 0);
    const p = puz, had = p.name; clean(); store(); const r = ui.end({ won: true, score, hints }), d = DAILY && Apne.dailyDone(P.today, ui.secs, p.sol.join(''), 'nonogram', hints + slips); store(); info(); map(); Apne.play('reveal');
    if (still()) paint(); else { reveal = 0; const t0 = performance.now(), go = t => { reveal = Math.min(1, (t - t0) / 1100); paint(); if (reveal < 1 && over) requestAnimationFrame(go); }; requestAnimationFrame(go); }
    const nx = !DAILY && nextUp(), text = DAILY ? d.text : kind === 'picture' ? `You drew: ${had}. It is now in your album.` : kind === 'own' ? had ? `Your friend calls it: ${Apne.esc(had)}.` : 'A puzzle made by a friend.' : r.record ? 'A new personal best for this size.' : `Level ${key} is complete.`;
    const why = ui.stars ? `<p class="starline"><span class="strs" role="img" aria-label="${got} of 3 stars">${starsHTML(got)}</span></p>` : '';
    ui.result('Solved!', text + (ui.stars && got < 3 ? ` <small class="why">${[hints + slips ? 'One star is for no hints and no mistakes.' : '', quick ? '' : calm ? 'The time star needs a clock.' : `One star is for ${Apne.time(kind === 'color' ? 420 : PAR[n])} or faster.`].filter(Boolean).join(' ')}</small>` : ''), [[score, 'Score'], [calm ? 'Relaxed' : Apne.time(ui.secs), calm ? 'Mode' : 'Time'], [hints, 'Hints']], DAILY ? d.next : kind === 'own' ? [['Make one yourself', () => maker()], ['Play a level', () => begin('5', levels[5]), 'alt']] : [nx ? [kind === 'picture' ? 'Next picture' : 'Next level', () => begin(...nx)] : ['See the album', () => chooser('picture')]], why);
  }
  const starsHTML = k => [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${i < k ? 'on' : ''}"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8Z"/></svg>`).join('');

  /* ---------- hints that explain ---------- */
  const reason = (k, now, known) => {
    const cl = clue(k), who = `${k < n ? 'Row' : 'Column'} ${k % n + 1}`, L = cl.map(len).filter(Boolean), sum = L.reduce((a, b) => a + b, 0), gaps = cl.filter((v, i) => i && (!puz.color || v[1] === cl[i - 1][1])).length, idx = cells(k), had = idx.map(i => known[i]), on = had.filter(v => filled(v)).length, adds = now.some((v, i) => !had[i] && filled(v)), slack = n - sum - gaps, big = Math.max(0, ...L);
    if (idx.some(i => g[i] && (filled(g[i]) !== puz.sol[i]))) return `${who} has a wrong mark. Follow the numbers again: ${L.join(', ') || 0}.`;
    if (!sum) return `${who} has no filled squares, so all of it is empty.`; if (on === sum) return `${who} already has all its ${sum} filled squares. The rest is empty.`;
    if (!slack) return `${who}: ${L.join(' + ')}${gaps ? ` and ${gaps} ${gaps === 1 ? 'gap' : 'gaps'}` : ''} make ${n}. That is the whole line, so every square is fixed.`;
    if (adds && !had.some(Boolean)) return `${who}: the ${big} has only ${slack} ${slack === 1 ? 'square' : 'squares'} of room to move. Its middle is filled wherever it sits.`;
    if (adds) return `${who} needs ${L.join(', ')}. With the squares you know, some places are filled in every possible way.`; return `${who} needs ${L.join(', ')}. No run can reach some of its open squares, so they are empty.`;
  };
  const find = () => {
    const known = g.map((v, i) => v && (v === 2 ? !puz.sol[i] : puz.sol[i] === v) ? v : 0); let best = null;
    for (let k = 0; k < 2 * n; k++) { const idx = cells(k), now = (puz.color ? R.logic3 : R.lineLogic)(clue(k), idx.map(i => known[i])), hit = idx.filter((i, j) => !known[i] && now[j]); if (!hit.length) continue; const f = hit.some(i => puz.sol[i]), b = { k, cells: hit, f, text: reason(k, now, known) }; if (!best || f && !best.f || f === best.f && hit.length > best.cells.length) best = b; }
    return best;
  };
  const GUESS = 'You are trying something out. New squares have a dashed frame.';
  const guessing = () => [['Keep them', () => endGuess(true), ''], ['Take them back', () => endGuess(false)]];
  const endGuess = yes => { if (trial === null) return; if (yes) past = [...before, trial]; else { g = [...trial].map(Number); past = before; } trial = null; before = []; drop(); Apne.play(yes ? 'good' : 'draw'); after(); };
  const act = {
    undo() { if (over || !past.length) return; g = [...past.pop()].map(Number); Apne.play('draw'); after(); },
    check() { if (over || side()) return; const bad = g.flatMap((v, i) => filled(v) && puz.sol[i] !== v || v === 2 && puz.sol[i] ? [i] : []); if (!bad.length) return Apne.toast('No mistakes so far.'); keep(); bad.forEach(i => g[i] = 0); slips += bad.length; Apne.play('bad'); Apne.toast(bad.length === 1 ? '1 wrong square was cleared.' : `${bad.length} wrong squares were cleared.`); after(); },
    hint() {
      if (over || side()) return; if (pend) return act.fill(); const b = find(); if (!b) return; hints++; pend = b; lit = b.k; cur = null; ui.touch(); Apne.play('good');
      coach(b.text, [['Fill it for me', () => act.fill(), ''], ['I will do it', () => { pend = null; lit = null; drop(); paint(); }]]); store(); info(); paint();
    },
    fill() { if (!pend) return; const p = pend; keep(); p.cells.forEach(i => g[i] = puz.sol[i] || 2); drop(); Apne.play('good'); after(); },
    guess() { if (over || side()) return; if (trial !== null) return coach(GUESS, guessing()); pend = lit = null; trial = g.join(''); before = past; past = []; coach(GUESS, guessing()); store(); info(); paint(); }
  };

  /* ---------- first lesson ---------- */
  const STEPS = [
    [1, 'Row 2 says 5 and the grid is 5 wide, so every square is filled. Drag across the row.', [5, 6, 7, 8, 9], 1], [2, 'Row 3 says 5 as well. Fill it too.', [10, 11, 12, 13, 14], 1],
    [5, 'Column 1 says 2, and it already has two. Press Cross and mark its other squares as empty.', [0, 15, 20], 2], [9, 'Column 5 is the same: two are there, so cross out the rest.', [4, 19, 24], 2],
    [3, 'Row 4 says 3. Both ends are crossed out, so the three in the middle are filled. Press Fill first.', [16, 17, 18], 1], [0, 'Row 1 says 1 1: two single squares with a gap between them. Only one way fits.', [1, 3], 1],
    [7, 'Column 3 says 4 and has three. Row 1 is finished, so the last one is at the bottom.', [22], 1]];
  const lesson = () => {
    while (step < STEPS.length && STEPS[step][2].every(i => g[i] === STEPS[step][3])) { step++; Apne.play('good'); }
    if (step >= STEPS.length) { lit = null; coach(); over = true; g = [...HEART]; info(); paint(); Apne.play('reveal'); seen = true; ui.ask('<h2>It is a heart!</h2><p>That is all there is to it. Numbers, gaps and a little logic.</p>', [['Start playing', leave], ['Do it again', () => learn(), 'alt']], false); return; }
    lit = STEPS[step][0]; coach(`<b>Step ${step + 1} of ${STEPS.length}.</b> ${STEPS[step][1]}`, [['Leave the lesson', leave]]); paint();
  };
  const enter = (k, p) => { if (switched) { switched = false; again(); } if (!side()) store(); kind = k; key = null; puz = p; n = p.n; g = Array(n * n).fill(0); slips = hints = 0; over = false; clean(); mode = 1; ui.unpack({ variant: 'own' }); ui.clock = false; step = 0; };
  const learn = () => { enter('tut', get('tut')); dress(); lesson(); };
  const leave = () => { seen = true; if (!base || !resume(base.s)) begin('5', levels[5]); store(); };

  /* ---------- make your own puzzle ---------- */
  const maker = (size = 10, sol) => {
    enter('edit', { n: size, sol: Array(size * size).fill(0), cl: { r: [], c: [] } }); if (sol) g = [...sol]; puz.cl = R.clues(g, n); dress();
    coach('Draw a picture. The numbers appear by themselves.', [['Check and share', proof, ''], ['Change size', () => ui.ask('<h2>Size of your puzzle</h2><p>The picture starts again.</p>', [5, 10, 15].map(s => [`${s}×${s}`, () => maker(s), s === n ? '' : 'alt']))], ['Leave', leave]]);
  };
  const proof = () => {
    const sol = g.map(v => v === 1 ? 1 : 0); if (sol.reduce((a, b) => a + b, 0) < n) return Apne.toast('Fill a few more squares first.'); const s = R.solve(R.clues(sol, n), n), left = s.flatMap((v, i) => v ? [] : [i]);
    if (left.length) { unsure = new Set(left); paint(); Apne.play('bad'); return Apne.toast(`${left.length} squares would need a guess. Change the picture near the question marks.`); }
    const d = ui.ask('<h2>It works!</h2><p>Your puzzle can be solved without guessing. Give it a name. Your friend sees it after solving.</p><input class="copy" id="pname" maxlength="24" aria-label="Name of your puzzle" placeholder="Name of your puzzle" autocomplete="off">', [['Get the link', () => { const t = d.querySelector('#pname').value.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 24), h = hex(sol); mine = [[n, h, t], ...mine.filter(m => m[1] !== h || m[0] !== n)].slice(0, 12); store(); send(n, h, t); }], ['Keep drawing', null, 'alt']]);
  };
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const send = (n, h, t) => ui.send('Send your puzzle', `I made a ${n}×${n} Nonogram for you. Can you find the picture?`, location.origin + '/games/nonogram#p=' + b64(`${n}-${h}-${t}`), 'Nonogram');
  const visitor = () => {
    const m = location.hash.match(/^#p=([\w-]{4,400})$/); if (!m || DAILY) return false; history.replaceState(null, '', location.pathname + location.search); let c = '', p = null; try { c = un64(m[1]); p = own(c); } catch {}
    if (!p) { Apne.toast('This puzzle link is not complete, so here is your own game.'); return true; } ui.ask(`<h2>A friend made this for you</h2><p>A ${p.n}×${p.n} Nonogram. You see its name when you solve it.${ui.meta.started && !ui.meta.ended ? ' Your saved round here will end.' : ''}</p>`, [['Play it', () => begin('own', c)], ['Not now', null, 'alt']]); return true;
  };

  /* ---------- level map, album and modes ---------- */
  const tabs = [['5', '5×5'], ['10', '10×10'], ['15', '15×15'], ['20', '20×20'], ['color', 'Colour'], ['picture', 'Pictures']], little = k => `<small aria-hidden="true">${k ? '★'.repeat(k) : ''}</small>`;
  const mini = a => { const c = a.pal || ['#7d1f9c'], q = { 1: c[0], 3: c[1], 4: c[2] }; return `<svg viewBox="0 0 ${a.n} ${a.n}" aria-hidden="true" shape-rendering="crispEdges">${range(a.n).map(r => { let h = ''; for (let c = 0; c < a.n;) { const v = a.sol[r * a.n + c]; let e = c + 1; while (e < a.n && a.sol[r * a.n + e] === v) e++; if (v) h += `<path fill="${q[v]}" d="M${c} ${r}H${e}V${r + 1}H${c}Z"/>`; c = e; } return h; }).join('')}</svg>`; };
  const grid = (v, compact) => {
    if (v === 'picture') return `<div class="album">${R.art.map((a, i) => `<button type="button" data-pic="${a.id}" class="${album[a.id] ? 'got' : ''}${kind === 'picture' && key === a.id ? ' now' : ''}" aria-label="${album[a.id] ? `${a.name}, ${album[a.id]} of 3 stars` : `Picture ${i + 1}, ${a.n}×${a.n}${a.color ? ', in colour' : ''}, not solved yet`}">${album[a.id] ? mini(a) + `<b>${a.name}</b>` : `<i>${i + 1}</i><b>${a.n}×${a.n}${a.color ? ' colour' : ''}</b>`}${little(album[a.id])}</button>`).join('')}</div>`;
    const top = levels[v], per = compact ? 20 : 30, pages = Math.ceil(Math.max(top, per) / per), p = Math.min(pages - 1, Math.max(0, page ?? Math.floor((top - 1) / per)));
    return `${pages > 1 ? `<div class="pg"><button type="button" data-pg="${p - 1}"${p ? '' : ' disabled'} aria-label="Earlier levels">${Apne.ico('undo')}</button><span>Levels ${p * per + 1} to ${p * per + per}</span><button type="button" data-pg="${p + 1}"${p < pages - 1 ? '' : ' disabled'} aria-label="Later levels">${Apne.ico('next')}</button></div>` : ''}<div class="lv">${range(per).map(i => { const l = p * per + i + 1, s = +(stars[v] || '')[l - 1] || 0, done = l < top, open = l <= top, now = kind === v && key === l; return `<button type="button" data-lv="${l}" class="${done ? 'got' : ''}${l === top ? ' next' : ''}${now ? ' now' : ''}"${open ? '' : ' disabled'} aria-label="Level ${l}${done ? s ? `, ${s} of 3 stars` : ', solved' : l === top ? ', next' : ', locked'}">${l}${done && !s ? '<small aria-hidden="true">✓</small>' : little(s)}</button>`; }).join('')}</div>`;
  };
  const board = (v, compact) => `<div class="kinds" role="group" aria-label="Kind of puzzle">${tabs.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === v}">${l}</button>`).join('')}</div>${grid(v, compact)}`;
  const wire = (el, redraw, close) => el.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.k) { view = d.k; page = null; redraw(); } else if (d.pg) { page = +d.pg; redraw(); } else if (d.lv || d.pic) { const go = () => { close?.(); begin(d.pic ? 'picture' : view, d.pic || +d.lv); ui.root.scrollIntoView({ block: 'nearest' }); }; go(); } else return;
    if (d.k || d.pg) el.querySelector(d.k ? `[data-k="${d.k}"]` : `[data-pg="${d.pg}"]:not(:disabled),[data-pg]:not(:disabled)`)?.focus({ preventScroll: true });
  };
  const panel = !DAILY && document.getElementById('extra');
  function map() { if (!panel) return; const t = Object.values(stars).join('').split('').reduce((a, c) => a + +c, 0) + Object.values(album).reduce((a, b) => a + b, 0); panel.hidden = false; panel.innerHTML = `<div class="shead"><h2>Levels</h2><span>${Apne.ico('star')}${t} ${t === 1 ? 'star' : 'stars'}</span></div><div class="lvbox">${board(view, true)}</div>`; wire(panel.querySelector('.lvbox'), map); }
  function chooser(v) {
    if (v) view = v; page = null; const d = ui.ask(`<h2>Choose a puzzle</h2><div class="lvbox"></div><h3>How do you want to play?</h3><div class="pick two modes">${Object.entries(MODES).map(([k, [t]]) => `<button type="button" data-v="${k}" aria-pressed="${k === play}">${t}</button>`).join('')}</div><p class="modetext" role="status"></p>`, [['Play', () => { const a = view === 'picture' ? nextPic() || R.art[0] : 0; begin(view, a ? a.id : levels[view]); }], ['Make a puzzle', () => maker(), 'alt half'], ['How it works', () => learn(), 'alt half'], ['Keep playing', () => { store(); if (!side()) { info(); } }, 'alt']]);
    d.classList.add('big'); const box = d.querySelector('.lvbox'), go = d.querySelector('.btn'), draw = () => { box.innerHTML = board(view) + (mine.length && view === 'picture' ? `<h3>Puzzles you made</h3><div class="album">${mine.map((m, i) => `<button type="button" data-mine="${i}" class="got" aria-label="Send ${Apne.esc(m[2] || 'your puzzle')} to a friend">${mini({ n: m[0], sol: unhex(m[0], m[1]) })}<b>${Apne.esc(m[2] || 'No name')}</b></button>`).join('')}</div>` : ''); go.textContent = view === 'picture' ? 'Play the next picture' : `Play ${view === 'color' ? 'colour ' : ''}level ${levels[view]}`; box.querySelectorAll('[data-mine]').forEach(b => b.onclick = e => { e.stopPropagation(); send(...mine[+b.dataset.mine]); }); };
    draw(); wire(box, draw, () => ui.close()); const say = () => { d.querySelector('.modetext').textContent = MODES[play][1]; d.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === play)); }; say();
    d.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (b.dataset.v === play) return; play = b.dataset.v; say(); if (!side() && ui.meta.started && !over) switched = true; else info(); }); switched = false;
    d.onclose = () => { d.onclose = null; if (switched) { switched = false; if (!over && !side()) { again(); Apne.toast(`${MODES[play][0]}: this puzzle starts again.`); } } };
  }

  /* ---------- screen ---------- */
  const clock = s => side() ? '0:00' : DAILY || play === 'classic' || play === 'three' ? Apne.time(s) : play === 'calm' ? 'Off' : Apne.time(Math.max(0, lim() - s));
  ui = Apne.shell({
    id: 'nonogram', only: DAILY ? 'daily' : undefined, cls: 'nono', color: ['#8f22b3', '#5a1073'], info: [['time', 'Time'], ['level', 'Level'], ['size', 'Size']], store, resultDelay: () => still() ? 500 : 1500,
    time: clock, tick(s) { if (play === 'race' && !DAILY && !side() && !over && s >= lim()) lose('Time is up', 'So close. The same puzzle is waiting for another try.'); },
    onLook() { if (puz) { tools(); layout(); } },
    options: [['Automatic crosses', () => opt.auto !== false, () => { opt.auto = opt.auto === false; Apne.setPref('nono', opt); paint(); }], ['Large numbers', () => !!opt.big, () => { opt.big = !opt.big; Apne.setPref('nono', opt); layout(); }]],
    tools: [{ id: 'undo', icon: 'undo', label: 'Undo', key: 'u', run: act.undo }, { id: 'check', icon: 'check', label: 'Check', key: 'c', run: act.check }, { id: 'hint', icon: 'hint', label: 'Hint', key: 'h', run: act.hint }, { id: 'guess', icon: 'guess', label: 'Guess', key: 'g', run: act.guess }],
    keys: [['Arrows', 'Move'], ['Space', 'Fill'], ['X', 'Cross'], ['+ −', 'Zoom']],
    onKey(e, k) {
      const d = { arrowleft: [0, -1], arrowright: [0, 1], arrowup: [-1, 0], arrowdown: [1, 0] }[k];
      if (d) { if (e.target.closest?.('.shell button')) e.target.blur(); cur = cur ? [(cur[0] + d[0] + n) % n, (cur[1] + d[1] + n) % n] : [0, 0]; showCur = true; if (Z > 1) { const x = OX + cur[1] * S, y = OY + cur[0] * S; pan(x < CX ? CX - x : x + S > AW ? AW - x - S - 4 : 0, y < CY ? CY - y : y + S > AH ? AH - y - S - 4 : 0); } else paint(); return true; }
      if (k === '+' || k === '=' || k === '-') { zoom(Z * (k === '-' ? 1 / 1.35 : 1.35)); return true; }
      if (puz.color && /^[123]$/.test(k)) { const v = [1, 3, 4][k - 1]; if (puz.sol.includes(v)) setMode(v); return true; }
      if ((k === ' ' || k === 'x') && cur && !over && !e.target.closest('button,a')) { const i = cur[0] * n + cur[1], v = k === 'x' ? 2 : mode === 2 ? 1 : mode; keep(); if (g[i] === v) { g[i] = 0; Apne.play('move'); } else put(i, v); if (!over) after(); return true; }
    },
    puzzle: () => kind === 'own' ? '' : kind === 'color' ? 'c-' + key : kind === 'picture' ? 'p-' + key : `${n}-${key}`,
    deal(c, v) { const m = c.match(/^(5|10|15|20)-(\d{1,4})$/), q = c.match(/^c-(\d{1,4})$/), a = c.match(/^p-([a-z]+)$/); if (m && m[1] === v && +m[2]) return begin(m[1], +m[2]); if (q && v === 'color' && +q[1]) return begin('color', +q[1]); return !!a && v === 'picture' && begin('picture', a[1]); },
    restart() { if (kind === 'tut') return learn(); if (kind === 'edit') return maker(n); if (DAILY && over) return Apne.toast('You have solved today\'s puzzle. A new one arrives at midnight.'); ui.ask(`<h2>Restart this ${DAILY ? 'puzzle' : 'level'}?</h2><p>${DAILY ? 'All squares are cleared. The clock keeps running, so the daily result stays fair.' : 'All squares are cleared and the clock starts again.'}</p>`, [['Restart', () => { if (DAILY) { g = Array(n * n).fill(0); clean(); store(); info(); paint(); } else again(); }], ['Keep playing']]); },
    create: DAILY ? null : () => chooser()
  });
  ui.board.innerHTML = '<div class="area"><canvas role="img" aria-label="Nonogram grid"></canvas></div><div class="coach" role="status" hidden></div><div class="mode"></div>';
  area = $('.area'); cv = area.querySelector('canvas'); cx = cv.getContext('2d');
  ui.board.addEventListener('click', e => { const m = e.target.closest('[data-m]'), z = e.target.closest('[data-z]'); if (m) setMode(+m.dataset.m); if (z) zoom(Z * (z.dataset.z > 0 ? 1.4 : 1 / 1.4)); });

  /* drag to paint: the first square decides what the stroke does, and the stroke stays in one row or column. Two fingers zoom and move the board. */
  let st = null, two = null; const on = new Map(), at = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, c = Math.floor((x - OX) / S), y2 = Math.floor((y - OY) / S); return x >= CX - 2 && y >= CY - 2 && c >= 0 && c < n && y2 >= 0 && y2 < n ? [y2, c] : null; };
  const crossed = i => !g[i] && auto() && kind !== 'edit' && (same(row(Math.floor(i / n)), clue(Math.floor(i / n))) || same(col(i % n), clue(n + i % n)));
  const dab = p => { const i = p[0] * n + p[1]; if (over || st.stop || g[i] === st.set || st.seen.has(i) || (st.from !== undefined && g[i] !== st.from && st.set !== 0) || st.seen.size && st.skip.has(i)) return; st.seen.add(i); if (!st.set) { g[i] = 0; Apne.play('move'); } else if (!put(i, st.set)) st.stop = true; };
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    if (over || ui.busy) return; on.set(e.pointerId, [e.clientX, e.clientY]);
    if (on.size === 2) { if (st) { if (st.seen.size && past.length && !st.stop) g = [...past[past.length - 1]].map(Number); past.pop(); st = null; } const [a, b] = [...on.values()]; two = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: Z, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; paint(); return; }
    if (st || on.size > 2) return; const p = at(e); if (!p) return; e.preventDefault(); const v = e.button === 2 ? 2 : mode, i = p[0] * n + p[1], old = g[i]; keep(); unsure = null;
    st = { id: e.pointerId, a: p, set: old === v ? 0 : v, from: old, axis: null, last: p, seen: new Set(), skip: new Set(range(n * n).filter(crossed)) }; showCur = false; cur = p; dab(p); if (st) paint();
  });
  addEventListener('pointermove', e => {
    if (on.has(e.pointerId)) on.set(e.pointerId, [e.clientX, e.clientY]);
    if (two && on.size >= 2) { const [a, b] = [...on.values()], r = cv.getBoundingClientRect(), d = Math.hypot(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; zoom(two.z * d / two.d, x - r.left, y - r.top); if (Z > 1) pan(x - two.x, y - two.y); two.x = x; two.y = y; return; }
    if (!st || e.pointerId !== st.id) return; let p = at(e); if (!p) return; if (!st.axis && (p[0] !== st.a[0] || p[1] !== st.a[1])) st.axis = Math.abs(p[1] - st.a[1]) >= Math.abs(p[0] - st.a[0]) ? 'r' : 'c'; if (st.axis === 'r') p = [st.a[0], p[1]]; else if (st.axis) p = [p[0], st.a[1]];
    const q = st.last, steps = Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])); for (let i = 1; i <= steps && st; i++) dab([q[0] + Math.sign(p[0] - q[0]) * i, q[1] + Math.sign(p[1] - q[1]) * i]); if (!st) return; st.last = p; cur = p; paint();
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { on.delete(e.pointerId); if (on.size < 2) two = null; if (st && e.pointerId === st.id) { if (!st.seen.size) past.pop(); st = null; if (!over) after(); } });
  cv.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); const r = cv.getBoundingClientRect(); zoom(Z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top); } else if (Z > 1) { e.preventDefault(); pan(-e.deltaX, -e.deltaY); } }, { passive: false });
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || st || two || over) return; const p = at(e), k = p?.join(); if (k === cur?.join() || showCur && !p) return; cur = p; showCur = false; paint(); });
  cv.addEventListener('pointerleave', () => { if (!st && !showCur && cur) { cur = null; paint(); } });

  /* ---------- start ---------- */
  const resume = v => {
    const k = DAILY ? 'daily' : v.kind || String(v.n), x = v.level; if (v.over && !DAILY || !v.g) return false; const p = get(k, x); if (!p || v.g.length !== p.n ** 2 || !/^[0-4]+$/.test(v.g)) return false;
    kind = k; key = x; puz = p; n = p.n; clean(); mode = 1; ({ slips = 0, hints = 0, over = false } = v); past = v.past || []; trial = v.trial ?? null; g = [...v.g].map(Number); ui.unpack(v.m || {}); ui.clock = !over; dress(); if (trial !== null) coach(GUESS, guessing()); return true;
  };
  Apne.ready.then(async () => {
    try { await document.fonts.load('700 20px "Bricolage Grotesque"'); } catch {}
    const v = Apne.load(KEY), old = DAILY && Apne.peek(KEY)?.data?.day !== P.today;
    if (v?.levels) { levels = { ...levels, ...v.levels }; if (!DAILY) { stars = v.stars || {}; album = v.album || {}; mine = v.mine || []; seen = v.seen !== false; play = MODES[v.play] ? v.play : 'classic'; view = tabs.some(t => t[0] === v.view) ? v.view : String(v.n || 5); } }
    if (!v || old || !resume(v)) {
      if (DAILY) { begin('daily', 0); if (Apne.daily('nonogram')[P.today]) { over = true; g = [...puz.sol]; ui.meta.ended = true; ui.clock = false; store(); info(); paint(); } }
      else { const k = v ? v.kind && v.kind !== 'own' ? v.kind : String(v.n) : '5'; if (k === 'picture') { const a = R.art.find(a => !album[a.id]) || R.art[0]; begin('picture', a.id); } else begin(levels[k] ? k : '5', levels[k] || levels[5]); }
    }
    new ResizeObserver(() => layout()).observe(area); ui.record(); if (visitor()) return; ui.invited();
    if (!DAILY && !seen && !v && !location.hash) coach('New here? A short lesson shows you how it works.', [['Show me', () => learn(), ''], ['No, thanks', () => { seen = true; coach(); store(); }]]);
  });
})();
