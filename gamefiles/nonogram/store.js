/* Nonogram for Apne Games: what is kept. Every puzzle has its own saved round, and next to them there are the finished puzzles, the numbers for the statistics, the goals and the achievements.
   All of it is one save of Apne.save, so an account keeps it on every device. No screen code in this file.

   A round: { v generator, n size, g squares, md mode, s 'p' playing | 'l' lost, m clock and result state of the frame, sl mistakes, h hints, ex extra heart used, w wrong squares,
              hi undo steps, re redo steps, tr { g, hi } while guessing, c chosen colour, p percent, t last change }
   An undo step is a text of four signs for each square: place (2 signs, base 36), old value, new value. */
(() => {
  'use strict';
  const VERSION = 3, KINDS = ['5', '10', '15', '20', '25', 'color'], MAXRUNS = 80, ROOM = 150000, R = window.ApneNonogramRules;
  const count = kind => window.ApneNonogramLevels?.[kind]?.d.length || 1000;
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, whole = (x, max = 1e9) => Number.isInteger(x) && x >= 0 && x <= max ? x : 0, isDate = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);
  const fresh = () => ({ sv: VERSION, levels: Object.fromEntries(KINDS.map(k => [k, 1])), stars: {}, album: {}, pieces: {}, days: {}, gold: {}, ev: {}, mine: [], seen: false, play: 'classic', view: '5', news: 0, runs: {}, done: {}, old: {}, cur: '', st: { lost: 0, hints: 0, slips: 0, perfect: 0, days: {}, diff: [0, 0, 0, 0, 0, 0], modes: {} }, ach: {}, mis: { d: '', w: '', dd: {}, ww: {}, n: 0 }, les: 0, del: {} });

  /* ---------- names of puzzles ---------- */
  const idOf = (kind, key) => ({ color: 'c-', picture: 'p-', day: 'd-', week: 'w-', own: 'o-' }[kind] || kind + '-') + key;
  const parse = id => { const m = /^(5|10|15|20|25|c|p|d|w|o)-(.+)$/su.exec(id); if (!m) return null; const k = { c: 'color', p: 'picture', d: 'day', w: 'week', o: 'own' }[m[1]] || m[1]; if (KINDS.includes(k)) return /^[1-9]\d{0,4}$/.test(m[2]) ? [k, +m[2]] : null; return [k, m[2]]; };

  /* ---------- undo ---------- */
  const step = list => list.map(([i, a, b]) => i.toString(36).padStart(2, '0') + a + b).join(''), read = s => s.match(/.{4}/g)?.map(x => [parseInt(x.slice(0, 2), 36), +x[2], +x[3]]) || [];
  const between = (a, b) => step([...a].flatMap((v, i) => v === b[i] ? [] : [[i, v, b[i]]]));
  const okSteps = (l, cells) => Array.isArray(l) ? l.filter(s => typeof s === 'string' && s.length % 4 === 0 && s.length <= cells * 4 && /^([0-9a-z]{2}[0-4]{2})+$/.test(s) && read(s).every(x => x[0] < cells)).slice(-200) : [];

  /* ---------- checking what comes from outside: a broken or changed save must not stop the game ---------- */
  const okRun = (id, r) => {
    r = obj(r); const p = parse(id), n = r.n; if (!p || ![5, 10, 15, 20, 25].includes(n) || KINDS.includes(p[0]) && n !== (p[0] === 'color' ? 10 : +p[0]) || typeof r.g !== 'string' || r.g.length !== n * n || !/^[0-4]+$/.test(r.g)) return null; const cells = n * n, tr = obj(r.tr), m = obj(r.m);
    return { v: r.v === 1 ? 1 : 2, n, g: r.g, md: ['classic', 'race', 'three', 'calm'].includes(r.md) ? r.md : 'classic', s: r.s === 'l' ? 'l' : 'p', m: { secs: whole(m.secs, 864000), variant: typeof m.variant === 'string' ? m.variant.slice(0, 10) : '', started: !!m.started, ended: !!m.ended, ...(m.vs && typeof m.vs === 'object' ? { vs: m.vs } : {}) }, sl: whole(r.sl, 9999), h: whole(r.h, 9999), ex: r.ex ? 1 : 0, w: Array.isArray(r.w) ? r.w.filter(i => Number.isInteger(i) && i >= 0 && i < cells) : [], hi: okSteps(r.hi, cells), re: okSteps(r.re, cells), tr: typeof tr.g === 'string' && tr.g.length === cells && /^[0-4]+$/.test(tr.g) ? { g: tr.g, hi: okSteps(tr.hi, cells) } : null, c: [1, 2, 3, 4, 5].includes(r.c) ? r.c : 1, p: Math.min(100, whole(Math.round(r.p || 0))), t: whole(r.t, 9e15), ...(r.cl && typeof r.cl === 'object' ? { cl: r.cl } : {}) };
  };
  const digits = (o, keys, max) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => keys(k) && Number.isInteger(v) && v > 0).map(([k, v]) => [k, Math.min(max, v)]));
  const tidy = v => {
    v = obj(v); const b = fresh(), st = obj(v.st), mis = obj(v.mis);
    for (const k of KINDS) { b.levels[k] = Math.min(count(k) + 1, Math.max(1, whole(obj(v.levels)[k], 99999))); const s = obj(v.stars)[k]; if (typeof s === 'string') b.stars[k] = s.replace(/[^0-3]/g, '0').slice(0, count(k)); }
    b.album = digits(v.album, k => /^[a-z]+$/.test(k), 3); b.pieces = digits(v.pieces, k => /^[a-z]+$/.test(k), 3); b.days = digits(v.days, isDate, 3);
    b.gold = Object.fromEntries(Object.entries(obj(v.gold)).filter(([k, x]) => /^[a-z]+$/.test(k) && /^\d{4}-\d\d$/.test(x))); if (Array.isArray(v.ev?.l) && typeof v.ev.m === 'string') b.ev = { m: v.ev.m, l: v.ev.l.filter(x => typeof x === 'string').slice(0, 9) };
    b.mine = (Array.isArray(v.mine) ? v.mine : []).filter(m => Array.isArray(m) && [5, 10, 15, 20].includes(m[0]) && typeof m[1] === 'string' && m[1].length === Math.ceil(m[0] ** 2 / 4) && /^[0-9a-f]+$/.test(m[1])).map(m => [m[0], m[1], String(m[2] ?? '').slice(0, 24), m[3] ? 1 : 0]).slice(0, 40);
    b.del = Object.fromEntries(Object.entries(obj(v.del)).filter(([k, x]) => /^\d{1,2}[0-9a-f]+$/.test(k) && x === 1).slice(-40)); b.seen = v.seen !== false; b.play = ['classic', 'race', 'three', 'calm'].includes(v.play) ? v.play : 'classic'; b.view = typeof v.view === 'string' ? v.view : '5'; b.news = v.news === true ? 1 : whole(v.news, 99); b.les = whole(v.les, 99); b.cur = typeof v.cur === 'string' ? v.cur : '';
    b.old = Object.fromEntries(Object.entries(obj(v.old)).filter(([k, x]) => KINDS.includes(k) && Number.isInteger(x)));
    for (const [id, r] of Object.entries(obj(v.runs))) { const x = okRun(id, r); if (x) b.runs[id] = x; }
    for (const [id, d] of Object.entries(obj(v.done))) if (parse(id) && Array.isArray(d)) b.done[id] = [Math.min(3, whole(d[0])), whole(d[1], 864000), isDate(d[2]) ? d[2] : '', whole(d[3], 99999) || 1, whole(d[4], 9e15)];
    for (const k of ['lost', 'hints', 'slips', 'perfect']) b.st[k] = whole(st[k]); if (Array.isArray(st.diff)) b.st.diff = b.st.diff.map((_, i) => whole(st.diff[i])); b.st.modes = digits(st.modes, k => ['classic', 'race', 'three', 'calm'].includes(k), 1e9);
    for (const [d, x] of Object.entries(obj(st.days))) if (isDate(d) && Array.isArray(x)) b.st.days[d] = [whole(x[0]), whole(x[1])]; for (const [k, d] of Object.entries(obj(v.ach))) if (/^[a-z0-9]{2,20}$/.test(k)) b.ach[k] = isDate(d) ? d : '';
    b.mis = { d: isDate(mis.d) ? mis.d : '', w: isDate(mis.w) ? mis.w : '', dd: digits(mis.dd, k => /^\w+$/.test(k), 9999), ww: digits(mis.ww, k => /^\w+$/.test(k), 9999), n: whole(mis.n) };
    return b;
  };

  /* ---------- saves of the earlier versions ---------- */
  const variantOf = (k, n) => k === 'day' ? String(n) : k;
  /* one saved round of the old kind: the squares after every move, and one flag for won and lost */
  const oldRun = (v, right) => {
    if (typeof v?.g !== 'string') return null; const g = v.g, past = Array.isArray(v.past) ? v.past.filter(x => typeof x === 'string' && x.length === g.length) : [], hi = past.map((x, i) => between(x, past[i + 1] ?? g)).filter(Boolean), won = v.over && right?.(g);
    return { won, run: { v: 1, n: v.n, g, md: v.play || 'classic', s: v.over ? 'l' : 'p', m: v.m || {}, sl: v.slips || 0, h: v.hints || 0, ex: v.extra ? 1 : 0, w: v.wrong || [], hi: typeof v.trial === 'string' ? hi : hi, re: [], tr: typeof v.trial === 'string' ? { g: v.trial, hi: [] } : null, c: 1, p: 0, t: Date.now() } };
  };
  const upgrade = (v, right, hist) => {
    if (!v) return fresh(); if (v.sv >= VERSION) return tidy(v);
    const b = tidy({ ...v, runs: {}, sv: VERSION, news: 0 }); for (const k of KINDS) if (b.levels[k] > 1) b.old[k] = b.levels[k];
    const k = v.kind || String(v.n), key = v.level, id = key === undefined || key === null ? '' : idOf(k, key), x = id && k !== 'daily' && oldRun(v, g => right(k, key, g)); if (x) { const r = okRun(id, x.run); if (r && !x.won && r.g.match(/[1-4]/)) b.runs[id] = r; if (r) b.cur = id; }
    /* the frame keeps the last rounds with their day: real numbers for the activity chart */
    for (const r of Array.isArray(hist) ? hist : []) if (Array.isArray(r) && r[3] && isDate(r[4])) { const d = b.st.days[r[4]] ||= [0, 0]; d[0]++; d[1] += whole(r[1]); }
    return b;
  };

  /* ---------- two copies of one save become one: another tab, or another device ---------- */
  const best = (a, b) => { const r = { ...a }; for (const k in b) r[k] = Math.max(r[k] || 0, b[k]); return r; };
  const merge = (a, b) => {
    const r = { ...b }; r.levels = best(a.levels, b.levels); r.stars = {}; for (const k of KINDS) { const x = a.stars[k] || '', y = b.stars[k] || ''; if (x || y) r.stars[k] = Array.from({ length: Math.max(x.length, y.length) }, (_, i) => Math.max(+x[i] || 0, +y[i] || 0)).join(''); }
    for (const k of ['album', 'pieces', 'days']) r[k] = best(a[k], b[k]); r.gold = { ...a.gold, ...b.gold }; r.old = best(a.old, b.old); if (a.ev.m && (!b.ev.m || a.ev.m > b.ev.m)) r.ev = a.ev; else if (a.ev.m && a.ev.m === b.ev.m) r.ev = { m: a.ev.m, l: [...new Set([...a.ev.l, ...b.ev.l])] };
    r.done = { ...a.done }; for (const id in b.done) { const x = a.done[id], y = b.done[id]; r.done[id] = x ? [Math.max(x[0], y[0]), x[1] && y[1] ? Math.min(x[1], y[1]) : x[1] || y[1], [x[2], y[2]].filter(Boolean).sort()[0] || '', Math.max(x[3], y[3]), Math.max(x[4] || 0, y[4] || 0)] : y; }
    r.runs = { ...a.runs }; for (const id in b.runs) if (!(r.runs[id]?.t > b.runs[id].t)) r.runs[id] = b.runs[id]; for (const id in r.runs) { const d = r.done[id]; if (d && d[4] > r.runs[id].t) delete r.runs[id]; }
    r.st = { days: { ...a.st.days }, diff: b.st.diff.map((v, i) => Math.max(v, a.st.diff[i])), modes: best(a.st.modes, b.st.modes) }; for (const k of ['lost', 'hints', 'slips', 'perfect']) r.st[k] = Math.max(a.st[k], b.st[k]); for (const d in b.st.days) { const x = r.st.days[d], y = b.st.days[d]; r.st.days[d] = x ? [Math.max(x[0], y[0]), Math.max(x[1], y[1])] : y; }
    r.ach = { ...b.ach }; for (const k in a.ach) r.ach[k] = k in r.ach && r.ach[k] < a.ach[k] ? r.ach[k] : a.ach[k]; const A = a.mis, B = b.mis; r.mis = { d: A.d > B.d ? A.d : B.d, w: A.w > B.w ? A.w : B.w, dd: A.d === B.d ? best(A.dd, B.dd) : A.d > B.d ? A.dd : B.dd, ww: A.w === B.w ? best(A.ww, B.ww) : A.w > B.w ? A.ww : B.ww, n: Math.max(A.n, B.n) };
    r.del = { ...a.del, ...b.del }; const seen = new Set(); r.mine = [...b.mine, ...a.mine].filter(m => { const k = m[0] + m[1]; return !r.del[k] && !seen.has(k) && seen.add(k); }).slice(0, 40); r.seen = a.seen || b.seen; r.les = Math.max(a.les, b.les); r.news = Math.max(a.news, b.news); return r;
  };

  /* ---------- keeping it small ---------- */
  /* The oldest rounds give up their undo steps first, then the oldest rounds themselves go. The numbers and the finished puzzles are never touched. */
  const slim = (b, room = ROOM) => {
    const l = Object.entries(b.runs).sort((x, y) => y[1].t - x[1].t); for (const [id] of l.slice(MAXRUNS)) delete b.runs[id]; const size = () => JSON.stringify(b).length; if (size() <= room) return b;
    const keep = l.slice(0, MAXRUNS).reverse().filter(x => x[0] !== b.cur); for (const [, r] of keep) { r.hi = []; r.re = []; if (size() <= room) return b; } for (const [id] of keep) { delete b.runs[id]; if (size() <= room) return b; } return b;
  };

  /* ---------- progress ---------- */
  const star = (b, k, l) => +(b.stars[k] || '')[l - 1] || 0, solved = (b, k, l) => l < b.levels[k] || star(b, k, l) > 0;
  const total = b => Object.values(b.stars).join('').split('').reduce((a, c) => a + +c, 0) + [b.album, b.pieces, b.days].flatMap(o => Object.values(o)).reduce((a, x) => a + x, 0);
  /* a level can be opened when everything before it is solved, or when it is one of the next three of its difficulty */
  const open = (b, k, l) => { if (l <= b.levels[k] || solved(b, k, l)) return true; const d = window.ApneNonogramLevels?.[k]?.d; if (!d) return false; let free = 0; for (let i = b.levels[k]; i <= l; i++) if (d[i - 1] === d[l - 1] && !solved(b, k, i)) { if (i === l) return true; if (++free >= 3) return false; } return false; };
  const status = (b, k, l) => { const r = b.runs[idOf(k, l)]; return r && r.s === 'p' && r.p >= 0 && /[1-4]/.test(r.g) ? 'run' : solved(b, k, l) ? star(b, k, l) === 3 ? 'best' : 'done' : open(b, k, l) ? 'open' : 'lock'; };
  const pass = (b, k, l, got) => { const a = (b.stars[k] || '').padEnd(l, '0').split(''); a[l - 1] = String(Math.max(got, +a[l - 1] || 0)); b.stars[k] = a.join(''); while (b.levels[k] <= count(k) && (b.levels[k] === l || star(b, k, b.levels[k]))) b.levels[k]++; };
  /* the next level that is not solved yet */
  const next = (b, k, from = 0) => { for (let l = Math.max(1, from + 1); l <= count(k); l++) if (!solved(b, k, l) && open(b, k, l)) return l; return Math.min(b.levels[k], count(k)); };

  /* ---------- days and weeks: midnight in India for everybody ---------- */
  const clock = () => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch { return ''; } };
  /* the day the page was made, or a later one when the page stayed open or comes from the offline copy */
  const today = () => { const p = window.APNE?.now || window.APNE?.today || '', c = clock(); return /^\d{4}-\d\d-\d\d$/.test(c) && c > p ? c : p; };
  const shift = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const monday = d => shift(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7)), realDay = d => isDate(d) && !isNaN(new Date(d + 'T12:00:00Z')) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d;

  /* ---------- goals: a few small aims for the day and for the week ---------- */
  const wanted = d => 1 + [...d].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % 3; /* Easy, Medium or Hard */
  const DAY = [['one', 1], ['clean', 1], ['pure', 1], ['level', 1], ['daily', 1]], WEEK = [['many', 10], ['hard', 3], ['pure', 5], ['color', 3], ['card', 9]];
  const reset = b => { const d = today(), w = monday(d), m = b.mis; if (m.d !== d) { m.d = d; m.dd = {}; } if (m.w !== w) { m.w = w; m.ww = {}; } return m; };
  /* one solved puzzle moves the goals. Returns the goals that are reached now; each one counts once a day or week. */
  const reach = (b, e) => {
    const m = reset(b), out = [], add = (box, list, k, yes) => { if (!yes) return; const need = list.find(x => x[0] === k)[1], was = box[k] || 0; if (was >= need) return; box[k] = was + 1; if (was + 1 >= need) { m.n++; out.push((list === DAY ? 'd' : 'w') + k); } };
    const pure = !e.hints; add(m.dd, DAY, 'one', true); add(m.dd, DAY, 'clean', !e.slips); add(m.dd, DAY, 'pure', pure); add(m.dd, DAY, 'level', e.diff === wanted(m.d)); add(m.dd, DAY, 'daily', e.kind === 'daily');
    add(m.ww, WEEK, 'many', true); add(m.ww, WEEK, 'hard', e.diff >= 3); add(m.ww, WEEK, 'pure', pure); add(m.ww, WEEK, 'color', e.color); add(m.ww, WEEK, 'card', e.piece); return out;
  };
  /* a puzzle was solved: records, numbers and goals in one place, once for each round */
  const won = (b, id, e) => {
    const d = today(), x = b.done[id], first = !x && !e.again; b.done[id] = x ? [Math.max(x[0], e.stars), x[1] && e.secs ? Math.min(x[1], e.secs) : x[1] || e.secs, x[2] || d, x[3] + 1, Date.now()] : [e.stars, e.secs, d, 1, Date.now()]; delete b.runs[id];
    const y = b.st.days[d] ||= [0, 0]; y[0]++; y[1] += e.secs; const keep = Object.keys(b.st.days).sort(); if (keep.length > 800) delete b.st.days[keep[0]];
    b.st.modes[e.mode] = (b.st.modes[e.mode] || 0) + 1; b.st.hints += e.hints; b.st.slips += e.slips; if (!first) return { first, goals: [] };
    /* solving the same puzzle again earns nothing new */
    b.st.diff[e.diff]++; if (!e.hints && !e.slips) b.st.perfect++; return { first, goals: reach(b, e) };
  };
  const lost = (b, e) => { b.st.lost++; b.st.hints += e.hints; b.st.slips += e.slips; const y = b.st.days[today()] ||= [0, 0]; y[1] += e.secs; };

  /* ---------- achievements: [id, name, what to do, how far, needed] ---------- */
  const X = window.ApneNonogramArt?.cards || [];
  /* different puzzles that were solved, however often */
  const unique = b => KINDS.reduce((a, k) => a + solvedIn(b, k), 0) + Object.keys(b.album).length + Object.keys(b.pieces).length + new Set([...Object.keys(b.days), ...Object.keys(Apne.daily('nonogram')), ...Object.keys(b.done).filter(id => id[0] === 'd').map(id => id.slice(2))]).size + Object.keys(b.done).filter(id => id[0] === 'w').length;
  const solvedIn = (b, k) => { let c = b.levels[k] - 1; const s = b.stars[k] || ''; for (let l = b.levels[k]; l <= s.length; l++) if (+s[l - 1]) c++; return c; };
  const facts = b => {
    const s = Apne.stats('nonogram'), sum = k => Object.values(s).reduce((a, v) => a + (v[k] || 0), 0), cards = X.filter(c => c[2].every(p => b.pieces[p[0]])).length, days = new Set([...Object.keys(b.days), ...Object.keys(Apne.daily('nonogram'))]), streak = Apne.streak(today());
    return { won: unique(b), rounds: sum('won'), played: sum('played'), time: sum('time'), color: solvedIn(b, 'color'), cards, days: days.size, daily: Object.keys(Apne.daily('nonogram')).length, streak, pics: Object.keys(b.album).length + Object.keys(b.pieces).length, stars: total(b), gold: Object.keys(b.gold).length, hard: b.st.diff[4] + b.st.diff[5], perfect: b.st.perfect, clean: (() => { try { return JSON.parse(localStorage.getItem('apne.hist')).nonogram.c || 0; } catch { return 0; } })(), fast: +(s[10]?.bestTime > 0 && s[10].bestTime <= 120), big: +((s[20]?.won || 0) + (s[25]?.won || 0) > 0), goals: b.mis.n };
  };
  const ACH = [
    ['first', 'First victory', 'Solve a puzzle', f => f.won, 1], ['begin', 'Puzzle beginner', 'Solve 10 puzzles', f => f.won, 10], ['fan', 'Puzzle enthusiast', 'Solve 50 puzzles', f => f.won, 50], ['century', 'Century solver', 'Solve 100 puzzles', f => f.won, 100], ['master', 'Puzzle master', 'Solve 250 puzzles', f => f.won, 250], ['thousand', 'Thousand puzzles', 'Solve 1,000 puzzles', f => f.won, 1000],
    ['logic', 'Logic master', 'Solve 10 Expert or Master puzzles', f => f.hard, 10], ['expert', 'Expert solver', 'Solve a 20×20 or a 25×25 puzzle', f => f.big, 1], ['speed', 'Speed master', 'Solve a 10×10 level in 2 minutes', f => f.fast, 1], ['perfect', 'Perfect player', 'Solve 25 puzzles without hints and mistakes', f => f.perfect, 25], ['nohint', 'No hint master', 'Solve 50 puzzles without a hint', f => f.clean, 50], ['color', 'Colour expert', 'Solve 20 colour levels', f => f.color, 20],
    ['daily', 'Daily champion', 'Solve 10 Daily Nonograms', f => f.daily, 10], ['seven', 'Seven-day streak', 'Solve a daily puzzle on 7 days in a row', f => f.streak.best, 7], ['thirty', 'Thirty-day streak', 'Solve a daily puzzle on 30 days in a row', f => f.streak.best, 30], ['art', 'Art collector', 'Uncover 40 pictures', f => f.pics, 40], ['post', 'Postcard collector', 'Finish 5 postcards', f => f.cards, 5], ['gold', 'Golden collector', 'Win 3 gold frames', f => f.gold, 3], ['stars', 'Star collector', 'Collect 300 stars', f => f.stars, 300], ['goals', 'Goal getter', 'Reach 30 goals', f => f.goals, 30]];
  /* gives out what is earned. quiet: earned before this list existed, so nobody knows the day. */
  const award = (b, quiet) => { const f = facts(b), out = []; for (const [id, name, , get, need] of ACH) if (!(id in b.ach) && get(f) >= need) { b.ach[id] = quiet ? '' : today(); out.push(name); } return out; };

  const GOALS = { done: 'Solve a puzzle', dclean: 'Solve a puzzle without a mistake', dpure: 'Solve a puzzle without a hint', dlevel: 'Solve one puzzle of today\'s difficulty', ddaily: 'Solve the Daily Nonogram', wmany: 'Solve 10 puzzles', whard: 'Solve 3 puzzles that are Hard or harder', wpure: 'Solve 5 puzzles without a hint', wcolor: 'Solve 3 colour levels', wcard: 'Uncover 9 postcard pieces' }, goalName = k => GOALS[k];
  window.ApneNonogramStore = { VERSION, KINDS, count, fresh, tidy, upgrade, oldRun, okRun, merge, slim, idOf, parse, step, read, between, star, solved, open, status, pass, next, total, today, shift, monday, realDay, DAY, WEEK, wanted, reset, reach, won, lost, facts, unique, solvedIn, goalName, ACH, award, variantOf };
})();
