/* Nonogram for Apne Games: one round, from the first square to the result, on a screen of its own. The rules are in engine.js, saving in store.js, drawing in view.js, hints in hints.js,
   the home of the game with levels, collections and everything else in hub.js, the lessons in lessons.js and the puzzle maker in maker.js. All of them share the state G. */
window.ApneNonogramText.need(window.ApneNonogramText.pick(), () => {
  'use strict';
  const P = window.APNE, R = window.ApneNonogramRules, ST = window.ApneNonogramStore, VW = window.ApneNonogramView, ART = window.ApneNonogramArt, CONF = ST.CONF, DAILY = P.game === 'daily-nonogram', KEY = DAILY ? P.game : 'nonogram', SIZES = ST.KINDS, range = n => [...Array(n).keys()], ico = Apne.ico;
  /* base score and the seconds in which there is a time bonus; the server checks the same numbers. Each step of difficulty adds a tenth of the base. */
  const PTS = { daily: [500, 900], 5: [100, 120], 10: [500, 900], 15: [1500, 2700], 20: [3000, 5400], 25: [5000, 9000], 30: [7000, 12600], picture: [600, 900] }, PAR = { 5: 60, 10: 360, 15: 1200, 20: 2700, 25: 4500, 30: 6600 };
  const MODES = { three: ['Three hearts', 'A wrong square or cross is put right at once and costs a heart.'], classic: ['Classic', 'No hearts. The clock counts up, and Check finds wrong squares.'], calm: ['Relaxed', 'No hearts, no clock to see and no time bonus.'], race: ['Race', 'No hearts. Finish before the time runs out.'] };

  /* ---------- settings ---------- */
  const opt = Apne.pref('nono', {}), look = Apne.pref('look', {}); if (opt.theme === 'dark') { opt.theme = 'graphite'; opt.dark = true; } opt.theme = { dusk: 'purple', bw: 'black' }[opt.theme] || opt.theme; if (!VW.THEMES[opt.theme]) opt.theme = { forest: 'forest', ocean: 'ocean', slate: 'graphite' }[look.t] || 'purple';
  const lang = window.ApneNonogramText.pick(), T = window.ApneNonogramText(lang), N = (k, one, many) => T(k === 1 ? one : many, k);

  /* ---------- the shared state ---------- */
  const CARDS = (ART?.cards || []).map(([id, name, l]) => ({ id, name, scene: ART.scenes[id], pics: l.map(([pid, name, pix]) => { const sol = [...pix].map(c => +(c !== '.' && c === c.toLowerCase())), n = Math.sqrt(sol.length); return { id: pid, name, pix, sol, n, card: id, cl: null }; }) })), PIECE = Object.fromEntries(CARDS.flatMap(c => c.pics.map(a => [a.id, a])));
  const SKY = { rain: '#e6eef5', lights: '#efe6f7', hills: '#e3edf6', coast: '#e0f3f6', farm: '#eaf4df', stars: '#e4e6f8', desert: '#fdf0dc', fort: '#fdeadd', village: '#eef6e2', jungle: '#e2f2e6', winter: '#e4eef8', spring: '#e9f6ea', city: '#e6e5f5', ancient: '#f6efdd', christmas: '#e2edf6', holi: '#fdf1dc', kites: '#fdebd9', newyear: '#e8e4f6' };
  const G = window.ApneNonogram = { P, R, ST, ART, CARDS, PIECE, SKY, T, N, lang, opt, DAILY, SIZES, MODES, PAR, CONF, B: ST.fresh(), on: false, kind: '', key: null, id: '', n: 5, puz: null, g: [], mode: 'three', slips: 0, hints: 0, bought: 0, extra: 0, before: 0, gold: null, cs: 0, fixed: new Set(), hi: [], re: [], trial: null, trialHi: [], tool: 1, cur: null, showCur: false, lit: null, pend: null, unsure: null, reveal: 1, phase: 'idle', sky: '#fff',
    get over() { return G.phase === 'won' || G.phase === 'lost'; }, get side() { return G.phase === 'tut' || G.phase === 'edit'; }, auto: () => opt.auto !== false && G.kind !== 'tut', dark: () => !!opt.dark, showBad: () => !three() && !G.side && !G.over };
  /* the only ways from one state to another. Winning and losing can happen once in a round. */
  const WAYS = { idle: ['play', 'won', 'lost', 'tut', 'edit'], play: ['pause', 'won', 'lost', 'idle'], pause: ['play', 'idle'], won: ['idle'], lost: ['idle'], tut: ['idle'], edit: ['idle'] }, go = s => { if (G.phase === s) return true; if (!WAYS[G.phase].includes(s)) return false; G.phase = s; return true; };
  const free = () => G.on && G.phase === 'play' && !ui.busy, setOpt = (k, v) => { opt[k] = v; Apne.setPref('nono', opt); };
  let ui, V, H, book0 = 0, stale = false, dirty = 0, warned = false; const root = document.documentElement, home = document.getElementById('nhome'), $ = s => ui.root.querySelector(s);

  /* ---------- which puzzle ---------- */
  const unhex = (n, h) => [...h].flatMap(c => [8, 4, 2, 1].map(k => parseInt(c, 16) & k ? 1 : 0)).slice(0, n * n), hex = sol => { let h = ''; for (let i = 0; i < sol.length; i += 4) h += (sol[i] * 8 + (sol[i + 1] || 0) * 4 + (sol[i + 2] || 0) * 2 + (sol[i + 3] || 0)).toString(16); return h; };
  const own = c => { const m = /^(5|10|15|20)-([0-9a-f]{2,100})-(.{0,24})$/su.exec(c); if (!m || m[2].length !== Math.ceil(m[1] ** 2 / 4)) return null; const n = +m[1], sol = unhex(n, m[2]); if (!sol.includes(1)) return null; const cl = R.clues(sol, n), v = R.validate(cl, n); return v.ok ? { n, sol, cl, name: m[3] } : null; };
  const NOW = ST.today(), NM = NOW.slice(0, 7), ago = k => new Date(Date.UTC(+NOW.slice(0, 4), +NOW.slice(5, 7) - 1 - k, 1)).toISOString().slice(0, 7), isDay = x => ST.realDay(x) && x < NOW && x >= ago(11) + '-01', number = d => +d.replace(/-/g, '');
  /* clues of earlier daily puzzles that were fetched before, so that they also open without internet */
  const kept = Apne.pref('nonodays', {}), keepDay = (d, cl) => { kept[d] = cl; const l = Object.keys(kept).sort(); while (l.length > 62) delete kept[l.shift()]; Apne.setPref('nonodays', kept); };
  const genOf = (k, x, want) => want || (R.moved(k, x) && x < (G.B.old[k] || 1) ? 1 : 2);
  const get = (k, x, gen = 2, cl) => {
    const top = ST.count(k); if (k === 'daily') return { n: 10, cl: P.clues, sol: R.solve(P.clues, 10).map(v => v === 1 ? 1 : 0) };
    if (k === 'picture') { const a = R.art.find(a => a.id === x) || PIECE[x]; if (a && !a.cl) a.cl = R.clues(a.sol, a.n); return a || null; }
    if (k === 'day') { if (!ST.realDay(x)) return null; if (gen === 1) { const s = new Date(x + 'T12:00:00Z').getUTCDay() ? 10 : 15; return { n: s, ...R.make(s, number(x), 1) }; } cl ||= kept[x]; const v = cl && R.validate(cl, 10); return v?.ok ? { n: 10, cl, sol: v.sol } : null; }
    if (k === 'week') return ST.realDay(x) && ST.monday(x) === x ? { n: 15, ...R.make(15, number(x)) } : null;
    if (k === 'own') return own(x); return SIZES.includes(k) && Number.isInteger(x) && x > 0 && x <= top ? { n: +k, ...R.make(+k, x, gen) } : null;
  };
  const MONTHS = T('January February March April May June July August September October November December').split(' '), nice = x => `${+x.slice(8)} ${MONTHS[+x.slice(5, 7) - 1]}`;
  const cardOf = id => CARDS.find(c => c.id === PIECE[id]?.card), spot = id => (PIECE[id] ? cardOf(id).pics : R.art).findIndex(a => a.id === id) + 1;
  const title = (k = G.kind, x = G.key, n = G.n) => k === 'daily' ? T('Daily') : k === 'picture' ? PIECE[x] ? T('{0}, piece {1}', T(cardOf(x).name), spot(x)) : T('Picture {0}', spot(x)) : k === 'day' ? nice(x) : k === 'week' ? T('Puzzle of the week') : k === 'own' ? T("A friend's puzzle") : T('{0}, level {1}', `${n}×${n}`, x);
  /* the two lines at the top of the play screen. A picture is only called by its number until it is solved. */
  const headline = () => { const k = G.kind, x = G.key, s = `${G.n}×${G.n}`; return k === 'edit' ? [T('Puzzle maker'), s] : k === 'tut' ? [T(G.puz.name), T('Lesson {0}', x + 1)] : DAILY ? [T('Daily Nonogram'), [T(R.NAMES[diff()]), nice(x)]] : k === 'picture' ? [PIECE[x] ? T(cardOf(x).name) : T('Picture album'), [s, T(R.NAMES[diff()]), PIECE[x] ? T('Piece {0} of 9', spot(x)) : T('Picture {0}', spot(x))]] : k === 'day' ? [nice(x), [T(R.NAMES[diff()]), T('Daily puzzle')]] : k === 'week' ? [T('Puzzle of the week'), [s, T(R.NAMES[diff()])]] : k === 'own' ? [T("A friend's puzzle"), [s, T(R.NAMES[diff()])]] : [T('{0} puzzles', s), [T(R.NAMES[diff()]), T('Level {0}', x)]]; };
  const diff = () => G.puz.diff ??= R.rating(G.kind, G.key) ?? R.analyse(G.puz.cl, G.n)?.level ?? 2, variant = () => DAILY ? 'daily' : G.kind === 'day' || G.kind === 'week' ? String(G.n) : G.kind;
  const filled = v => v === 2 ? 0 : v, right = i => filled(G.g[i]) === G.puz.sol[i], sure = i => G.g[i] === (G.puz.sol[i] || 2), full = () => G.puz.sol.every((v, i) => right(i)), marks = () => { const all = G.puz.sol.filter(Boolean).length; return Math.min(99, Math.round(G.g.filter(filled).length / all * 100)); };

  /* ---------- saving ---------- */
  const pack = () => ({ v: G.gen, n: G.n, g: G.g.join(''), md: G.mode, s: G.phase === 'lost' ? 'l' : 'p', m: ui.pack(), sl: G.slips, h: G.hints, hb: G.bought, ex: G.extra, eb: G.before, cs: G.cs, w: [...G.fixed], hi: G.hi.slice(-200), re: G.re.slice(-200), tr: G.trial === null ? null : { g: G.trial, hi: G.trialHi.slice(-200) }, c: G.tool || 5, p: marks(), t: Date.now(), ...(G.kind === 'day' && G.gen === 2 || DAILY ? { cl: G.puz.cl } : {}) });
  const used = () => ui.meta.started || G.g.some(Boolean) || G.phase === 'lost';
  /* puts the round on the screen into the book */
  const bank = () => { if (G.side || !ST.parse(G.id) || !G.puz || !G.g.length || G.phase === 'won' || G.phase === 'idle') return; if (used()) G.B.runs[G.id] = pack(); if (G.cs && !G.B.done[G.id]?.[5]) G.B.gs[G.id] = (G.B.gs[G.id] || 0) | G.cs; };
  const meta = () => ({ label: DAILY ? T("Today's picture, {0}", Apne.time(ui.secs)) : title(), pct: marks(), over: G.over });
  const write = (key, data, m) => { if (Apne.save(key, data, m) !== false) return; ST.slim(G.B, 40000); for (const r of Object.values(G.B.runs)) { r.hi = r.hi.slice(-20); r.re = []; } if (Apne.save(key, data, m) === false && !warned) { warned = true; Apne.toast(T('This browser has no room left, so new progress may not be kept. Free some space or sign in.')); } };
  const lastMeta = () => { const d = Apne.peek('nonogram')?.data; if (!d) return { label: '', pct: 0, over: true }; const { s, ...m } = d; return m; }, saveBook = () => { join(); write('nonogram', ST.slim(G.B), book0 || lastMeta()); };
  /* another tab of the game may have saved in the meantime: both copies are put together, nothing is lost */
  const join = () => { if (!stale) return; stale = false; const o = Apne.peek('nonogram')?.data?.s; if (!o) return; const keep = G.B.runs[G.id]; G.B = ST.merge(ST.tidy(o), G.B); if (keep) G.B.runs[G.id] = keep; else if (!DAILY && G.phase === 'won') delete G.B.runs[G.id]; };
  const flush = () => {
    clearTimeout(dirty); dirty = 0; if (!ui || G.phase === 'idle') return;
    if (DAILY) { if (!G.side) write(KEY, { sv: ST.VERSION, day: G.key, run: pack(), won: G.phase === 'won' ? 1 : 0 }, { ...meta(), day: G.key }); return; }
    bank(); join(); if (!G.side) { G.B.cur = G.id; book0 = meta(); } ST.slim(G.B); write('nonogram', G.B, book0 || lastMeta());
  };
  const store = () => { if (!dirty) dirty = setTimeout(flush, 350); };
  addEventListener('storage', e => { if (e.key === 'apne.save.nonogram') stale = true; });

  /* ---------- two screens: the home of the game, and the play screen that covers everything else ---------- */
  let scroll = 0;
  const phone = matchMedia('(pointer:coarse)').matches, wide = () => { if (phone && opt.fs !== false && document.fullscreenEnabled && !document.fullscreenElement) root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); };
  const enter = () => { if (G.on) return; G.on = true; scroll = scrollY; root.classList.add('nplay'); wide(); if (location.hash !== '#play') history.pushState({ nono: 1 }, '', location.pathname + location.search + '#play'); else if (!history.state?.nono) history.replaceState({ nono: 1, first: 1 }, '', location.href); };
  /* back to the home of the game. The round is saved and waits there. */
  const shut = () => { if (!G.on) return; flush(); ui.close(); st = two = drag = null; on.clear(); ui.clock = false; ui.wake(); go('idle'); G.on = false; root.classList.remove('nplay'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); more(false); if (DAILY) today(); else G.hub.draw(true); scrollTo(0, scroll); home?.querySelector('.go')?.focus({ preventScroll: true }); };
  const leave = () => { if (!G.on) return; if (history.state?.nono && !history.state.first) history.back(); else { history.replaceState(null, '', location.pathname + location.search); shut(); } };
  addEventListener('popstate', () => { if (location.hash === '#play') { if (!G.on) resume(); } else if (G.on) shut(); else if (!DAILY) G.hub.draw(true); });
  const resume = () => { const c = ST.parse(G.B.cur || ''); if (DAILY) return begin('daily', P.today); return !!(c && G.B.runs[G.B.cur] && begin(...c)); };

  /* ---------- opening a puzzle ---------- */
  const clean = () => { G.trial = null; G.trialHi = []; G.lit = G.pend = G.unsure = G.cur = null; G.showCur = false; G.reveal = 1; st = two = null; V.home(); coach(); };
  const place = (k, x, p, gen) => { G.kind = k; G.key = x; G.gen = gen; G.id = ST.idOf(DAILY ? 'day' : k, x); G.puz = p; G.n = p.n; G.sky = SKY[p.card] || '#eef3fb'; const side = k === 'tut' || k === 'edit' || k === 'own'; G.gold = side || opt.gold === false || k === 'day' && p.n !== 10 || G.B.done[G.id]?.[5] ? null : ST.starCells(G.id, p.n); G.cs = side ? 0 : G.B.gs[G.id] || 0; };
  G.found = i => G.cs >> G.gold.indexOf(i) & 1;
  const begin = (k, x, { again = false, gen = 0, cl, mode } = {}) => {
    k = String(k); const id = ST.idOf(DAILY ? 'day' : k, x), won = DAILY && Apne.daily('nonogram')[P.today], run = !again && !won && G.B.runs[id], g2 = genOf(k, x, gen || run?.v), p = get(k, x, g2, cl || run?.cl); if (!p) return false; if (k === 'picture' && PIECE[x] && G.hub?.closed(p.card)) return G.hub.ask(p.card), false;
    if (!again) { bank(); if (!G.side && G.phase !== 'idle') flush(); } const same = again && G.id === id && !G.side && ui.meta.started && !ui.meta.ended; go('idle'); place(k, x, p, g2); enter(); clean();
    if (won) { G.g = [...p.sol]; go('won'); ui.meta = { variant: 'daily', started: true, ended: true }; ui.clock = false; dress(); return true; }
    if (run && run.g.length === p.n ** 2) restore(run); else {
      G.g = Array(p.n ** 2).fill(0); G.slips = G.hints = G.bought = G.extra = G.before = 0; G.fixed.clear(); G.hi = []; G.re = []; G.mode = mode || G.B.play; if (DAILY && G.mode !== 'three') G.mode = 'classic'; ui.stars = 0; if (!same) ui.meta = { variant: '', started: false, ended: false }; ui.fresh(variant()); G.tool = 1; go('play'); ui.clock = true;
    }
    if (PIECE[x] && k === 'picture') G.hub?.opened(p.card); dress(); if (three() && G.auto()) { range(p.n * p.n).forEach(i => { const j = G.gold?.indexOf(i) ?? -1; if (j >= 0 && !p.sol[i] && (V.ok[Math.floor(i / p.n)] || V.ok[p.n + i % p.n])) G.cs |= 1 << j; }); info(); V.paint(); } V.near(); store(); say(`${title()}. ${T(R.NAMES[diff()])}. ${p.n}×${p.n}.`); ui.board.querySelector('canvas').focus({ preventScroll: true }); if (G.phase === 'play' && full()) finish(); return true;
  };
  const restore = r => {
    G.g = [...r.g].map(Number); G.slips = r.sl; G.hints = r.h; G.bought = r.hb; G.extra = r.ex; G.before = r.eb; G.cs |= r.cs; G.fixed = new Set(r.w); G.hi = r.hi; G.re = r.re; G.mode = r.md; G.trial = r.tr ? r.tr.g : null; G.trialHi = r.tr ? r.tr.hi : []; ui.stars = 0; ui.unpack({ ...r.m, variant: variant() });
    go(r.s === 'l' ? 'lost' : 'play'); ui.clock = !G.over; G.tool = r.c === 5 ? 0 : r.c;
    if (G.phase === 'lost') lostNote(); else if (G.trial !== null) coach(T(GUESS), guessing()); else if (G.mode === 'three' && !lives()) setTimeout(rescue);
  };
  /* the daily puzzle starts over with its clock running on, so its result stays fair */
  const again = () => { if (!DAILY) return begin(G.kind, G.key, { again: true, gen: G.gen, mode: G.mode }); const s = ui.secs; G.before += G.slips; G.slips = G.extra = 0; G.fixed.clear(); G.g.fill(0); G.hi = []; G.re = []; go('idle'); go('play'); ui.meta = { variant: 'daily', started: true, ended: false, vs: ui.meta.vs }; ui.secs = s; ui.clock = true; clean(); dress(); store(); };
  /* earlier daily puzzles come from the server, because only the server knows them */
  const openDay = async x => {
    if (G.B.runs['d-' + x] ? begin('day', x) : kept[x] && begin('day', x)) return true; Apne.toast(T('Opening the puzzle of {0}…', nice(x)));
    try { const r = await fetch('/api/nonogram', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Apne': '1' }, body: JSON.stringify({ do: 'day', day: x }) }), j = await r.json(); if (!r.ok || !j.clues) throw 0; keepDay(x, j.clues); if (begin('day', x, { cl: j.clues })) return true; throw 0; }
    catch { Apne.toast(T(navigator.onLine === false ? 'You are offline. This day opens again when you have internet.' : 'This day could not be opened just now. Please try again.')); return false; }
  };
  const open = (k, x) => k === 'day' ? openDay(x) : begin(k, x);
  const lim = () => Math.round(PAR[G.n] * 1.5 / 30) * 30, par = () => PAR[G.n];

  /* ---------- the frame around the board ---------- */
  const three = () => G.mode === 'three' && !G.side, lives = () => Math.max(0, CONF.hearts + G.extra - G.slips), left = () => Math.max(0, CONF.hints + G.bought - G.hints), HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.500 15.200 3.500 9.200A4.700 4.700 0 0 1 12 6.600a4.700 4.700 0 0 1 8.500 2.600c0 6-8.500 11.300-8.500 11.300Z"/></svg>', STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l3 6.200 6.800.8-5 4.700 1.300 6.700L12 17.500l-6.100 3.400 1.300-6.700-5-4.700 6.800-.8Z"/></svg>';
  const dress = () => { V.settle(); tools(); info(); V.layout(); };
  let shownLives = -1;
  const info = () => {
    const [a, b] = headline(), h = three(), k = lives(), race = G.mode === 'race' && !G.side; ui.set('name', a); ui.set('sub', Array.isArray(b) ? b.join(' · ') : b);
    const hb = $('.hearts'); hb.hidden = !h; if (h && k !== shownLives) { hb.innerHTML = range(CONF.hearts).map(i => `<i class="${i < k ? 'on' : k === i && shownLives > k ? 'lost' : ''}">${HEART}</i>`).join(''); hb.setAttribute('aria-label', N(k, '{0} heart left', '{0} hearts left')); } shownLives = h ? k : -1;
    const tm = $('.tm'); tm.hidden = G.side || opt.timer === false && !race || G.mode === 'calm' && !DAILY; ui.set('time', clock(ui.secs)); const gs = $('.gst'); gs.hidden = !G.gold; if (G.gold) { const f = ST.bits(G.cs); ui.set('gold', `${f}/${G.gold.length}`); gs.setAttribute('aria-label', T('{0} of {1} golden stars found', f, G.gold.length)); }
    const pg = $('.prog'); pg.hidden = G.side; const pc = G.phase === 'won' ? 100 : G.side ? 0 : marks(); pg.style.setProperty('--p', pc + '%'); pg.setAttribute('aria-valuenow', pc); $('.nst').hidden = G.side;
    ui.tool('undo').disabled = !G.hi.length || G.over; ui.tool('redo').disabled = !G.re.length || G.over; const hint = ui.tool('hint'); hint.disabled = G.over || G.side; hint.querySelector('em').textContent = G.side ? '' : left(); hint.setAttribute('aria-label', G.side ? T('Hint') : `${T('Hint')}, ${N(left(), '{0} left', '{0} left')}`);
    for (const t of ['check', 'guess']) { const x = ui.tool(t); x.hidden = h || G.side; x.disabled = G.over; } $('[data-m="0"].era').hidden = h || G.side; ui.tool('guess').setAttribute('aria-pressed', G.trial !== null); ui.root.classList.toggle('done', G.over);
  };
  const coach = (text, buttons = []) => {
    const b = $('.coach'); if (!b || !text && b.hidden) return; b.hidden = !text; b.innerHTML = text ? `<div class="say">${text}</div><div class="acts"></div>` : ''; ui.root.classList.toggle('noted', !!text); if (text) more(false);
    for (const [t, fn, c = 'alt'] of buttons) { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn small ' + c; x.textContent = t; x.onclick = fn; b.lastChild.append(x); } if (G.puz && G.g.length) V.layout();
  };
  const lostNote = () => coach(T('This round was lost. The picture stays hidden until you solve it.'), [[T('Restart puzzle'), again, ''], [T('Choose another puzzle'), leave]]);
  /* spoken by a screen reader, not shown */
  const say = t => { const b = $('.sr'); if (b) { b.textContent = ''; b.textContent = t; } };
  const SOLID = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path style="fill:currentColor;stroke:none" d="M5 5h14v14H5z"/></svg>';
  const tools = () => { const edit = G.kind === 'edit'; $('.seg').innerHTML = `<i aria-hidden="true"></i><button type="button" data-m="${edit ? 0 : 2}">${ico(edit ? 'erase' : 'cross')}<span>${T(edit ? 'Erase' : 'Cross')}</span></button><button type="button" data-m="1">${SOLID}<span>${T(edit ? 'Draw' : 'Fill')}</span></button>`; setTool(G.tool === 2 && edit ? 1 : G.tool === 0 && three() ? 1 : G.tool); };
  const setTool = m => { G.tool = m; ui.root.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === m)); $('.seg').dataset.on = m === 1 ? 1 : m === 0 && G.kind !== 'edit' ? 2 : 0; };
  const more = v => { const b = $('.more'), t = $('[data-x=more]'), w = v ?? b.hidden; if (b.hidden === !w) return; b.hidden = !w; t.setAttribute('aria-expanded', w); if (G.on && G.g.length) V.layout(); };

  /* ---------- golden stars ---------- */
  const collect = i => { const j = G.gold ? G.gold.indexOf(i) : -1; if (j < 0 || G.cs >> j & 1) return; G.cs |= 1 << j; V.shine(i); Apne.play('star'); say(T('Golden star found.')); };
  /* A star is given when its square is settled for good. Without hearts nobody has checked the square yet, so there the stars wait for the end: a star must not tell whether a mark is right. */
  G.lineDone = q => { Apne.play('row'); if (three() && G.auto()) for (const i of V.cells(q)) if (!G.puz.sol[i]) collect(i); };
  const purse = () => ST.purse(G.B), pay = n => { if (!ST.spend(G.B, n)) return false; saveBook(); return true; };

  /* ---------- a move ---------- */
  const step = list => { if (list.length) { G.hi.push(ST.step(list)); if (G.hi.length > 200) G.hi.shift(); G.re = []; } };
  const set = (i, v) => { G.g[i] = v; V.settle(i); };
  /* one square. With three hearts a wrong square or cross is put right at once, costs one heart and cannot be changed again; a right one is settled as well. */
  const put = (i, v, list) => {
    const old = G.g[i]; if (old === v || G.fixed.has(i) || three() && old && sure(i)) return true; const sol = G.puz.sol?.[i];
    if (three() && v && filled(v) !== sol) { G.fixed.add(i); G.slips++; set(i, sol || 2); V.shake(i); Apne.play('heart'); collect(i); info(); const b = $('.hearts'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); if (lives()) { const t = `${T(v === 2 ? 'This square belongs to the picture.' : 'This square stays empty.')} ${N(lives(), '{0} heart left.', '{0} hearts left.')}`; Apne.toast(t); say(t); } return false; }
    list.push([i, old, v]); set(i, v); if (v === 1) V.pop(i); Apne.play(v === 1 ? 'move' : 'draw'); if (three()) collect(i); else if (v && opt.errors && G.phase === 'play' && filled(v) !== sol) { G.slips++; V.shake(i); Apne.play('bad'); } return true;
  };
  function after() {
    if (G.kind === 'edit') { G.unsure = null; G.maker.changed(); info(); return; } if (G.kind !== 'tut') ui.touch(); if (G.pend && G.pend.cells.length && G.pend.cells.every((i, j) => G.pend.val.length ? G.g[i] === G.pend.val[j] : !G.g[i] || right(i))) drop(); info(); V.paint();
    if (G.kind === 'tut') return G.lessons.next(); if (G.phase === 'play') { if (three() && !lives()) { flush(); return setTimeout(rescue, V.still() ? 0 : 650); } if (full()) return finish(); } store();
  }
  const GUESS = 'You are trying something out. New marks have a dashed frame.', guessing = () => [[T('Keep them'), () => endGuess(true), ''], [T('Take them back'), () => endGuess(false)]], drop = () => { G.pend = null; G.lit = null; coach(G.trial !== null ? T(GUESS) : '', G.trial !== null ? guessing() : []); };
  const endGuess = yes => { if (G.trial === null || !free()) return; if (yes) G.hi = [...G.trialHi, ...G.hi].slice(-200); else { const t = G.trial; G.g = G.g.map((v, i) => G.fixed.has(i) ? v : +t[i]); G.hi = G.trialHi; } G.re = []; G.trial = null; G.trialHi = []; drop(); V.settle(); Apne.play(yes ? 'good' : 'draw'); after(); };
  const walk = (from, to, side) => { const s = from.pop(); if (!s) return; const l = ST.read(s); for (const x of side ? [...l].reverse() : l) if (!G.fixed.has(x[0])) set(x[0], side ? x[1] : x[2]); to.push(s); Apne.play('draw'); after(); };
  /* no heart left: the first extra life of a puzzle is free, more cost golden stars. The solution is never shown here. */
  function rescue() {
    if (G.phase !== 'play' || lives() || !G.on) return; st = null; V.ring = null; V.paint(); Apne.play('lose'); const first = !G.extra, price = CONF.price.life, can = first || purse() >= price, on = () => { if (!first && !pay(price)) return; G.extra++; Apne.play('good'); shownLives = -1; after(); };
    say(T('Game over')); ui.ask(`<div class="bigheart" aria-hidden="true">${HEART}</div><h2>${T('Game over')}</h2><p>${T('You have no hearts left.')} ${first ? T('Your first extra life in this puzzle is free.') : can ? T('Another life costs {0} golden stars. You have {1}.', price, purse()) : T('Another life costs {0} golden stars, and you have {1}.', price, purse())}</p>`, [...(can ? [[first ? T('Continue with an extra life') : T('Continue for {0} golden stars', price), on]] : []), [T('Restart puzzle'), () => { lose(); again(); }, can ? 'alt' : ''], [T('Choose another puzzle'), () => { lose(); leave(); }, 'alt']], false);
  }
  function lose(t, text) {
    if (!go('lost')) return; st = null; if (!DAILY) { ui.end({ won: false, hints: G.hints }); ST.lost(G.B, { hints: G.hints, slips: G.slips, secs: ui.secs }); } else ui.clock = false; const p = marks(); clean(); flush(); info(); V.paint(); lostNote(); if (!t) return; Apne.play('lose'); say(`${t}. ${text}`);
    setTimeout(() => G.on && ui.ask(`<h2>${t}</h2><p>${text}</p><div class="stats"><div><b>${p}%</b>${T('Filled')}</div><div><b>${Apne.time(ui.secs)}</b>${T('Time')}</div><div><b>${G.hints}</b>${T('Hints')}</div></div>`, [[T('Restart puzzle'), again], [T('Choose another puzzle'), leave, 'alt']]), 500);
  }
  const starsHTML = k => [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${i < k ? 'on' : ''}"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8Z"/></svg>`).join('');
  /* the finished picture, painted small */
  const drawing = cv => { const n = G.n, x = cv.getContext('2d'); cv.width = cv.height = n; for (let i = 0; i < n * n; i++) { x.fillStyle = V.tint(i); x.fillRect(i % n, Math.floor(i / n), 1, 1); } };
  function finish() {
    if (!go('won')) return; const B = G.B, k = G.kind, x = G.key, hints = G.hints, slips = G.slips + G.before, bad = hints + slips, d = diff(), calm = G.mode === 'calm' && !DAILY, h = three() ? lives() : null, [b0, l] = PTS[DAILY ? 'daily' : k === 'day' || k === 'week' ? G.n : k] || [100, 0], b = b0 * (1 + d * .1), score = Math.max(10, b + (calm ? 0 : Math.max(0, l - ui.secs)) - bad * b * .1) | 0, quick = !calm && ui.secs <= par(), got = 1 + (bad === 0) + quick, id = G.id, was = k === 'day' ? G.hub.cup(x.slice(0, 7)) : 0, best = B.done[id]?.[1] || 0, before = ST.earned(B) + ST.bonus(B);
    const stars = G.gold ? G.gold.length : 0, late = G.gold ? G.gold.filter(i => !G.found(i)) : []; G.trial = null; G.g = [...G.puz.sol]; V.settle(); ui.stars = DAILY || k === 'own' ? 0 : got;
    /* the records: once for each round, and rewards only for the first time a puzzle is solved */
    const known = k === 'own' ? true : DAILY || k === 'week' || k === 'day' ? !!B.done[id] || k === 'day' && !!B.days[x] : k === 'picture' ? !!(B.album[x] || B.pieces[x]) : ST.solved(B, k, x), pc = k === 'picture' && cardOf(x), fresh = pc && !B.pieces[x]; let gold = false, event = null;
    if (ST.KINDS.includes(k)) ST.pass(B, k, x, got); if (pc) { B.pieces[x] = Math.max(got, B.pieces[x] || 0); gold = G.hub.framed(pc, x); event = G.hub.honoured(pc, x); } else if (k === 'picture') B.album[x] = Math.max(got, B.album[x] || 0); if (k === 'day') B.days[x] = Math.max(got, B.days[x] || 0);
    const p = G.puz, had = p.name && T(p.name), sum = ST.won(B, id, { stars: got, secs: ui.secs, hints, slips, diff: d, mode: G.mode, kind: DAILY ? 'daily' : k, piece: !!fresh, again: known, paid: !!stars, gold: stars });
    clean(); const r = ui.end({ won: true, score, hints, proof: k === 'own' ? undefined : { p: id, g: p.sol.join(''), v: G.gen, m: DAILY ? 'classic' : G.mode, h: bad, ...(k === 'week' ? { t: p.t } : {}) } }), dd = DAILY && Apne.dailyDone(P.today, ui.secs, p.sol.join(''), 'nonogram', bad), cups = ST.award(B);
    flush(); if (DAILY) saveBook(); if (stars) G.cs = (1 << stars) - 1; info(); say(T('Puzzle completed!') + ' ' + (had ? T('You drew: {0}.', had) : '')); const slow = V.still(), t0 = performance.now(), LONG = 1900;
    if (slow) { V.paint(); Apne.play('reveal'); } else { let rang = false; G.reveal = 0; late.forEach(i => V.shine(i)); const run = t => { if (G.phase !== 'won' || !G.on) return; G.reveal = Math.min(1, (t - t0) / LONG); if (!rang && G.reveal > .32) { rang = true; Apne.play('reveal'); } V.draw(); if (G.reveal < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); }
    setTimeout(() => { if (G.phase === 'won' && G.on && id === G.id) cheer(); }, slow ? 0 : LONG - 500); if (had) setTimeout(() => { if (G.phase === 'won' && G.on && id === G.id) { const c = $('.coach'); c.hidden = false; c.innerHTML = `<div class="say name">${had}</div>`; } }, slow ? 0 : LONG - 300);
    const nx = !DAILY && G.hub.nextUp(), end = G.hub?.endText({ pc, had, gold, fresh, was, rec: r.record, best, known, event }), streak = DAILY && Apne.streak(P.today).now, text = DAILY ? `${T('{0} daily points.', dd.pts)} ${N(streak, 'Your streak is {0} day.', 'Your streak is {0} days.')}` : end.text;
    const gain = ST.earned(B) + ST.bonus(B) - before, news = [...(gain ? [[T('Golden stars'), `+${gain}`]] : []), ...(event ? [[T('Event completed'), T(event)]] : []), ...(cups.length ? [[T(cups.length > 1 ? 'Achievements' : 'Achievement'), cups.map(n => T(n)).join(', ')]] : []), ...(sum.goals.length > 1 ? [[T('Goals reached'), sum.goals.length]] : sum.goals.map(g => [T('Goal reached'), T(ST.goalName(g))])), ...(ui.news || []).map(n => [T('New badge'), T(n)])], vs = ui.verdict; ui.news = []; ui.verdict = '';
    const tip = ui.stars && got < 3 ? ` <small class="why">${[bad ? T('One star is for no hints and no mistakes.') : '', quick ? '' : calm ? T('The time star needs a clock.') : T('One star is for {0} or faster.', Apne.time(par()))].filter(Boolean).join(' ')}</small>` : '';
    const stats = [[T(R.NAMES[d]), T('Difficulty')], [calm ? T('Relaxed') : Apne.time(ui.secs), T(calm ? 'Mode' : 'Time')], [score.toLocaleString('en-IN'), T('Score')], [slips, T('Mistakes')], [hints, T('Hints used')], h === null ? [T(MODES[G.mode][0]), T('Mode')] : [h, T('Hearts left')]];
    const show = () => {
      if (!G.on || G.phase !== 'won' || G.id !== id) return; const acts = DAILY ? [[T('Back'), leave], [T('Share result'), () => ui.share()], [T('Result picture'), () => ui.shot(T('Solved!'), stats)]] : [[T(k === 'picture' ? 'Back to collection' : 'Back to puzzles'), () => G.hub.back()], [T('Replay'), () => begin(k, x, { again: true, gen: G.gen, mode: G.mode })], ...(ui.last ? [[T('Share result'), () => ui.share()], [T('Result picture'), () => ui.shot(T('Solved!'), stats)]] : [])];
      const dlg = ui.ask(`<div class="finpic"><canvas role="img" aria-label="${had || T('The finished board')}"></canvas>${pc ? G.hub.face(pc, fresh && x) : ''}</div><h2>${T('Puzzle completed!')}</h2>${had ? `<p class="finname">${had}</p>` : ''}${ui.stars ? `<p class="starline"><span class="strs" role="img" aria-label="${T('{0} of 3 stars', got)}">${starsHTML(got)}</span></p>` : ''}<p>${text}${tip}</p>${vs ? `<p class="vs">${vs}</p>` : ''}<div class="stats six">${stats.map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join('')}</div>${news.length ? `<ul class="gains">${news.map(([a, n]) => `<li>${a}: <b>${n}</b></li>`).join('')}</ul>` : ''}`,
        [DAILY ? [T('More Nonograms'), () => location.href = '/games/nonogram'] : end.next(nx), ...acts.map(([t, f], i) => [t, f, 'alt' + (acts.length % 2 && !i ? '' : ' half')])]); dlg.classList.add('res'); drawing(dlg.querySelector('canvas')); dlg.scrollTop = 0;
    }; setTimeout(show, slow ? 450 : LONG + 650);
  }

  /* ---------- the buttons ---------- */
  const showHint = () => {
    const h = G.pend; G.lit = h.k; G.cur = null; const bad = h.tech === 'clash' || h.tech === 'mark'; if (bad && h.level > 1) G.unsure = new Set(h.cells);
    coach(H.note(h), [...(h.level === 1 ? [[T('Explain'), () => deeper(2), '']] : h.level === 2 && !bad ? [[T('Show the squares'), () => deeper(3), '']] : [[T(bad ? 'Clear them' : 'Apply hint'), () => act.apply(), '']]), [T('Let me solve'), () => { G.unsure = null; drop(); V.paint(); }]]); say(H.spoken(h)); V.paint();
  }, deeper = l => { if (!G.pend || !free()) return; G.pend.level = l; Apne.play('draw'); showHint(); };
  const noHint = () => { const c = CONF.price.hint, can = purse() >= c; ui.ask(`<h2>${T('No hints left')}</h2><p>${T('Every puzzle comes with {0} hints. One more costs {1} golden stars. You have {2}.', CONF.hints, c, purse())}</p>`, [...(can ? [[T('Get a hint for {0} golden stars', c), () => { if (pay(c)) { G.bought++; act.hint(); } }]] : []), [T('Keep playing'), null, can ? 'alt' : '']]); };
  const act = {
    undo() { if (G.kind === 'edit' || G.kind === 'tut' || free()) walk(G.hi, G.re, true); }, redo() { if (G.kind === 'edit' || G.kind === 'tut' || free()) walk(G.re, G.hi, false); },
    check() { if (!free() || three()) return; const bad = G.g.flatMap((v, i) => v && (filled(v) !== G.puz.sol[i]) ? [i] : []); if (!bad.length) { say(T('No mistakes so far.')); return Apne.toast(T('No mistakes so far.')); } const l = []; bad.forEach(i => { l.push([i, G.g[i], 0]); set(i, 0); V.shake(i); }); step(l); if (!opt.errors) G.slips += bad.length; Apne.play('bad'); const t = N(bad.length, '{0} wrong mark was cleared.', '{0} wrong marks were cleared.'); Apne.toast(t); say(t); after(); },
    /* the same button takes the next step: the line, the reason, the squares, and filling them */
    hint() { if (!free()) return; const h = G.pend; if (h) return h.level > 2 || h.level === 2 && !h.val.length ? act.apply() : deeper(h.level + 1); if (!left()) return noHint(); const f = H.find(); if (!f) return Apne.toast(T('No line gives a certain step right now.')); G.hints++; G.pend = f; ui.touch(); Apne.play('good'); showHint(); store(); info(); },
    apply() { const h = G.pend; if (!h || !free()) return; const l = []; h.cells.forEach((i, j) => { const v = h.val.length ? h.val[j] : 0; if (G.g[i] !== v && !G.fixed.has(i)) { l.push([i, G.g[i], v]); set(i, v); if (v === 1) V.pop(i); if (three()) collect(i); } }); step(l); G.unsure = null; drop(); Apne.play('good'); after(); },
    guess() { if (!free() || three()) return; if (G.trial !== null) return coach(T(GUESS), guessing()); G.pend = G.lit = null; G.trial = G.g.join(''); G.trialHi = G.hi; G.hi = []; G.re = []; coach(T(GUESS), guessing()); store(); info(); V.paint(); },
    restart() {
      if (!G.on || ui.busy) return; if (G.kind === 'tut') return G.lessons.start(G.key); if (G.kind === 'edit') return G.maker.reset(); if (DAILY && G.phase === 'won') return Apne.toast(T("You have solved today's puzzle. A new one arrives at midnight."));
      ui.ask(`<h2>${T('Restart this puzzle?')}</h2><p>${T(DAILY ? 'All squares are cleared. The clock keeps running and earlier mistakes still count, so the daily result stays fair.' : 'All squares are cleared, and hearts, hints and the clock start again.')}</p>`, [[T('Restart puzzle'), again], [T('Keep playing')]]);
    },
    create() { leave(); }, fill: () => dab1(G.tool === 0 || G.tool === 2 ? 1 : G.tool), cross: () => dab1(2), erase: () => dab1(0), zoomin: () => V.zoom(V.Z * 1.35), zoomout: () => V.zoom(V.Z / 1.35), fit: () => V.fitAll(), read: () => { const c = G.cur || [0, 0]; say(`${H.place(c[0])}: ${V.clue(c[0]).join(', ') || 0}. ${H.place(G.n + c[1])}: ${V.clue(G.n + c[1]).join(', ') || 0}.`); }
  };
  /* one square from the keyboard */
  const dab1 = v => { if (!G.cur || !(free() || G.side && !ui.busy)) return; const i = G.cur[0] * G.n + G.cur[1], l = []; put(i, v && G.g[i] === v ? 0 : v, l); step(l); after(); if (G.cur) speak(); };
  const speak = () => { const [r, c] = G.cur, i = r * G.n + c, v = G.g[i], k = q => `${V.clue(q).join(' ')}${V.ok[q] ? ' ' + T('complete') : ''}`; say(`${H.place(r)}, ${H.place(G.n + c)}: ${T(v === 0 ? 'open' : v === 2 ? 'crossed' : 'filled')}${G.gold?.includes(i) && !G.found(i) ? ', ' + T('golden star') : ''}. ${k(r)}; ${k(G.n + c)}.`); };

  /* ---------- keys ---------- */
  const KEYS = { fill: [' ', 'Fill'], cross: ['x', 'Cross'], erase: ['e', 'Erase'], undo: ['u', 'Undo'], redo: ['y', 'Redo'], hint: ['h', 'Hint'], check: ['c', 'Check'], guess: ['g', 'Guess'], restart: ['r', 'Restart'], create: ['n', 'Back to puzzles'], zoomin: ['+', 'Zoom in'], zoomout: ['-', 'Zoom out'], fit: ['0', 'Fit the board'], read: ['i', 'Read the clues'] }, keyOf = a => opt.keys?.[a] || KEYS[a][0], keyName = k => k === ' ' ? T('Space') : k.length === 1 ? k.toUpperCase() : k;
  const keyHelp = () => { const e = document.getElementById('keys'); if (e) e.innerHTML = [[T('Arrows'), T('Move')], ...Object.keys(KEYS).map(a => [keyName(keyOf(a)), T(KEYS[a][1])]), ['P', T('Pause')], ['M', T('Sound')], ['F', T('Full screen')]].map(([k, l]) => `<span><kbd>${Apne.esc(k)}</kbd>${l}</span>`).join(' '); };
  const keysDialog = () => {
    let wait = null; const d = ui.ask(`<h2>${T('Keyboard shortcuts')}</h2><p class="keymsg" role="status">${T('Choose an action, then press the new key.')}</p><div class="opts"></div>`, [[T('Done')], [T('Use the standard keys'), () => { setOpt('keys', undefined); keyHelp(); keysDialog(); }, 'alt']]), box = d.querySelector('.opts'), draw = () => { box.innerHTML = Object.keys(KEYS).map(a => `<button type="button" class="switch" data-key="${a}" aria-pressed="${wait === a}">${T(KEYS[a][1])}<b>${wait === a ? '…' : Apne.esc(keyName(keyOf(a)))}</b></button>`).join(''); }; draw(); d.classList.add('big');
    box.onclick = e => { const b = e.target.closest('[data-key]'); if (!b) return; wait = b.dataset.key; draw(); box.querySelector(`[data-key="${wait}"]`).focus(); };
    d.onkeydown = e => { if (!wait || ['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') { wait = null; return draw(); } const k = e.key.toLowerCase(), msg = d.querySelector('.keymsg'), other = Object.keys(KEYS).find(a => a !== wait && keyOf(a) === k); if (k.startsWith('arrow') || ['p', 'm', 'f', 'enter'].includes(k) || other) { msg.textContent = T(other ? 'That key is already used for: {0}.' : 'That key cannot be changed.', other ? T(KEYS[other][1]) : ''); return; } setOpt('keys', { ...opt.keys, [wait]: k }); const was = wait; wait = null; draw(); box.querySelector(`[data-key="${was}"]`).focus(); msg.textContent = T('Saved.'); keyHelp(); };
    d.addEventListener('close', () => { d.onkeydown = null; }, { once: true });
  };

  /* ---------- how to play ---------- */
  const howto = () => { const pic = (cells, n = 5) => `<svg viewBox="0 0 ${n * 12 + 2} 14" aria-hidden="true">${[...cells].map((c, i) => `<path d="M${i * 12 + 1} 1h12v12h-12z" fill="${c === '#' ? 'var(--n-acc)' : 'none'}" stroke="currentColor" stroke-opacity=".4"/>${c === 'x' ? `<path d="M${i * 12 + 4} 4l6 6m0-6l-6 6" stroke="currentColor" stroke-width="1.500"/>` : ''}`).join('')}</svg>`;
    ui.ask(`<h2>${T('How to play')}</h2><ul class="rules"><li><b>3 1</b>${pic('###x#')}<span>${T('The numbers are blocks of filled squares, in this order, with at least one gap between them.')}</span></li><li><b>5</b>${pic('#####')}<span>${T('Fill a square that belongs to a block. Mark one that stays empty with a cross. Drag to mark a whole row or column.')}</span></li><li><i class="hh">${HEART}</i><span>${T('With three hearts, a wrong square or cross costs a heart. The first extra life is free.')}</span></li><li><i class="ss">${STAR}</i><span>${T('Golden stars wait in some squares. Settle the square to collect the star. They pay for hints, lives, themes and events.')}</span></li><li><i class="ll">${ico('hint')}</i><span>${T('Every puzzle has three hints. A hint explains a step before it shows it.')}</span></li><li><i class="ll">${ico('zoom')}</i><span>${T('Two fingers zoom and move the board. No puzzle ever needs a guess.')}</span></li></ul>`, [...(DAILY ? [] : [[T('Start the lessons'), () => G.lessons.menu()]]), [T('Close'), null, DAILY ? '' : 'alt']]).classList.add('big'); };

  /* ---------- settings: a sheet from below on a phone, a window on a computer ---------- */
  const put2 = () => { Apne.setPref('look', ui.look); ui.dress(); };
  const settings = () => {
    const sw = (k, on = true) => [() => on ? opt[k] !== false : !!opt[k], () => { setOpt(k, on ? opt[k] === false : !opt[k]); }], redo = () => { if (G.on) dress(); };
    const rows = [[T('Game')], ['Sound', () => Apne.sound, () => { Apne.sound = !Apne.sound; Apne.play('good'); }], ...(Apne.canBuzz ? [['Vibration', () => Apne.buzz, () => { Apne.buzz = !Apne.buzz; Apne.play('good'); }]] : []), ['Automatic crosses', ...sw('auto')], ['Highlight completed lines', ...sw('lines')], ['Show timer', ...sw('timer')], ['Show errors', ...sw('errors', false), 'In Classic, Race and Relaxed: marks a wrong square at once and counts it as a mistake.'], ['Golden stars', ...sw('gold')],
      [T('Board')], ['Dark mode', ...sw('dark', false)], ['High contrast', ...sw('hc', false)], ['Large clue numbers', ...sw('big', false)], ['Left-handed controls', () => !!ui.look.left, () => { ui.look.left = !ui.look.left; put2(); }], ['Reduced motion', ...sw('still', false)], ['Hold for a cross', ...sw('hold', false)], ...(phone && document.fullscreenEnabled ? [['Full screen while playing', ...sw('fs')]] : [])];
    const playing = G.on && !G.side, d = ui.ask(`<div class="grab" aria-hidden="true"></div><h2>${T('Settings')}</h2><div class="opts"></div><h3 id="nth">${T('Theme')}</h3><div class="looks" role="radiogroup" aria-labelledby="nth"></div><h3 id="nlh">${lang === 'hi' ? 'भाषा · Language' : 'Language · भाषा'}</h3><div class="pick two" role="group" aria-labelledby="nlh"><button type="button" data-lang="en" lang="en" aria-pressed="${lang === 'en'}">English</button><button type="button" data-lang="hi" lang="hi" aria-pressed="${lang === 'hi'}">हिन्दी</button></div>`, [[T('Done')]]), box = d.querySelector('.opts'); d.classList.add('big', 'slideup');
    const link = (name, fn, after) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'switch'; b.innerHTML = `${T(name)}${ico('next')}`; b.onclick = () => { ui.close(); fn(); }; after.append(b); };
    const head = document.createElement('div'); head.className = 'opts quick'; d.insertBefore(head, box); if (playing) link('Restart', act.restart, head); link('How to play', howto, head); if (G.on) link('Exit game', leave, head); else link('Keyboard shortcuts', keysDialog, head);
    for (const [name, get, flip, note] of rows) { if (!get) { const h = document.createElement('h3'); h.textContent = name; box.append(h); continue; } const b = document.createElement('button'), show = () => { b.setAttribute('aria-checked', get()); }; b.type = 'button'; b.className = 'switch tog'; b.setAttribute('role', 'switch'); b.innerHTML = `<span>${T(name)}${note ? `<small>${T(note)}</small>` : ''}</span><i aria-hidden="true"></i>`; b.onclick = () => { flip(); show(); V.sheet(); if (name === 'Dark mode') themes(); redo(); }; show(); box.append(b); }
    const grid = d.querySelector('.looks'), has = k => !VW.THEMES[k].star || G.B.un[k] || opt.theme === k, themes = () => {
      grid.innerHTML = Object.entries(VW.THEMES).map(([k, t]) => { const c = VW.colours(t, G.dark(), false); return `<button type="button" role="radio" data-th="${k}" aria-checked="${k === opt.theme}" tabindex="${k === opt.theme ? 0 : -1}"><svg viewBox="0 0 34 34" aria-hidden="true"><path fill="${c.cell}" d="M0 0h34v34H0z"/>${[1, 1, 0, 0, 1, 1, 1, 0, 1].map((v, i) => v ? `<path fill="${c.fill}" d="M${5 + i % 3 * 8} ${5 + Math.floor(i / 3) * 8}h8v8h-8z"/>` : '').join('')}<path stroke="${c.grid}" fill="none" d="M5 5h24v24H5zM13 5v24M21 5v24M5 13h24M5 21h24"/></svg>${T(t.name)}${has(k) ? '' : `<small>${ico('lock')}${CONF.price.theme} ★</small>`}</button>`; }).join('');
      const th = [...grid.children]; th.forEach((b, i) => { b.onclick = () => { const k = b.dataset.th; if (!has(k)) return unlock(k); setOpt('theme', k); ui.dress(); themes(); grid.querySelector(`[data-th="${k}"]`).focus({ preventScroll: true }); redo(); }; b.onkeydown = e => { const m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (m) { e.preventDefault(); th[(i + m + th.length) % th.length].focus(); } }; });
    }; themes();
    const unlock = k => { const c = CONF.price.theme, can = purse() >= c; ui.ask(`<h2>${T(VW.THEMES[k].name)}</h2><p>${T('This extra theme costs {0} golden stars. You have {1}.', c, purse())}</p>`, [...(can ? [[T('Open for {0} golden stars', c), () => { if (pay(c)) { G.B.un[k] = 1; saveBook(); setOpt('theme', k); ui.dress(); redo(); } settings(); }]] : []), [T('Back to settings'), settings, can ? 'alt' : '']]); };
    d.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { if (b.dataset.lang === lang) return; setOpt('lang', b.dataset.lang); flush(); location.reload(); }); d.scrollTop = 0;
  };

  /* ---------- screen ---------- */
  const clock = s => G.side ? '' : G.mode === 'race' ? Apne.time(Math.max(0, lim() - s)) : Apne.time(s), I = (id, icon, name) => ({ id, icon, label: T(name), run: () => act[id]() });
  ui = G.ui = Apne.shell({
    id: 'nonogram', only: DAILY ? 'daily' : undefined, cls: 'nono', color: ['#8054b3', '#452a66'], tr: T, keeps: true, skin: () => { const c = VW.colours(VW.THEMES[opt.theme], false, false); return [c.fill, c.ink]; }, look: settings, info: [], store: () => { if (G.on) flush(); },
    full: () => { if (!G.on) return; if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen?.()?.catch?.(() => {}); },
    time: s => clock(s), tick(s) { if (G.mode === 'race' && G.phase === 'play' && s >= lim()) lose(T('Time is up'), T('So close. The same puzzle is waiting for another try.')); }, onLook() { if (V) { V.sheet(); if (G.on && G.puz) { tools(); V.layout(); } } }, onPause(on) { go(on ? 'pause' : 'play'); },
    tools: [I('undo', 'undo', 'Undo'), I('redo', 'redo', 'Redo'), I('hint', 'hint', 'Hint'), I('check', 'check', 'Check'), I('guess', 'guess', 'Guess')], restart: () => act.restart(), create: null, keys: [],
    onKey(e, k) {
      if (!G.on) return false; const d = { arrowleft: [0, -1], arrowright: [0, 1], arrowup: [-1, 0], arrowdown: [1, 0] }[k], n = G.n; if (d) { if (e.target.closest?.('.shell button')) e.target.blur(); if (G.over) return false; G.cur = G.cur ? [(G.cur[0] + d[0] + n) % n, (G.cur[1] + d[1] + n) % n] : [0, 0]; G.showCur = true; V.show(); speak(); return true; }
      if (k === 'escape') { leave(); return true; } const a = Object.keys(KEYS).find(a => keyOf(a) === k || a === 'zoomin' && k === '=' && !opt.keys?.zoomin); if (!a) return ['r', 'n'].includes(k); if (['fill', 'cross', 'erase'].includes(a) && (e.target.closest('button,a') || !G.cur)) { if (a === 'fill') return false; if (a === 'cross' || !three()) setTool({ cross: 2, erase: 0 }[a]); return true; } if (e.repeat && !['undo', 'redo'].includes(a)) return true; act[a](); return true;
    },
    puzzle: () => G.kind === 'own' ? '' : (G.kind === 'day' ? G.gen === 1 ? 'd-' : 'a-' : G.kind === 'week' ? 'w-' : G.kind === 'picture' ? 'p-' : G.n + '-') + G.key + (ST.KINDS.includes(G.kind) && G.gen === 2 && R.moved(G.kind, G.key) ? '-2' : ''),
    deal(c, v) { const m = /^(5|10|15|20|25|30)-(\d{1,5})(-2)?$/.exec(c), a = /^([pdaw])-([a-z0-9-]+)$/.exec(c); if (m) { const k = m[1], l = +m[2]; return k === v && begin(k, l, { again: true, gen: m[3] ? 2 : R.moved(k, l) ? 1 : 2 }); } if (!a) return false; if (a[1] === 'p') return v === 'picture' && begin('picture', a[2], { again: true }); if (a[1] === 'w') return v === '15' && begin('week', a[2], { again: true }); if (a[1] === 'd') { const p = isDay(a[2]) && get('day', a[2], 1); return !!p && String(p.n) === v && begin('day', a[2], { again: true, gen: 1 }); } if (!isDay(a[2])) return false; openDay(a[2]); return true; },
    dare: lang === 'en' ? null : (L, p) => !L ? T('I am playing Nonogram on Apne Games. It is free and opens in the browser. Can you beat me?') : DAILY ? T("I solved today's Nonogram in {0}. You get the same puzzle. Can you beat my time?", Apne.time(L.t)) : T('I scored {0} in Nonogram on Apne Games. You get the same puzzle. Can you beat me?', L.s.toLocaleString('en-IN'))
  });
  /* the bright pieces wait until the picture is there */
  const cheer = ui.cheer; ui.cheer = () => {};
  const B1 = (a, icon, name, x = '') => `<button type="button" data-a="${a}"${x}>${ico(icon)}<span>${T(name)}</span></button>`;
  ui.root.querySelector('.bar').innerHTML = `<div class="nh"><button type="button" data-x="back" aria-label="${T('Back')}">${ico('back')}</button><div class="ttl"><b data-t="name"></b><span data-t="sub"></span></div><button type="button" data-a="look" aria-label="${T('Settings')}">${ico('gear')}</button></div><div class="nst"><span class="hearts" role="img"></span><span class="tm">${T('Time')} <b data-t="time"></b></span><span class="gst" role="img">${STAR}<b data-t="gold"></b></span></div><div class="prog" role="progressbar" aria-label="${T('Progress')}" aria-valuemin="0" aria-valuemax="100"></div>`;
  ui.board.innerHTML = `<div class="area"><canvas role="application" tabindex="0" aria-roledescription="${T('Nonogram board')}" aria-label="${T('Nonogram grid. Move with the arrow keys. The clues of a line are read with the key I.')}"></canvas></div><div class="coach" role="group" aria-label="${T('Note')}" hidden></div><p class="sr" role="status"></p>`;
  ui.root.querySelector('.tools').innerHTML = `<div class="more" hidden>${B1('redo', 'redo', 'Redo')}<button type="button" class="era" data-m="0">${ico('erase')}<span>${T('Erase')}</span></button>${B1('guess', 'guess', 'Guess')}${B1('check', 'check', 'Check')}<button type="button" data-z="-1">${ico('out')}<span>${T('Zoom out')}</span></button><button type="button" data-z="1">${ico('add')}<span>${T('Zoom in')}</span></button><button type="button" data-z="0">${ico('fit')}<span>${T('Fit')}</span></button>${B1('pause', 'pause', 'Pause')}</div><div class="main">${B1('undo', 'undo', 'Undo')}<div class="seg" role="group" aria-label="${T('What a tap does')}"></div><button type="button" data-a="hint">${ico('hint')}<span>${T('Hint')}</span> <em></em></button><button type="button" data-x="more" aria-expanded="false">${ico('more')}<span>${T('More')}</span></button></div>`;
  V = G.V = VW.make(G); const area = $('.area'), cv = area.querySelector('canvas'); V.mount(area, cv); H = window.ApneNonogramHints(G); let st = null, two = null, drag = null; V.sheet(); keyHelp();
  Object.assign(G, { get, own, hex, unhex, begin, open, openDay, again, coach, say, dress, info, tools, setTool, setOpt, store, flush, shutRound: () => { bank(); flush(); }, go, clean, place, nice, MONTHS, NOW, NM, ago, isDay, title, diff, cardOf, spot, starsHTML, set, marks, settings, howto, free, step, write, enter, leave, shut, resume, purse, pay, saveBook, lastMeta, lives, left, STAR, HEART, more });
  ui.root.addEventListener('click', e => { const m = e.target.closest('[data-m]'), z = e.target.closest('[data-z]'), x = e.target.closest('[data-x]')?.dataset.x; if (m) setTool(+m.dataset.m); if (z) { const d = +z.dataset.z; d ? V.zoom(d > 0 ? V.Z * 1.4 : V.Z / 1.4) : V.fitAll(); } if (x === 'back') G.kind === 'edit' && G.phase === 'edit' ? G.maker.leave() : leave(); if (x === 'more') more(); });

  /* ---------- fingers and mouse ----------
     The first square decides what a stroke does, and the stroke stays in one row or column. Two fingers zoom and move the board.
     A touch waits a blink before it counts, so that the first finger of a zoom leaves no mark and costs no heart. */
  const on = new Map(), crossed = i => !G.g[i] && G.auto() && G.kind !== 'edit' && (V.ok[Math.floor(i / G.n)] || V.ok[G.n + i % G.n]); let pushing = 0, told = false;
  const dab = p => { const i = p[0] * G.n + p[1]; if (!st || G.g[i] === st.set || st.seen.has(i) || G.fixed.has(i) || (st.any ? false : G.g[i] !== st.from) || st.seen.size && st.skip.has(i)) return; st.seen.add(i); if (!put(i, st.set, st.list)) lift(); };
  const live = () => { if (!st || st.live) return; clearTimeout(st.wait); st.live = true; dab(st.a); };
  const lift = () => { if (!st) return; const s = st; clearTimeout(s.wait); st = null; V.ring = null; step(s.list); if (s.seen.size) after(); else V.paint(); };
  /* with hearts a settled square is not taken back: a stroke that starts on one goes on filling the open squares */
  const aim = v => { const old = G.g[st.a[0] * G.n + st.a[1]]; if (three() && old) { st.set = v; st.from = 0; st.any = false; return; } st.set = old === v ? 0 : v; st.from = old; st.any = v === 0; };
  /* the stroke goes on to the square under this point */
  const track = (X, Y) => { let p = st && V.at(X, Y); if (!p) return; const a = st.a; if (!st.axis && (p[0] !== a[0] || p[1] !== a[1])) { st.axis = Math.abs(p[1] - a[1]) >= Math.abs(p[0] - a[0]) ? 'r' : 'c'; live(); if (!st) return; } if (!st.axis) return; p = st.axis === 'r' ? [a[0], p[1]] : [p[0], a[1]];
    const q = st.last, steps = Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])); if (!steps) return; for (let i = 1; i <= steps && st; i++) dab([q[0] + Math.sign(p[0] - q[0]) * i, q[1] + Math.sign(p[1] - q[1]) * i]); if (!st) return; st.last = p; G.cur = p; V.ring = [p[0], p[1], Math.max(Math.abs(p[0] - a[0]), Math.abs(p[1] - a[1])) + 1]; V.paint(); };
  /* at the edge of a zoomed board the board moves along */
  const push = () => { pushing = 0; if (!st?.axis) return; const e = V.edge(...st.at); if (!e) return; V.pan(st.axis === 'r' ? e[0] : 0, st.axis === 'c' ? e[1] : 0); track(...st.at); if (st) pushing = requestAnimationFrame(push); };
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    if (ui.busy || !(G.phase === 'play' || G.side) || three() && !lives()) return; on.set(e.pointerId, [e.clientX, e.clientY]);
    if (on.size === 2) { if (st) { clearTimeout(st.wait); for (const [i, old] of st.list) set(i, old); st = null; V.ring = null; } drag = null; const [a, b] = [...on.values()]; two = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: V.Z, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; V.paint(); return; }
    if (st || on.size > 2) return; const p = V.at(e.clientX, e.clientY); if (!p || e.button === 1) { if (V.Z > 1) drag = [e.clientX, e.clientY]; return; } e.preventDefault(); cv.classList.add('ptr'); cv.focus({ preventScroll: true }); G.unsure = null; const slow = e.pointerType === 'touch', v = e.button === 2 ? G.kind === 'edit' ? 0 : 2 : G.tool;
    /* squares too small for a finger: the first tap comes closer and marks nothing */
    if (slow && V.tiny && G.n > 10) { const r = cv.getBoundingClientRect(); V.zoom(26 / V.S, e.clientX - r.left, e.clientY - r.top); if (!told) { told = true; Apne.toast(T('The squares were too small for a finger, so the board came closer.')); } return; }
    st = { id: e.pointerId, a: p, axis: null, last: p, at: [e.clientX, e.clientY], seen: new Set(), list: [], live: false, skip: new Set(range(G.n * G.n).filter(crossed)) }; aim(v); G.showCur = false; G.cur = p; V.paint(); if (!slow) return live();
    st.wait = opt.hold && v && v !== 2 && G.kind !== 'edit' ? setTimeout(() => { if (st && !st.live) { aim(2); try { if (Apne.buzz && Apne.canBuzz) navigator.vibrate(15); } catch {} live(); } }, 380) : opt.hold ? 0 : setTimeout(live, 70);
  });
  addEventListener('pointermove', e => {
    if (on.has(e.pointerId)) on.set(e.pointerId, [e.clientX, e.clientY]);
    if (two && on.size >= 2) { const [a, b] = [...on.values()], r = cv.getBoundingClientRect(), d = Math.hypot(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; V.zoom(two.z * d / two.d, x - r.left, y - r.top); if (V.Z > 1) V.pan(x - two.x, y - two.y); two.x = x; two.y = y; return; }
    if (drag && on.has(e.pointerId)) { V.pan(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; return; }
    if (!st || e.pointerId !== st.id) return; st.at = [e.clientX, e.clientY]; track(e.clientX, e.clientY); if (st?.axis && !pushing) pushing = requestAnimationFrame(push);
  });
  const up = (e, stop) => { on.delete(e.pointerId); drag = null; if (on.size < 2) two = null; if (!st || e.pointerId !== st.id) return; if (stop && !st.live) { clearTimeout(st.wait); st = null; V.paint(); return; } live(); lift(); };
  addEventListener('pointerup', e => up(e)); addEventListener('pointercancel', e => up(e, true));
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); if (e.shiftKey && V.Z > 1) V.pan(-(e.deltaX || e.deltaY), 0); else if (e.deltaX && V.Z > 1) V.pan(-e.deltaX, -e.deltaY); else V.zoom(V.Z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || st || two || G.over) return; const p = V.at(e.clientX, e.clientY), k = p?.join(); if (k === G.cur?.join() || G.showCur && !p) return; G.cur = p; G.showCur = false; V.paint(); });
  cv.addEventListener('pointerleave', () => { if (!st && !G.showCur && G.cur) { G.cur = null; V.paint(); } });
  addEventListener('keydown', () => cv.classList.remove('ptr'), true);
  addEventListener('keydown', e => { if (G.on && (e.ctrlKey || e.metaKey) && !e.altKey && !ui.busy && !/INPUT|TEXTAREA/.test(e.target.tagName) && ['z', 'y'].includes(e.key.toLowerCase())) { e.preventDefault(); act[e.key.toLowerCase() === 'y' || e.shiftKey ? 'redo' : 'undo'](); } });

  /* ---------- the card on the page of the daily puzzle ---------- */
  function today() {
    if (!home) return; const done = Apne.daily('nonogram')[P.today], r = Apne.peek(KEY)?.data?.s, run = r?.day === P.today && r.run && /[12]/.test(r.run.g) ? r.run : null, s = Apne.streak(P.today), lost = run?.s === 'l';
    home.innerHTML = `<div class="hero"><div><h2>${T(done ? 'Solved for today' : run ? 'Your puzzle is waiting' : "Today's picture is hidden")}</h2><p>${done ? T('A new puzzle arrives at midnight, India time.') : lost ? T('This round was lost. The picture stays hidden until you solve it.') : run ? `${T('{0}% filled', run.p)}, ${Apne.time(run.m.secs)}` : T('One 10×10 puzzle, the same for everybody.')}</p><p class="soft">${N(s.now, 'Streak: {0} day', 'Streak: {0} days')}. ${N(s.best, 'Longest: {0} day', 'Longest: {0} days')}.</p><button type="button" class="btn go">${T(done ? 'See the picture' : run ? 'Continue' : 'Play')}</button></div></div><div class="links"><button type="button" class="btn alt small" data-h="how">${T('How to play')}</button><button type="button" class="btn alt small" data-h="set">${T('Settings')}</button><a class="btn alt small" href="/games/nonogram#go=days">${T('Calendar')}</a></div>`;
    home.querySelector('.go').onclick = () => begin('daily', P.today); home.querySelector('[data-h=how]').onclick = howto; home.querySelector('[data-h=set]').onclick = settings;
  }

  /* ---------- start ---------- */
  /* If the save cannot be read any more, the copy of the last visit takes its place. It belongs to one player only. */
  const rescueSave = () => { try { const raw = localStorage.getItem('apne.save.nonogram'); if (!raw) return null; try { if (JSON.parse(raw)?.data?.s) return null; if (JSON.parse(raw)?.data === null) return null; } catch {} const b = Apne.pref('nonobak', null); if (b?.owner === Apne.owner && b.s) { Apne.toast(T('Your saved progress was damaged, so the copy of your last visit is used.')); return b.s; } } catch {} return null; };
  /* a finished round of the earlier colour levels cannot be checked any more, so it counts as it was saved */
  const wonBefore = (k, x, g) => { if (k === 'color') return true; const p = get(k, k === 'picture' || k === 'day' || k === 'own' ? x : +x, 1); return !!p && p.sol.every((v, i) => +(filled(+g[i]) > 0) === v); };
  Apne.ready.then(async () => {
    try { await document.fonts.load('700 20px "Bricolage Grotesque"'); } catch {}
    const raw = DAILY ? Apne.peek('nonogram')?.data?.s : Apne.load('nonogram') || rescueSave(), first = !raw; let hist = []; try { hist = JSON.parse(localStorage.getItem('apne.hist'))?.nonogram?.r; } catch {}
    try { G.B = ST.upgrade(raw, wonBefore, hist); } catch { G.B = ST.tidy({ ...raw, runs: {} }); } const isNew = raw && raw.sv !== ST.VERSION; ST.reset(G.B); if (VW.THEMES[opt.theme].star) G.B.un[opt.theme] = 1; if (!DAILY) { ST.award(G.B, isNew || first); if (raw) { const { runs, ...small } = G.B; Apne.setPref('nonobak', { owner: Apne.owner, s: { ...small, runs: Object.fromEntries(Object.entries(runs).map(([k, r]) => [k, { ...r, hi: [], re: [] }])) } }); } book0 = raw ? lastMeta() : 0; }
    const back = location.hash === '#play', linked = /^#(c|p|go)=/.test(location.hash);
    if (DAILY) {
      Apne.load(KEY); const s = Apne.peek(KEY)?.data, v = s?.s, day = v?.day || s?.day, r = v?.run ? ST.okRun('d-' + day, v.run) : v?.g ? ST.okRun('d-' + day, ST.oldRun(v).run) : null; if (r) r.v = 2;
      /* an unfinished puzzle of an earlier day moves to the calendar, where it can be finished */
      if (r && day !== P.today && ST.realDay(day) && !s.over && /[12]/.test(r.g) && !G.B.done['d-' + day]) { G.B.runs['d-' + day] = { ...r, s: 'p' }; saveBook(); }
      delete G.B.runs['d-' + P.today]; if (r && day === P.today) G.B.runs['d-' + P.today] = r; today(); const again0 = begin; if (back) { begin('daily', P.today); }
    } else { G.hub.init(); if (back) { if (!resume()) history.replaceState(null, '', location.pathname + location.search); } else if (location.hash.startsWith('#go=')) G.hub.link(); }
    new ResizeObserver(() => { if (G.on) V.layout(); }).observe(area); ui.record(); if (!DAILY && G.maker.visitor()) return; ui.invited(); if (DAILY || linked || back) return;
    if (G.B.news < 4) { G.B.news = 4; if (!first) { saveBook(); G.hub.tell(); } }
  });
  G.lessons = window.ApneNonogramLessons?.(G); G.maker = window.ApneNonogramMaker?.(G); G.hub = window.ApneNonogramHub?.(G);
});
