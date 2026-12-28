/* Nonogram for Apne Games: one round, from the first square to the result. The rules are in engine.js, saving in store.js, drawing in view.js, hints in hints.js,
   the level map and everything around it in hub.js, the lessons in lessons.js and the puzzle maker in maker.js. All of them share the state G. */
window.ApneNonogramText.need(window.ApneNonogramText.pick(), () => {
  'use strict';
  const P = window.APNE, R = window.ApneNonogramRules, ST = window.ApneNonogramStore, VW = window.ApneNonogramView, ART = window.ApneNonogramArt, DAILY = P.game === 'daily-nonogram', KEY = DAILY ? P.game : 'nonogram', SIZES = ['5', '10', '15', '20', '25'], range = n => [...Array(n).keys()];
  /* base score and the seconds in which there is a time bonus; the server checks the same numbers. Each step of difficulty adds a tenth of the base. */
  const PTS = { daily: [500, 900], 5: [100, 120], 10: [500, 900], 15: [1500, 2700], 20: [3000, 5400], 25: [5000, 9000], color: [700, 900], picture: [600, 900] }, PAR = { 5: 60, 10: 360, 15: 1200, 20: 2700, 25: 4500 };
  const MODES = { classic: ['Classic', 'The clock counts up. Take the time you need.'], race: ['Race', 'Finish before the time runs out.'], three: ['3 hearts', 'A wrong square, cross or colour is put right at once and costs a heart. You get one extra heart in each round.'], calm: ['Relaxed', 'No clock to see and no time bonus.'] };

  /* ---------- settings ---------- */
  const opt = Apne.pref('nono', {}), look = Apne.pref('look', {}); if (!VW.THEMES[opt.theme]) opt.theme = opt.paper === false ? 'dusk' : { forest: 'forest', ocean: 'ocean', copper: 'sunset', slate: 'bw' }[look.t] || 'purple';
  const lang = window.ApneNonogramText.pick(), T = window.ApneNonogramText(lang), N = (k, one, many) => T(k === 1 ? one : many, k);

  /* ---------- the shared state ---------- */
  const CARDS = (ART?.cards || []).map(([id, name, l]) => ({ id, name, scene: ART.scenes[id], pics: l.map(([pid, name, pix]) => { const sol = [...pix].map(c => +(c !== '.' && c === c.toLowerCase())), n = Math.sqrt(sol.length); return { id: pid, name, pix, sol, n, card: id, cl: null }; }) })), PIECE = Object.fromEntries(CARDS.flatMap(c => c.pics.map(a => [a.id, a])));
  const SKY = { rain: '#e6eef5', lights: '#efe6f7', hills: '#e3edf6', coast: '#e0f3f6', farm: '#eaf4df', stars: '#e4e6f8', desert: '#fdf0dc', fort: '#fdeadd', village: '#eef6e2', jungle: '#e2f2e6', winter: '#e4eef8', spring: '#e9f6ea', city: '#e6e5f5', ancient: '#f6efdd' };
  const G = window.ApneNonogram = { P, R, ST, ART, CARDS, PIECE, SKY, T, N, lang, opt, DAILY, SIZES, MODES, PAR, B: ST.fresh(), kind: '', key: null, id: '', n: 5, puz: null, g: [], mode: 'classic', slips: 0, hints: 0, extra: false, fixed: new Set(), hi: [], re: [], trial: null, trialHi: [], tool: 1, cur: null, showCur: false, lit: null, pend: null, unsure: null, reveal: 1, phase: 'idle', sky: '#fff',
    get over() { return G.phase === 'won' || G.phase === 'lost'; }, get side() { return G.phase === 'tut' || G.phase === 'edit'; }, auto: () => opt.auto !== false && G.kind !== 'tut' };
  /* the only ways from one state to another. Winning and losing can happen once in a round. */
  const WAYS = { idle: ['play', 'won', 'lost', 'tut', 'edit'], play: ['pause', 'won', 'lost', 'idle'], pause: ['play', 'idle'], won: ['idle'], lost: ['idle'], tut: ['idle'], edit: ['idle'] }, go = s => { if (G.phase === s) return true; if (!WAYS[G.phase].includes(s)) return false; G.phase = s; return true; };
  const free = () => G.phase === 'play' && !ui.busy, setOpt = (k, v) => { opt[k] = v; Apne.setPref('nono', opt); };
  let ui, V, H, book0 = 0, stale = false, dirty = 0, warned = false; const $ = s => ui.board.querySelector(s);

  /* ---------- which puzzle ---------- */
  const unhex = (n, h) => [...h].flatMap(c => [8, 4, 2, 1].map(k => parseInt(c, 16) & k ? 1 : 0)).slice(0, n * n), hex = sol => { let h = ''; for (let i = 0; i < sol.length; i += 4) h += (sol[i] * 8 + (sol[i + 1] || 0) * 4 + (sol[i + 2] || 0) * 2 + (sol[i + 3] || 0)).toString(16); return h; };
  const own = c => { const m = /^(5|10|15|20)-([0-9a-f]{2,100})-(.{0,24})$/su.exec(c); if (!m || m[2].length !== Math.ceil(m[1] ** 2 / 4)) return null; const n = +m[1], sol = unhex(n, m[2]); if (!sol.includes(1)) return null; const cl = R.clues(sol, n), v = R.validate(cl, n); return v.ok ? { n, sol, cl, name: m[3] } : null; };
  const NOW = ST.today(), NM = NOW.slice(0, 7), ago = k => new Date(Date.UTC(+NOW.slice(0, 4), +NOW.slice(5, 7) - 1 - k, 1)).toISOString().slice(0, 7), isDay = x => ST.realDay(x) && x < NOW && x >= ago(11) + '-01', number = d => +d.replace(/-/g, '');
  /* clues of earlier daily puzzles that were fetched before, so that they also open without internet */
  const kept = Apne.pref('nonodays', {}), keepDay = (d, cl) => { kept[d] = cl; const l = Object.keys(kept).sort(); while (l.length > 62) delete kept[l.shift()]; Apne.setPref('nonodays', kept); };
  const genOf = (k, x, want) => want || (R.moved(k, x) && x < (G.B.old[k] || 1) ? 1 : 2);
  const get = (k, x, gen = 2, cl) => {
    const top = ST.count(k); if (k === 'daily') return { n: 10, cl: P.clues, sol: R.solve(P.clues, 10).map(v => v === 1 ? 1 : 0) };
    if (k === 'color') return Number.isInteger(x) && x > 0 && x <= top ? { n: 10, color: true, ...R.make3(x, gen) } : null;
    if (k === 'picture') { const a = R.art.find(a => a.id === x) || PIECE[x]; if (a && !a.cl) a.cl = R.clues(a.sol, a.n); return a || null; }
    if (k === 'day') { if (!ST.realDay(x)) return null; if (gen === 1) { const s = new Date(x + 'T12:00:00Z').getUTCDay() ? 10 : 15; return { n: s, ...R.make(s, number(x), 1) }; } cl ||= kept[x]; const v = cl && R.validate(cl, 10); return v?.ok ? { n: 10, cl, sol: v.sol } : null; }
    if (k === 'week') return ST.realDay(x) && ST.monday(x) === x ? { n: 15, ...R.make(15, number(x)) } : null;
    if (k === 'own') return own(x); return SIZES.includes(k) && Number.isInteger(x) && x > 0 && x <= top ? { n: +k, ...R.make(+k, x, gen) } : null;
  };
  const MONTHS = T('January February March April May June July August September October November December').split(' '), nice = x => `${+x.slice(8)} ${MONTHS[+x.slice(5, 7) - 1]}`;
  const cardOf = id => CARDS.find(c => c.id === PIECE[id]?.card), spot = id => (PIECE[id] ? cardOf(id).pics : R.art).findIndex(a => a.id === id) + 1;
  const title = (k = G.kind, x = G.key, n = G.n) => k === 'daily' ? T('Daily') : k === 'picture' ? PIECE[x] ? T('{0}, piece {1}', T(cardOf(x).name), spot(x)) : T('Picture {0}', spot(x)) : k === 'day' ? nice(x) : k === 'week' ? T('Puzzle of the week') : k === 'own' ? T("A friend's puzzle") : k === 'color' ? T('Colour level {0}', x) : T('{0}, level {1}', `${n}×${n}`, x);
  const diff = () => G.puz.diff ??= R.rating(G.kind, G.key) ?? R.analyse(G.puz.cl, G.n)?.level ?? 2, variant = () => DAILY ? 'daily' : G.kind === 'day' || G.kind === 'week' ? String(G.n) : G.kind;
  const filled = v => v === 2 ? 0 : v, right = i => filled(G.g[i]) === G.puz.sol[i], full = () => G.puz.sol.every((v, i) => right(i)), marks = () => { const all = G.puz.sol.filter(Boolean).length; return Math.min(99, Math.round(G.g.filter(filled).length / all * 100)); };

  /* ---------- saving ---------- */
  const pack = () => ({ v: G.gen, n: G.n, g: G.g.join(''), md: G.mode, s: G.phase === 'lost' ? 'l' : 'p', m: ui.pack(), sl: G.slips, h: G.hints, ex: G.extra ? 1 : 0, w: [...G.fixed], hi: G.hi.slice(-200), re: G.re.slice(-200), tr: G.trial === null ? null : { g: G.trial, hi: G.trialHi.slice(-200) }, c: G.tool || 5, p: marks(), t: Date.now(), ...(G.kind === 'day' && G.gen === 2 || DAILY ? { cl: G.puz.cl } : {}) });
  const used = () => ui.meta.started || G.g.some(Boolean) || G.phase === 'lost';
  /* puts the round on the screen into the book */
  const bank = () => { if (G.side || !ST.parse(G.id) || !G.puz || !G.g.length) return; if (G.phase === 'won') return; if (used()) G.B.runs[G.id] = pack(); };
  const meta = () => ({ label: DAILY ? T("Today's picture, {0}", Apne.time(ui.secs)) : title(), pct: marks(), over: G.over });
  const write = (key, data, m) => { if (Apne.save(key, data, m) !== false) return; ST.slim(G.B, 40000); for (const r of Object.values(G.B.runs)) { r.hi = r.hi.slice(-20); r.re = []; } if (Apne.save(key, data, m) === false && !warned) { warned = true; Apne.toast(T('This browser has no room left, so new progress may not be kept. Free some space or sign in.')); } };
  /* another tab of the game may have saved in the meantime: both copies are put together, nothing is lost */
  const join = () => { if (!stale) return; stale = false; const o = Apne.peek('nonogram')?.data?.s; if (!o) return; const keep = G.B.runs[G.id]; G.B = ST.merge(ST.tidy(o), G.B); if (keep) G.B.runs[G.id] = keep; else if (!DAILY && G.phase === 'won') delete G.B.runs[G.id]; };
  const flush = () => {
    clearTimeout(dirty); dirty = 0; if (!ui || G.phase === 'idle') return;
    if (DAILY) { if (!G.side) write(KEY, { sv: ST.VERSION, day: G.key, run: pack(), won: G.phase === 'won' ? 1 : 0 }, { ...meta(), day: G.key }); return; }
    bank(); join(); if (!G.side) { G.B.cur = G.id; book0 = meta(); } ST.slim(G.B); write('nonogram', G.B, book0 || { label: '', pct: 0, over: true });
  };
  const store = () => { if (!dirty) dirty = setTimeout(flush, 350); };
  addEventListener('storage', e => { if (e.key === 'apne.save.nonogram') stale = true; });

  /* ---------- opening a puzzle ---------- */
  const clean = () => { G.trial = null; G.trialHi = []; G.lit = G.pend = G.unsure = G.cur = null; G.showCur = false; G.reveal = 1; st = two = null; V.home(); coach(); };
  const place = (k, x, p, gen) => { G.kind = k; G.key = x; G.gen = gen; G.id = ST.idOf(DAILY ? 'day' : k, x); G.puz = p; G.n = p.n; G.sky = SKY[p.card] || '#fff'; };
  const begin = (k, x, { again = false, gen = 0, cl } = {}) => {
    k = String(k); const id = ST.idOf(DAILY ? 'day' : k, x), run = !again && G.B.runs[id], g2 = genOf(k, x, gen || run?.v), p = get(k, x, g2, cl || run?.cl); if (!p) return false;
    if (!again) { bank(); if (!G.side && G.phase !== 'idle') flush(); } const same = again && G.id === id && !G.side && ui.meta.started && !ui.meta.ended; go('idle'); place(k, x, p, g2); clean();
    if (run && run.g.length === p.n ** 2) restore(run); else {
      G.g = Array(p.n ** 2).fill(0); G.slips = G.hints = 0; G.extra = false; G.fixed.clear(); G.hi = []; G.re = []; G.mode = DAILY ? 'classic' : G.B.play; ui.stars = 0; if (!same) ui.meta = { variant: '', started: false, ended: false }; ui.fresh(variant()); setTool(1); go('play'); ui.clock = true;
    }
    G.hub?.at(k, x); dress(); store(); say(`${title()}. ${T(R.NAMES[diff()])}. ${p.n}×${p.n}.`); return true;
  };
  const restore = r => {
    G.g = [...r.g].map(Number); G.slips = r.sl; G.hints = r.h; G.extra = !!r.ex; G.fixed = new Set(r.w); G.hi = r.hi; G.re = r.re; G.mode = DAILY ? 'classic' : r.md; G.trial = r.tr ? r.tr.g : null; G.trialHi = r.tr ? r.tr.hi : []; ui.stars = 0; ui.unpack({ ...r.m, variant: variant() });
    go(r.s === 'l' ? 'lost' : 'play'); ui.clock = !G.over; const t = r.c === 5 ? 0 : r.c; setTool(t < 2 || t === 2 || G.puz.sol.includes(t) ? t : 1);
    if (G.phase === 'lost') coach(T('This round was lost. The picture stays hidden until you solve it.'), [[T('Try again'), again, ''], [T('Another puzzle'), () => G.hub?.chooser()]]); else if (G.trial !== null) coach(T(GUESS), guessing()); else if (G.mode === 'three' && !lives()) setTimeout(rescue);
  };
  const again = () => begin(G.kind, G.key, { again: true, gen: G.gen });
  /* earlier daily puzzles come from the server, because only the server knows them */
  const openDay = async x => {
    if (G.B.runs['d-' + x] ? begin('day', x) : kept[x] && begin('day', x)) return true; Apne.toast(T('Opening the puzzle of {0}…', nice(x)));
    try { const r = await fetch('/api/nonogram', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Apne': '1' }, body: JSON.stringify({ do: 'day', day: x }) }), j = await r.json(); if (!r.ok || !j.clues) throw 0; keepDay(x, j.clues); if (begin('day', x, { cl: j.clues })) return true; throw 0; }
    catch { Apne.toast(T(navigator.onLine === false ? 'You are offline. This day opens again when you have internet.' : 'This day could not be opened just now. Please try again.')); return false; }
  };
  const open = (k, x) => k === 'day' ? openDay(x) : begin(k, x);
  const lim = () => Math.round((G.kind === 'color' ? 420 : PAR[G.n]) * 1.5 / 30) * 30, par = () => G.kind === 'color' ? 420 : PAR[G.n];

  /* ---------- the frame around the board ---------- */
  const dress = () => { V.settle(); tools(); info(); V.layout(); G.hub?.map(); }, label = (k, t) => { const s = ui.root.querySelector(`[data-t="${k}"]`)?.nextElementSibling; if (s) s.textContent = t; };
  const lives = () => Math.max(0, 3 + G.extra - G.slips), hearts = () => '♥'.repeat(Math.min(3, lives())) + '♡'.repeat(3 - Math.min(3, lives())), three = () => G.mode === 'three' && !G.side && !DAILY;
  const info = () => {
    const k = G.kind, x = G.key; ui.set('level', k === 'edit' ? T('Maker') : k === 'tut' ? x + 1 : DAILY ? T('Daily') : k === 'own' ? T('Friend') : k === 'picture' ? spot(x) + (PIECE[x] ? '/9' : '') : k === 'day' ? `${+x.slice(8)} ${MONTHS[+x.slice(5, 7) - 1].slice(0, 3)}` : k === 'week' ? T('Week') : x); label('level', T(k === 'picture' ? PIECE[x] ? 'Postcard' : 'Picture' : k === 'day' ? 'Calendar' : k === 'tut' ? 'Lesson' : k === 'edit' || k === 'own' || k === 'week' || DAILY ? 'Puzzle' : 'Level'));
    const h = three(), e = ui.root.querySelector('[data-t=size]'); ui.set('size', h ? hearts() : `${G.n}×${G.n}`); e.classList.toggle('hearts', h); h ? (e.setAttribute('role', 'img'), e.setAttribute('aria-label', N(lives(), '{0} heart left', '{0} hearts left'))) : (e.removeAttribute('role'), e.removeAttribute('aria-label')); label('size', h ? T('Hearts') : G.side ? T('Size') : T(R.NAMES[diff()])); label('time', T(G.mode === 'race' && !G.side && !DAILY ? 'Left' : 'Time')); ui.set('time', clock(ui.secs));
    ui.tool('undo').disabled = !G.hi.length || G.over; ui.tool('redo').disabled = !G.re.length || G.over; for (const t of ['check', 'hint', 'guess']) ui.tool(t).disabled = G.over || G.side; if (h) ui.tool('check').disabled = true; ui.tool('guess').setAttribute('aria-pressed', G.trial !== null);
  };
  const coach = (text, buttons = []) => {
    const b = $('.coach'); if (!b || !text && b.hidden) return; b.hidden = !text; ui.board.classList.toggle('hinting', !!text && !!G.pend); b.innerHTML = text ? `<div class="say">${text}</div><div class="acts"></div>` : '';
    for (const [t, fn, c = 'alt'] of buttons) { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn small ' + c; x.textContent = t; x.onclick = fn; b.lastChild.append(x); } if (G.puz && G.g.length) V.layout();
  };
  /* spoken by a screen reader, not shown */
  const say = t => { const b = $('.sr'); if (b) { b.textContent = ''; b.textContent = t; } };
  const tools = () => {
    const c = V.shade(), edit = G.kind === 'edit', l = edit || !G.puz.color ? [1] : [...new Set(G.puz.sol.filter(Boolean))].sort(), chip = v => `<i style="background:${c[v]}">${v === 1 ? '' : `<u class="${v === 3 ? 'd' : 'b'}" style="background:${V.onto(c[v])}"></u>`}</i>`, names = { 1: 'First colour', 3: 'Second colour, dot', 4: 'Third colour, bar' }, b = (m, html, name) => `<button type="button" data-m="${m}"${name ? ` aria-label="${T(name)}"` : ''}>${html}</button>`;
    $('.mode').classList.toggle('many', l.length > 1); $('.mode').innerHTML = l.map(v => G.puz.color ? b(v, chip(v), names[v]) : b(1, Apne.ico('fill') + `<span>${T(edit ? 'Draw' : 'Fill')}</span>`)).join('') + (edit ? '' : b(2, Apne.ico('cross') + `<span>${T('Cross')}</span>`)) + b(0, Apne.ico('erase') + `<span>${T('Erase')}</span>`) + `<span class="zoom"><button type="button" data-z="-1" aria-label="${T('Zoom out')}">${Apne.ico('out')}</button><button type="button" data-z="0" aria-label="${T('Fit the board')}">${Apne.ico('fit')}</button><button type="button" data-z="1" aria-label="${T('Zoom in')}">${Apne.ico('add')}</button></span><button type="button" class="zoom1" data-z="2" aria-label="${T('Zoom')}">${Apne.ico('zoom')}</button>`; setTool(l.includes(G.tool) || G.tool === 0 || G.tool === 2 && !edit ? G.tool : 1);
  };
  const setTool = m => { G.tool = m; ui.board.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === m)); };

  /* ---------- a move ---------- */
  const step = list => { if (list.length) { G.hi.push(ST.step(list)); if (G.hi.length > 200) G.hi.shift(); G.re = []; } };
  const set = (i, v) => { G.g[i] = v; V.settle(i); };
  /* one square. With 3 hearts a wrong square, cross or colour is put right at once, costs one heart and cannot be changed again. */
  const put = (i, v, list) => {
    const old = G.g[i]; if (old === v || G.fixed.has(i)) return true; const sol = G.puz.sol?.[i];
    if (three() && v && filled(v) !== sol) { G.fixed.add(i); G.slips++; set(i, sol || 2); V.shake(i); Apne.play('bad'); info(); if (lives()) Apne.toast(`${T(v === 2 ? 'That cross is wrong.' : sol ? 'That is the wrong colour.' : 'That square is wrong.')} ${N(lives(), '{0} heart left.', '{0} hearts left.')}`); return false; }
    list.push([i, old, v]); set(i, v); if (v) V.pop(i); Apne.play('move'); return true;
  };
  function after() {
    if (G.kind === 'edit') { G.unsure = null; G.maker.changed(); info(); return; } if (G.kind !== 'tut') ui.touch(); if (G.pend && G.pend.cells.length && G.pend.cells.every((i, j) => G.pend.val.length ? G.g[i] === G.pend.val[j] : !G.g[i] || right(i))) drop(); info(); V.paint();
    if (G.kind === 'tut') return G.lessons.next(); if (G.phase === 'play') { if (three() && !lives()) { flush(); return G.extra ? lose(T('No hearts left'), T('The round is over, but the puzzle is still yours to try.')) : rescue(); } if (full()) return finish(); } store();
  }
  const GUESS = 'You are trying something out. New marks have a dashed frame.', guessing = () => [[T('Keep them'), () => endGuess(true), ''], [T('Take them back'), () => endGuess(false)]], drop = () => { G.pend = null; G.lit = null; coach(G.trial !== null ? T(GUESS) : '', G.trial !== null ? guessing() : []); };
  const endGuess = yes => { if (G.trial === null || !free()) return; if (yes) G.hi = [...G.trialHi, ...G.hi].slice(-200); else { const t = G.trial; G.g = G.g.map((v, i) => G.fixed.has(i) ? v : +t[i]); G.hi = G.trialHi; } G.re = []; G.trial = null; G.trialHi = []; drop(); V.settle(); Apne.play(yes ? 'good' : 'draw'); after(); };
  const walk = (from, to, side) => { const s = from.pop(); if (!s) return; const l = ST.read(s); for (const x of side ? [...l].reverse() : l) if (!G.fixed.has(x[0])) set(x[0], side ? x[1] : x[2]); to.push(s); Apne.play('draw'); after(); };
  /* the third mistake: once in a round there is another heart */
  function rescue() { if (G.phase !== 'play') return; st = null; V.paint(); ui.ask(`<div class="bigheart" aria-hidden="true">♥</div><h2>${T('Out of hearts')}</h2><p>${T('That was the third mistake. You can take one extra heart and carry on from here.')}</p>`, [[T('Take the extra heart'), () => { G.extra = true; Apne.play('good'); after(); }], [T('Start again'), () => { lose(); again(); }, 'alt']], false); }
  function lose(t, text) {
    if (!go('lost')) return; st = null; ui.end({ won: false, hints: G.hints }); ST.lost(G.B, { hints: G.hints, slips: G.slips, secs: ui.secs }); const p = marks(); clean(); flush(); info(); V.paint(); G.hub?.map(); if (!t) return; Apne.play('lose'); say(`${t}. ${text}`);
    coach(T('This round was lost. The picture stays hidden until you solve it.'), [[T('Try again'), again, ''], [T('Another puzzle'), () => G.hub.chooser()]]);
    ui.result(t, text, [[`${p}%`, T('Filled')], [Apne.time(ui.secs), T('Time')], [G.hints, T('Hints')]], [[T('Try again'), again], [T('Another puzzle'), () => G.hub.chooser(), 'alt']]);
  }
  const starsHTML = k => [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${i < k ? 'on' : ''}"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8Z"/></svg>`).join('');
  function finish() {
    if (!go('won')) return; const B = G.B, k = G.kind, x = G.key, hints = G.hints, bad = G.hints + G.slips, d = diff(), calm = G.mode === 'calm' && !DAILY, [b0, l] = PTS[DAILY ? 'daily' : k === 'day' || k === 'week' ? G.n : k] || [100, 0], b = b0 * (1 + d * .1), score = Math.max(10, b + (calm ? 0 : Math.max(0, l - ui.secs)) - bad * b * .1) | 0, quick = !calm && ui.secs <= par(), got = 1 + (bad === 0) + quick, id = G.id, was = k === 'day' ? G.hub.cup(x.slice(0, 7)) : 0, best = B.done[id]?.[1] || 0;
    G.trial = null; G.g = [...G.puz.sol]; V.settle(); ui.stars = DAILY || k === 'own' ? 0 : got;
    /* the records: once for each round, and rewards only for the first time a puzzle is solved */
    const known = k === 'own' ? true : DAILY || k === 'week' || k === 'day' ? !!B.done[id] || k === 'day' && !!B.days[x] : k === 'picture' ? !!(B.album[x] || B.pieces[x]) : ST.solved(B, k, x), pc = k === 'picture' && cardOf(x), fresh = pc && !B.pieces[x]; let gold = false;
    if (ST.KINDS.includes(k)) ST.pass(B, k, x, got); if (pc) { B.pieces[x] = Math.max(got, B.pieces[x] || 0); gold = G.hub.framed(pc, x); } else if (k === 'picture') B.album[x] = Math.max(got, B.album[x] || 0); if (k === 'day') B.days[x] = Math.max(got, B.days[x] || 0);
    const p = G.puz, had = p.name && T(p.name), sum = ST.won(B, id, { stars: got, secs: ui.secs, hints, slips: G.slips, diff: d, mode: DAILY ? 'classic' : G.mode, kind: DAILY ? 'daily' : k, color: !!p.color, piece: !!fresh, again: known });
    clean(); const r = ui.end({ won: true, score, hints, proof: k === 'own' ? undefined : { p: id, g: p.sol.join(''), v: G.gen, m: DAILY ? 'classic' : G.mode, h: bad, ...(k === 'week' ? { t: p.t } : {}) } }), dd = DAILY && Apne.dailyDone(P.today, ui.secs, p.sol.join(''), 'nonogram', bad), cups = ST.award(B);
    flush(); if (DAILY) { join(); write('nonogram', ST.slim(B), Apne.peek('nonogram')?.data ? (({ s, ...m }) => m)(Apne.peek('nonogram').data) : { label: '', pct: 0, over: true }); } info(); G.hub?.map(); Apne.play('reveal'); say(T('Solved!') + ' ' + (had ? T('You drew: {0}.', had) : ''));
    if (V.still()) V.paint(); else { G.reveal = 0; const t0 = performance.now(), run = t => { G.reveal = Math.min(1, (t - t0) / 1100); V.draw(); if (G.reveal < 1 && G.phase === 'won') requestAnimationFrame(run); }; requestAnimationFrame(run); }
    const nx = !DAILY && G.hub.nextUp(), end = G.hub?.endText({ pc, had, gold, fresh, was, rec: r.record, best, known }), streak = DAILY && Apne.streak(P.today).now, text = DAILY ? `${T('{0} daily points.', dd.pts)} ${N(streak, 'Your streak is {0} day.', 'Your streak is {0} days.')}` : end.text;
    const news = [...cups.map(n => [T('Achievement'), T(n)]), ...(sum.goals.length > 1 ? [[T('Goals reached'), sum.goals.length]] : sum.goals.map(g => [T('Goal reached'), T(ST.goalName(g))]))], top = (pc ? `<div class="cardnew">${G.hub.face(pc, fresh && x)}</div>` : '') + (ui.stars ? `<p class="starline"><span class="strs" role="img" aria-label="${T('{0} of 3 stars', got)}">${starsHTML(got)}</span></p>` : '') + (k === 'own' || !p.pix && !p.name ? '' : '');
    const tip = ui.stars && got < 3 ? ` <small class="why">${[bad ? T('One star is for no hints and no mistakes.') : '', quick ? '' : calm ? T('The time star needs a clock.') : T('One star is for {0} or faster.', Apne.time(par()))].filter(Boolean).join(' ')}</small>` : '', extra = news.map(([a, n]) => `<span class="gain">${Apne.ico('star')}<span>${a}: <b>${n}</b></span></span>`).join('');
    ui.result(T('Solved!'), text + tip + extra, [[score.toLocaleString('en-IN'), T('Score')], [calm ? T('Relaxed') : Apne.time(ui.secs), T(calm ? 'Mode' : 'Time')], [T(R.NAMES[d]), T('Difficulty')]], DAILY ? [...dd.next.map(([t, f], i) => [T('Play today\'s {0}', T((P.kinds.find(q => q[0] !== 'nonogram' && !Apne.daily(q[0])[P.today]) || P.kinds[0])[1])), f]), [T('More Nonograms'), () => location.href = '/games/nonogram', 'alt']] : end.next(nx), top);
  }

  /* ---------- the buttons ---------- */
  const showHint = () => {
    const h = G.pend; G.lit = h.k; G.cur = null; const bad = h.tech === 'clash' || h.tech === 'mark'; if (bad && h.level > 1) G.unsure = new Set(h.cells);
    coach(H.note(h), [...(h.level === 1 ? [[T('Explain'), () => more(2), '']] : h.level === 2 && !bad ? [[T('Show the squares'), () => more(3), '']] : [[T(bad ? 'Clear them' : 'Apply hint'), () => act.apply(), '']]), [T('Let me solve'), () => { G.unsure = null; drop(); V.paint(); }]]); say(H.spoken(h)); V.paint();
  }, more = l => { if (!G.pend || !free()) return; G.pend.level = l; Apne.play('draw'); showHint(); };
  const act = {
    undo() { if (G.kind === 'edit' || G.kind === 'tut' || free()) walk(G.hi, G.re, true); }, redo() { if (G.kind === 'edit' || G.kind === 'tut' || free()) walk(G.re, G.hi, false); },
    check() { if (!free() || three()) return; const bad = G.g.flatMap((v, i) => v && (filled(v) !== G.puz.sol[i]) ? [i] : []); if (!bad.length) { say(T('No mistakes so far.')); return Apne.toast(T('No mistakes so far.')); } const l = []; bad.forEach(i => { l.push([i, G.g[i], 0]); set(i, 0); V.shake(i); }); step(l); G.slips += bad.length; Apne.play('bad'); const t = N(bad.length, '{0} wrong mark was cleared.', '{0} wrong marks were cleared.'); Apne.toast(t); say(t); after(); },
    /* the same button takes the next step: the line, the reason, the squares, and filling them */
    hint() { if (!free()) return; const h = G.pend; if (h) return h.level > 2 || h.level === 2 && !h.val.length ? act.apply() : more(h.level + 1); const f = H.find(); if (!f) return Apne.toast(T('Nothing is left to find.')); G.hints++; G.pend = f; ui.touch(); Apne.play('good'); showHint(); store(); info(); },
    apply() { const h = G.pend; if (!h || !free()) return; const l = []; h.cells.forEach((i, j) => { const v = h.val.length ? h.val[j] : 0; if (G.g[i] !== v && !G.fixed.has(i)) { l.push([i, G.g[i], v]); set(i, v); if (v) V.pop(i); } }); if (!h.val.length) G.slips += 0; step(l); G.unsure = null; drop(); Apne.play('good'); after(); },
    guess() { if (!free()) return; if (G.trial !== null) return coach(T(GUESS), guessing()); G.pend = G.lit = null; G.trial = G.g.join(''); G.trialHi = G.hi; G.hi = []; G.re = []; coach(T(GUESS), guessing()); store(); info(); V.paint(); },
    restart() {
      if (ui.busy) return; if (G.kind === 'tut') return G.lessons.start(G.key); if (G.kind === 'edit') return G.maker.reset(); if (DAILY && G.over) return Apne.toast(T("You have solved today's puzzle. A new one arrives at midnight."));
      ui.ask(`<h2>${T(DAILY ? 'Restart this puzzle?' : 'Restart this level?')}</h2><p>${T(DAILY ? 'All squares are cleared. The clock keeps running, so the daily result stays fair.' : 'All squares are cleared and the clock starts again.')}</p>`, [[T('Restart'), () => { if (DAILY) { G.g.fill(0); G.hi = []; G.re = []; clean(); dress(); store(); } else again(); }], [T('Keep playing')]]);
    },
    create() { if (DAILY) location.href = '/games/nonogram'; else G.hub.chooser(); }, fill: () => dab1(G.tool === 0 || G.tool === 2 ? 1 : G.tool), cross: () => dab1(2), erase: () => dab1(0), zoomin: () => V.zoom(V.Z * 1.35), zoomout: () => V.zoom(V.Z / 1.35), fit: () => V.fitAll(), read: () => { const c = G.cur || [0, 0]; say(`${H.place(c[0])}: ${V.clue(c[0]).map(V.len).join(', ') || 0}. ${H.place(G.n + c[1])}: ${V.clue(G.n + c[1]).map(V.len).join(', ') || 0}.`); }
  };
  /* one square from the keyboard */
  const dab1 = v => { if (!G.cur || !(free() || G.side && !ui.busy)) return; const i = G.cur[0] * G.n + G.cur[1], l = []; put(i, v && G.g[i] === v ? 0 : v, l); step(l); after(); speak(); };
  const speak = () => { const [r, c] = G.cur, v = G.g[r * G.n + c]; say(`${H.place(r)}, ${H.place(G.n + c)}: ${T(v === 0 ? 'open' : v === 2 ? 'crossed' : v === 3 ? 'second colour' : v === 4 ? 'third colour' : G.puz.color ? 'first colour' : 'filled')}`); };

  /* ---------- keys ---------- */
  const KEYS = { fill: [' ', 'Fill'], cross: ['x', 'Cross'], erase: ['e', 'Erase'], undo: ['u', 'Undo'], redo: ['y', 'Redo'], hint: ['h', 'Hint'], check: ['c', 'Check'], guess: ['g', 'Guess'], restart: ['r', 'Restart'], create: ['n', 'New puzzle'], zoomin: ['+', 'Zoom in'], zoomout: ['-', 'Zoom out'], fit: ['0', 'Fit the board'], read: ['i', 'Read the clues'] }, keyOf = a => opt.keys?.[a] || KEYS[a][0], keyName = k => k === ' ' ? T('Space') : k.length === 1 ? k.toUpperCase() : k;
  const keyHelp = () => { const e = document.getElementById('keys'); if (e) e.innerHTML = [[T('Arrows'), T('Move')], ...Object.keys(KEYS).map(a => [keyName(keyOf(a)), T(KEYS[a][1])]), ['P', T('Pause')], ['M', T('Sound')], ['F', T('Full screen')]].map(([k, l]) => `<span><kbd>${Apne.esc(k)}</kbd>${l}</span>`).join(' '); };
  const keysDialog = () => {
    let wait = null; const d = ui.ask(`<h2>${T('Keyboard shortcuts')}</h2><p class="keymsg" role="status">${T('Choose an action, then press the new key.')}</p><div class="opts"></div>`, [[T('Done')], [T('Use the standard keys'), () => { setOpt('keys', undefined); keyHelp(); keysDialog(); }, 'alt']]), box = d.querySelector('.opts'), draw = () => { box.innerHTML = Object.keys(KEYS).map(a => `<button type="button" class="switch" data-key="${a}" aria-pressed="${wait === a}">${T(KEYS[a][1])}<b>${wait === a ? '…' : Apne.esc(keyName(keyOf(a)))}</b></button>`).join(''); }; draw(); d.classList.add('big');
    box.onclick = e => { const b = e.target.closest('[data-key]'); if (!b) return; wait = b.dataset.key; draw(); box.querySelector(`[data-key="${wait}"]`).focus(); };
    d.onkeydown = e => { if (!wait || ['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') { wait = null; return draw(); } const k = e.key.toLowerCase(), msg = d.querySelector('.keymsg'), other = Object.keys(KEYS).find(a => a !== wait && keyOf(a) === k); if (k.startsWith('arrow') || ['p', 'm', 'f', 'enter'].includes(k) || other) { msg.textContent = T(other ? 'That key is already used for: {0}.' : 'That key cannot be changed.', other ? T(KEYS[other][1]) : ''); return; } setOpt('keys', { ...opt.keys, [wait]: k }); const was = wait; wait = null; draw(); box.querySelector(`[data-key="${was}"]`).focus(); msg.textContent = T('Saved.'); keyHelp(); };
    d.addEventListener('close', () => { d.onkeydown = null; }, { once: true });
  };

  /* ---------- settings window ---------- */
  const settings = () => {
    const rows = [['Sound', () => Apne.sound, () => { Apne.sound = !Apne.sound; ui.sound(); Apne.play('good'); }], ...(Apne.canBuzz ? [['Vibration', () => Apne.buzz, () => { Apne.buzz = !Apne.buzz; Apne.play('good'); }]] : []), ['Automatic crosses', () => opt.auto !== false, () => { setOpt('auto', opt.auto === false); V.paint(); }], ['Large numbers', () => !!opt.big, () => { setOpt('big', !opt.big); V.layout(); }], ['High contrast', () => !!opt.hc, () => { setOpt('hc', !opt.hc); ui.dress(); }], ['Colour-blind colours', () => !!ui.look.cb, () => { ui.look.cb = Apne.cb = !ui.look.cb; Apne.setPref('look', ui.look); ui.dress(); }], ['Less movement', () => !!opt.still, () => setOpt('still', !opt.still)], ['Hold for a cross', () => !!opt.hold, () => setOpt('hold', !opt.hold)], ['Left-hand buttons', () => !!ui.look.left, () => { ui.look.left = !ui.look.left; Apne.setPref('look', ui.look); ui.dress(); }]];
    const d = ui.ask(`<h2>${T('Settings')}</h2><h3 id="nlh">${lang === 'hi' ? 'भाषा · Language' : 'Language · भाषा'}</h3><div class="pick two" role="group" aria-labelledby="nlh"><button type="button" data-lang="en" lang="en" aria-pressed="${lang === 'en'}">English</button><button type="button" data-lang="hi" lang="hi" aria-pressed="${lang === 'hi'}">हिन्दी</button></div><h3 id="nth">${T('Board colour')}</h3><div class="looks" role="radiogroup" aria-labelledby="nth">${Object.entries(VW.THEMES).map(([k, t]) => `<button type="button" role="radio" data-th="${k}"><svg viewBox="0 0 34 34" aria-hidden="true"><path fill="${t.bg}" d="M0 0h34v34H0z"/><path fill="${t.gap}" d="M5 5h24v24H5z"/>${[1, 1, 0, 0, 1, 1, 1, 0, 1].map((v, i) => `<path fill="${v ? t.c[0] : t.cell}" d="M${5.500 + i % 3 * 8} ${5.500 + Math.floor(i / 3) * 8}h7v7h-7z"/>`).join('')}</svg>${T(t.name)}</button>`).join('')}</div><h3 id="nsh">${T('Shape of the squares')}</h3><div class="pick" role="group" aria-labelledby="nsh">${Object.entries(VW.TILES).map(([k, n]) => `<button type="button" data-tile="${k}">${T(n)}</button>`).join('')}</div><h3>${T('Playing')}</h3><div class="opts"></div>`, [[T('Done')]]), box = d.querySelector('.opts'); d.classList.add('big');
    for (const [name, get, flip] of rows) { const b = document.createElement('button'), show = () => { b.setAttribute('aria-pressed', get()); b.innerHTML = `${T(name)}<b>${T(get() ? 'On' : 'Off')}</b>`; }; b.type = 'button'; b.className = 'switch'; b.onclick = () => { flip(); show(); }; show(); box.append(b); }
    for (const [name, fn] of [['Keyboard shortcuts', keysDialog], ...(DAILY ? [] : [['Lessons', () => G.lessons.menu()]])]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'switch'; b.innerHTML = `${T(name)}${Apne.ico('next')}`; b.onclick = () => { ui.close(); fn(); }; box.append(b); }
    const th = [...d.querySelectorAll('[data-th]')], mark = () => { th.forEach(b => { const on = b.dataset.th === opt.theme; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); d.querySelectorAll('[data-tile]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tile === (opt.tile || 'round'))); }; mark();
    th.forEach((b, i) => { b.onclick = () => { setOpt('theme', b.dataset.th); ui.dress(); mark(); }; b.onkeydown = e => { const m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (m) { e.preventDefault(); const n = th[(i + m + th.length) % th.length]; n.click(); n.focus(); } }; });
    d.querySelectorAll('[data-tile]').forEach(b => b.onclick = () => { setOpt('tile', b.dataset.tile); V.paint(); mark(); }); d.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { if (b.dataset.lang === lang) return; setOpt('lang', b.dataset.lang); flush(); location.reload(); });
  };

  /* ---------- screen ---------- */
  const clock = s => G.side ? '0:00' : DAILY || G.mode === 'classic' || G.mode === 'three' ? Apne.time(s) : G.mode === 'calm' ? T('Off') : Apne.time(Math.max(0, lim() - s)), I = (id, icon, name) => ({ id, icon, label: T(name), run: () => act[id]() });
  ui = G.ui = Apne.shell({
    id: 'nonogram', only: DAILY ? 'daily' : undefined, cls: 'nono', color: ['#8f22b3', '#5a1073'], tr: T, keeps: true, skin: () => { const t = VW.THEMES[opt.theme]; return [t.a, t.b]; }, look: settings, info: [['time', T('Time')], ['level', T('Level')], ['size', T('Size')]], store: flush, resultDelay: () => V.still() ? 500 : G.phase === 'won' ? 1500 : 600,
    time: s => clock(s), tick(s) { if (G.mode === 'race' && !DAILY && G.phase === 'play' && s >= lim()) lose(T('Time is up'), T('So close. The same puzzle is waiting for another try.')); }, onLook() { if (V && G.puz) { V.sheet(); tools(); V.layout(); } }, onPause(on) { go(on ? 'pause' : 'play'); },
    tools: [I('undo', 'undo', 'Undo'), I('redo', 'redo', 'Redo'), I('hint', 'hint', 'Hint'), I('check', 'check', 'Check'), I('guess', 'guess', 'Guess')], restart: () => act.restart(), create: DAILY ? null : () => act.create(), keys: [],
    onKey(e, k) {
      const d = { arrowleft: [0, -1], arrowright: [0, 1], arrowup: [-1, 0], arrowdown: [1, 0] }[k], n = G.n; if (d) { if (e.target.closest?.('.shell button')) e.target.blur(); if (G.over) return false; G.cur = G.cur ? [(G.cur[0] + d[0] + n) % n, (G.cur[1] + d[1] + n) % n] : [0, 0]; G.showCur = true; V.show(); speak(); return true; }
      if (G.puz.color && /^[1234]$/.test(k)) { const v = [1, 3, 4, 2][k - 1]; if (v === 2 || G.puz.sol.includes(v)) setTool(v); return true; } const a = Object.keys(KEYS).find(a => keyOf(a) === k || a === 'zoomin' && k === '=' && !opt.keys?.zoomin); if (!a) return ['r', 'n'].includes(k); if (['fill', 'cross', 'erase'].includes(a) && (e.target.closest('button,a') || !G.cur)) { if (a === 'fill') return false; setTool({ cross: 2, erase: 0 }[a]); return true; } if (e.repeat && !['undo', 'redo'].includes(a)) return true; act[a](); return true;
    },
    puzzle: () => G.kind === 'own' ? '' : (G.kind === 'day' ? G.gen === 1 ? 'd-' : 'a-' : G.kind === 'week' ? 'w-' : G.kind === 'color' ? 'c-' : G.kind === 'picture' ? 'p-' : G.n + '-') + G.key + (ST.KINDS.includes(G.kind) && G.gen === 2 && R.moved(G.kind, G.key) ? '-2' : ''),
    deal(c, v) { const m = /^(5|10|15|20|25|c)-(\d{1,5})(-2)?$/.exec(c), a = /^([pdaw])-([a-z0-9-]+)$/.exec(c); if (m) { const k = m[1] === 'c' ? 'color' : m[1], l = +m[2]; return k === v && begin(k, l, { again: true, gen: m[3] ? 2 : R.moved(k, l) ? 1 : 2 }); } if (!a) return false; if (a[1] === 'p') return v === 'picture' && begin('picture', a[2], { again: true }); if (a[1] === 'w') return v === '15' && begin('week', a[2], { again: true }); if (a[1] === 'd') { const p = isDay(a[2]) && get('day', a[2], 1); return !!p && String(p.n) === v && begin('day', a[2], { again: true, gen: 1 }); } if (!isDay(a[2])) return false; openDay(a[2]); return true; },
    dare: lang === 'en' ? null : (L, p) => !L ? T('I am playing Nonogram on Apne Games. It is free and opens in the browser. Can you beat me?') : DAILY ? T("I solved today's Nonogram in {0}. You get the same puzzle. Can you beat my time?", Apne.time(L.t)) : T('I scored {0} in Nonogram on Apne Games. You get the same puzzle. Can you beat me?', L.s.toLocaleString('en-IN'))
  });
  ui.board.innerHTML = `<div class="area"><canvas role="application" tabindex="0" aria-roledescription="${T('Nonogram board')}" aria-label="${T('Nonogram grid. Move with the arrow keys. The clues of a line are read with the key I.')}"></canvas></div><div class="coach" role="group" aria-label="${T('Note')}" hidden></div><div class="mode" role="group" aria-label="${T('What a tap does')}"></div><p class="sr" role="status"></p>`;
  V = G.V = VW.make(G); const area = $('.area'), cv = area.querySelector('canvas'); V.mount(area, cv); H = window.ApneNonogramHints(G); let st = null, two = null, drag = null, last = 0; V.sheet(); keyHelp();
  Object.assign(G, { get, own, hex, unhex, begin, open, openDay, again, coach, say, dress, info, tools, setTool, setOpt, store, flush, go, clean, place, nice, MONTHS, NOW, NM, ago, isDay, title, diff, cardOf, spot, starsHTML, set, marks, settings, free, step, write });
  ui.board.addEventListener('click', e => { const m = e.target.closest('[data-m]'), z = e.target.closest('[data-z]'); if (m) setTool(+m.dataset.m); if (z) { const d = +z.dataset.z; if (d === 0) V.fitAll(); else if (d === 2) V.Z > 2.4 || V.zoom(V.Z * 1.6) === undefined && V.Z === last ? V.fitAll() : 0; else V.zoom(d > 0 ? V.Z * 1.4 : V.Z / 1.4); last = V.Z; } });

  /* ---------- fingers and mouse ----------
     The first square decides what a stroke does, and the stroke stays in one row or column. Two fingers zoom and move the board.
     A touch waits a blink before it counts, so that the first finger of a zoom leaves no mark and costs no heart. */
  const on = new Map(), crossed = i => !G.g[i] && G.auto() && G.kind !== 'edit' && (V.ok[Math.floor(i / G.n)] || V.ok[G.n + i % G.n]);
  const dab = p => { const i = p[0] * G.n + p[1]; if (!st || G.g[i] === st.set || st.seen.has(i) || G.fixed.has(i) || (st.any ? false : G.g[i] !== st.from) || st.seen.size && st.skip.has(i)) return; st.seen.add(i); if (!put(i, st.set, st.list)) lift(); };
  const live = () => { if (!st || st.live) return; clearTimeout(st.wait); st.live = true; dab(st.a); };
  const lift = () => { if (!st) return; const s = st; clearTimeout(s.wait); st = null; V.ring = null; step(s.list); if (s.seen.size) after(); else V.paint(); };
  const aim = v => { const old = G.g[st.a[0] * G.n + st.a[1]]; st.set = old === v ? 0 : v; st.from = old; st.any = v === 0; };
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    if (ui.busy || !(G.phase === 'play' || G.side)) return; on.set(e.pointerId, [e.clientX, e.clientY]);
    if (on.size === 2) { if (st) { clearTimeout(st.wait); for (const [i, old] of st.list) set(i, old); st = null; V.ring = null; } drag = null; const [a, b] = [...on.values()]; two = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: V.Z, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; V.paint(); return; }
    if (st || on.size > 2) return; const p = V.at(e.clientX, e.clientY); if (!p || e.button === 1) { if (V.Z > 1) drag = [e.clientX, e.clientY]; return; } e.preventDefault(); cv.classList.add('ptr'); cv.focus({ preventScroll: true }); G.unsure = null; const slow = e.pointerType === 'touch', v = e.button === 2 ? G.kind === 'edit' ? 0 : 2 : G.tool;
    st = { id: e.pointerId, a: p, axis: null, last: p, seen: new Set(), list: [], live: false, skip: new Set(range(G.n * G.n).filter(crossed)) }; aim(v); G.showCur = false; G.cur = p; V.paint(); if (!slow) return live();
    st.wait = opt.hold && v && v !== 2 && G.kind !== 'edit' ? setTimeout(() => { if (st && !st.live) { aim(2); try { if (Apne.buzz && Apne.canBuzz) navigator.vibrate(15); } catch {} live(); } }, 380) : opt.hold ? 0 : setTimeout(live, 70);
  });
  addEventListener('pointermove', e => {
    if (on.has(e.pointerId)) on.set(e.pointerId, [e.clientX, e.clientY]);
    if (two && on.size >= 2) { const [a, b] = [...on.values()], r = cv.getBoundingClientRect(), d = Math.hypot(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; V.zoom(two.z * d / two.d, x - r.left, y - r.top); if (V.Z > 1) V.pan(x - two.x, y - two.y); two.x = x; two.y = y; return; }
    if (drag && on.has(e.pointerId)) { V.pan(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; return; }
    if (!st || e.pointerId !== st.id) return; let p = V.at(e.clientX, e.clientY); if (!p) return; const a = st.a; if (!st.axis && (p[0] !== a[0] || p[1] !== a[1])) { st.axis = Math.abs(p[1] - a[1]) >= Math.abs(p[0] - a[0]) ? 'r' : 'c'; live(); if (!st) return; } if (!st.axis) return; p = st.axis === 'r' ? [a[0], p[1]] : [p[0], a[1]];
    const q = st.last, steps = Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])); if (!steps) return; for (let i = 1; i <= steps && st; i++) dab([q[0] + Math.sign(p[0] - q[0]) * i, q[1] + Math.sign(p[1] - q[1]) * i]); if (!st) return; st.last = p; G.cur = p; V.ring = [p[0], p[1], Math.max(Math.abs(p[0] - a[0]), Math.abs(p[1] - a[1])) + 1]; V.paint();
  });
  addEventListener('pointerup', e => { on.delete(e.pointerId); drag = null; if (on.size < 2) two = null; if (st && e.pointerId === st.id) { live(); lift(); } });
  addEventListener('pointercancel', e => { on.delete(e.pointerId); drag = null; if (on.size < 2) two = null; if (st && e.pointerId === st.id) { if (!st.live) { clearTimeout(st.wait); st = null; V.paint(); } else lift(); } });
  cv.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); const r = cv.getBoundingClientRect(); V.zoom(V.Z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top); } else if (V.Z > 1) { e.preventDefault(); V.pan(-e.deltaX, -e.deltaY); } }, { passive: false });
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || st || two || G.over) return; const p = V.at(e.clientX, e.clientY), k = p?.join(); if (k === G.cur?.join() || G.showCur && !p) return; G.cur = p; G.showCur = false; V.paint(); });
  cv.addEventListener('pointerleave', () => { if (!st && !G.showCur && G.cur) { G.cur = null; V.paint(); } });
  addEventListener('keydown', () => cv.classList.remove('ptr'), true);
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !ui.busy && !/INPUT|TEXTAREA/.test(e.target.tagName) && ['z', 'y'].includes(e.key.toLowerCase())) { e.preventDefault(); act[e.key.toLowerCase() === 'y' || e.shiftKey ? 'redo' : 'undo'](); } });

  /* ---------- start ---------- */
  /* If the save cannot be read any more, the copy of the last visit takes its place. It belongs to one player only. */
  const rescueSave = () => { try { const raw = localStorage.getItem('apne.save.nonogram'); if (!raw) return null; try { if (JSON.parse(raw)?.data?.s) return null; if (JSON.parse(raw)?.data === null) return null; } catch {} const b = Apne.pref('nonobak', null); if (b?.owner === Apne.owner && b.s) { Apne.toast(T('Your saved progress was damaged, so the copy of your last visit is used.')); return b.s; } } catch {} return null; };
  const wonBefore = (k, x, g) => { const p = get(k, k === 'picture' || k === 'day' || k === 'own' ? x : +x, 1); return !!p && p.sol.every((v, i) => filled(+g[i]) === v); };
  Apne.ready.then(async () => {
    try { await document.fonts.load('700 20px "Bricolage Grotesque"'); } catch {}
    const raw = DAILY ? Apne.peek('nonogram')?.data?.s : Apne.load('nonogram') || rescueSave(), first = !raw; let hist = []; try { hist = JSON.parse(localStorage.getItem('apne.hist'))?.nonogram?.r; } catch {}
    try { G.B = ST.upgrade(raw, wonBefore, hist); } catch { G.B = ST.tidy({ ...raw, runs: {} }); } const isNew = raw && raw.sv !== ST.VERSION; ST.reset(G.B); if (!DAILY) { ST.award(G.B, isNew || first); if (raw) { const { runs, ...small } = G.B; Apne.setPref('nonobak', { owner: Apne.owner, s: { ...small, runs: Object.fromEntries(Object.entries(runs).map(([k, r]) => [k, { ...r, hi: [], re: [] }])) } }); } }
    if (DAILY) {
      Apne.load(KEY); const s = Apne.peek(KEY)?.data, v = s?.s, day = v?.day || s?.day, r = v?.run ? ST.okRun('d-' + day, v.run) : v?.g ? ST.okRun('d-' + day, ST.oldRun(v).run) : null; if (r) r.v = 2;
      /* an unfinished puzzle of an earlier day moves to the calendar, where it can be finished */
      if (r && day !== P.today && ST.realDay(day) && !s.over && r.g.match(/[1-4]/) && !G.B.done['d-' + day]) { G.B.runs['d-' + day] = { ...r, s: 'p' }; const m = Apne.peek('nonogram')?.data; write('nonogram', ST.slim(G.B), m ? (({ s, ...x }) => x)(m) : { label: '', pct: 0, over: true }); }
      delete G.B.runs['d-' + P.today]; if (r && day === P.today) G.B.runs['d-' + P.today] = { ...r, s: 'p' }; begin('daily', P.today); delete G.B.runs['d-' + P.today];
      if (Apne.daily('nonogram')[P.today]) { G.g = [...G.puz.sol]; clean(); go('won'); ui.meta.ended = true; ui.clock = false; dress(); } else if (full()) finish(); flush();
    } else if (location.hash.startsWith('#p=') || !G.hub.link()) {
      const cur = G.B.runs[G.B.cur], c = ST.parse(G.B.cur || ''); let ok = false; if (cur && c) ok = begin(...c); if (!ok) { const last = c && c[0] !== 'own' && c[0] !== 'day' && c[0] !== 'week' ? c : null; const k = last?.[0] === 'picture' ? 'picture' : last ? last[0] : '5', nx = k === 'picture' ? G.hub.after(k, last[1]) : null; if (!nx || !begin(...nx)) begin(ST.KINDS.includes(k) ? k : '5', ST.next(G.B, ST.KINDS.includes(k) ? k : '5')); } if (full() && G.phase === 'play') finish();
    }
    new ResizeObserver(() => V.layout()).observe(area); ui.record(); if (!DAILY && G.maker.visitor()) return; ui.invited(); if (DAILY || location.hash || G.trial !== null || G.phase === 'lost') return;
    if (!G.B.seen && first) coach(T('New here? A few short lessons show you how it works.'), [[T('Show me'), () => G.lessons.menu(), ''], [T('No, thanks'), () => { G.B.seen = true; coach(); store(); }]]);
    else if (G.B.news < 3) { G.B.news = 3; store(); if (!first) coach(T('New here: every puzzle now keeps its own progress. There are 25×25 levels, 14 postcards, goals, achievements and your statistics.'), [[T('Show me'), () => { coach(); G.hub.chooser(null, 'cards'); }, ''], [T('Later'), () => coach()]]); }
  });
  G.lessons = window.ApneNonogramLessons?.(G); G.maker = window.ApneNonogramMaker?.(G); G.hub = window.ApneNonogramHub?.(G);
});
