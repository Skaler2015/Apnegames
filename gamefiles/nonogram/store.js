/* Nonogram for Apne Games: what is kept. Every puzzle has its own saved round, and next to them there are the finished puzzles, the numbers for the statistics, the goals, the golden stars and the achievements.
   All of it is one save of Apne.save, so an account keeps it on every device. No screen code in this file.

   A round: { v generator, n size, g squares, md mode, s 'p' playing | 'l' lost, m clock and result state of the frame, sl mistakes, h hints, hb hints bought with golden stars, ex extra hearts, eb mistakes of earlier tries of a daily puzzle, w wrong squares, cs golden stars found (one bit each),
              hi undo steps, re redo steps, tr { g, hi } while guessing, c chosen colour, p percent, t last change }
   An undo step is a text of four signs for each square: place (2 signs, base 36), old value, new value. */
(() => {
  'use strict';
  /* color: levels of the earlier game with several colours. They are not played any more, but their stars and records stay. */
  const VERSION = 4, KINDS = ['5', '10', '15', '20', '25', '30'], OLD = [...KINDS, 'color'], SIDES = KINDS.map(Number), MODES = ['three', 'classic', 'race', 'calm'], MAXRUNS = 80, ROOM = 150000, R = window.ApneNonogramRules;
  /* what can be changed without touching the rest: hearts and hints of a round, prices and rewards in golden stars, and how many golden stars hide in a puzzle of each size */
  const CONF = { hearts: 3, hints: 3, price: { hint: 5, life: 10, theme: 60, event: 30 }, reward: { ach: 5, event: 15 }, stars: { 5: [1, 2], 10: [2, 4], 15: [3, 6], 20: [4, 8], 25: [6, 10], 30: [8, 12] } };
  const count = kind => window.ApneNonogramLevels?.[kind]?.d.length || 1000;
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, whole = (x, max = 1e9) => Number.isInteger(x) && x >= 0 && x <= max ? x : 0, isDate = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);
  const fresh = () => ({ sv: VERSION, levels: Object.fromEntries(OLD.map(k => [k, 1])), stars: {}, album: {}, pieces: {}, days: {}, gold: {}, ev: {}, mine: [], seen: false, play: 'three', view: '5', news: 0, runs: {}, done: {}, old: {}, cur: '', gs: {}, sp: {}, un: {}, evt: {}, arc: {}, st: { lost: 0, hints: 0, slips: 0, perfect: 0, clean: 0, days: {}, diff: [0, 0, 0, 0, 0, 0], modes: {} }, ach: {}, mis: { d: '', w: '', dd: {}, ww: {}, n: 0 }, les: 0, del: {} });

  /* ---------- names of puzzles ---------- */
  const idOf = (kind, key) => ({ color: 'c-', picture: 'p-', day: 'd-', week: 'w-', own: 'o-' }[kind] || kind + '-') + key;
  const parse = id => { const m = /^(5|10|15|20|25|30|c|p|d|w|o)-(.+)$/su.exec(id); if (!m) return null; const k = { c: 'color', p: 'picture', d: 'day', w: 'week', o: 'own' }[m[1]] || m[1]; if (OLD.includes(k)) return /^[1-9]\d{0,4}$/.test(m[2]) ? [k, +m[2]] : null; return [k, m[2]]; };

  /* ---------- undo ---------- */
  const step = list => list.map(([i, a, b]) => i.toString(36).padStart(2, '0') + a + b).join(''), read = s => s.match(/.{4}/g)?.map(x => [parseInt(x.slice(0, 2), 36), +x[2], +x[3]]) || [];
  const between = (a, b) => step([...a].flatMap((v, i) => v === b[i] ? [] : [[i, v, b[i]]]));
  const okSteps = (l, cells) => Array.isArray(l) ? l.filter(s => typeof s === 'string' && s.length % 4 === 0 && s.length <= cells * 4 && /^([0-9a-z]{2}[0-4]{2})+$/.test(s) && read(s).every(x => x[0] < cells)).slice(-200) : [];

  /* a round of a picture that had several colours goes on in one: a filled square stays filled */
  const plain = t => t.replace(/[34]/g, '1'), plainSteps = l => l.map(s => s.replace(/(..)(.)(.)/g, (m, i, a, b) => i + plain(a + b)));

  /* ---------- golden stars ----------
     Every puzzle hides a few in fixed squares. They are chosen without looking at the solution, so they say nothing about a square. */
  const seedOf = id => { let h = 2166136261; for (const c of 'star|' + id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const starMany = (id, n) => { const [a, b] = CONF.stars[n] || [0, 0], R = seedOf(id); return a + Math.floor(R() * (b - a + 1)); };
  const starCells = (id, n) => { const [a, b] = CONF.stars[n] || [0, 0], R = seedOf(id), k = a + Math.floor(R() * (b - a + 1)), l = []; while (l.length < k) { const i = Math.floor(R() * n * n); if (!l.includes(i)) l.push(i); } return l; };
  const bits = m => { let k = 0; for (; m; m &= m - 1) k++; return k; };
  let side = null; const sizeOf = id => { const p = parse(id); if (!p) return 0; const [k, x] = p; if (KINDS.includes(k)) return +k; if (k === 'day') return 10; if (k === 'week') return 15; if (k !== 'picture') return 0; side ??= Object.fromEntries([...R.art.map(a => [a.id, a.n]), ...(window.ApneNonogramArt?.cards || []).flatMap(c => c[2].map(q => [q[0], Math.sqrt(q[2].length)]))]); return side[x] || 0; };
  /* Nothing is counted up: what was earned follows from the finished puzzles, the stars found in open ones, the achievements and the events, so two devices can never count a star twice. */
  const earned = b => Object.entries(b.done).reduce((a, [id, d]) => a + (d[5] ? starMany(id, sizeOf(id)) : 0), 0) + Object.values(b.gs).reduce((a, m) => a + bits(m), 0), bonus = b => Object.keys(b.ach).length * CONF.reward.ach + Object.keys(b.evt).length * CONF.reward.event;
  const purse = b => Math.max(0, earned(b) + bonus(b) - Object.values(b.sp).reduce((a, x) => a + x, 0));
  /* each device keeps its own sum of what it has spent */
  const device = () => { let d = window.Apne?.pref('nonodev', ''); if (!/^[a-z0-9]{6}$/.test(d)) { d = Math.random().toString(36).slice(2, 8).padEnd(6, '0'); Apne.setPref('nonodev', d); } return d; };
  const spend = (b, n) => { if (purse(b) < n) return false; const d = device(); b.sp[d] = (b.sp[d] || 0) + n; return true; };

  /* ---------- checking what comes from outside: a broken or changed save must not stop the game ---------- */
  const okRun = (id, r) => {
    r = obj(r); const p = parse(id), n = r.n; if (!p || ![5, 10, 15, 20, 25, 30].includes(n) || OLD.includes(p[0]) && n !== (p[0] === 'color' ? 10 : +p[0]) || typeof r.g !== 'string' || r.g.length !== n * n || !/^[0-4]+$/.test(r.g)) return null; const cells = n * n, tr = obj(r.tr), m = obj(r.m);
    return { v: r.v === 1 ? 1 : 2, n, g: plain(r.g), md: MODES.includes(r.md) ? r.md : 'classic', s: r.s === 'l' ? 'l' : 'p', m: { secs: whole(m.secs, 864000), variant: typeof m.variant === 'string' ? m.variant.slice(0, 10) : '', started: !!m.started, ended: !!m.ended, ...(m.vs && typeof m.vs === 'object' ? { vs: m.vs } : {}) }, sl: whole(r.sl, 9999), h: whole(r.h, 9999), hb: whole(r.hb, 999), ex: whole(+r.ex, 99), eb: whole(r.eb, 9999), cs: whole(r.cs, 4095), w: Array.isArray(r.w) ? r.w.filter(i => Number.isInteger(i) && i >= 0 && i < cells) : [], hi: plainSteps(okSteps(r.hi, cells)), re: plainSteps(okSteps(r.re, cells)), tr: typeof tr.g === 'string' && tr.g.length === cells && /^[0-4]+$/.test(tr.g) ? { g: plain(tr.g), hi: plainSteps(okSteps(tr.hi, cells)) } : null, c: [1, 2, 5].includes(r.c) ? r.c : 1, p: Math.min(100, whole(Math.round(r.p || 0))), t: whole(r.t, 9e15), ...(r.cl && typeof r.cl === 'object' ? { cl: r.cl } : {}) };
  };
  const digits = (o, keys, max) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => keys(k) && Number.isInteger(v) && v > 0).map(([k, v]) => [k, Math.min(max, v)]));
  const tidy = v => {
    v = obj(v); const b = fresh(), st = obj(v.st), mis = obj(v.mis);
    for (const k of OLD) { b.levels[k] = Math.min(count(k) + 1, Math.max(1, whole(obj(v.levels)[k], 99999))); const s = obj(v.stars)[k]; if (typeof s === 'string') b.stars[k] = s.replace(/[^0-3]/g, '0').slice(0, count(k)); }
    b.album = digits(v.album, k => /^[a-z]+$/.test(k), 3); b.pieces = digits(v.pieces, k => /^[a-z]+$/.test(k), 3); b.days = digits(v.days, isDate, 3);
    b.gold = Object.fromEntries(Object.entries(obj(v.gold)).filter(([k, x]) => /^[a-z]+$/.test(k) && /^\d{4}-\d\d$/.test(x))); if (Array.isArray(v.ev?.l) && typeof v.ev.m === 'string') b.ev = { m: v.ev.m, l: v.ev.l.filter(x => typeof x === 'string').slice(0, 9) };
    b.mine = (Array.isArray(v.mine) ? v.mine : []).filter(m => Array.isArray(m) && [5, 10, 15, 20].includes(m[0]) && typeof m[1] === 'string' && m[1].length === Math.ceil(m[0] ** 2 / 4) && /^[0-9a-f]+$/.test(m[1])).map(m => [m[0], m[1], String(m[2] ?? '').slice(0, 24), m[3] ? 1 : 0]).slice(0, 40);
    b.del = Object.fromEntries(Object.entries(obj(v.del)).filter(([k, x]) => /^\d{1,2}[0-9a-f]+$/.test(k) && x === 1).slice(-40)); b.seen = v.seen !== false; b.play = MODES.includes(v.play) ? v.play : 'three'; b.view = KINDS.includes(v.view) ? v.view : '5'; b.news = v.news === true ? 1 : whole(v.news, 99); b.les = whole(v.les, 99); b.cur = typeof v.cur === 'string' ? v.cur : '';
    b.old = Object.fromEntries(Object.entries(obj(v.old)).filter(([k, x]) => OLD.includes(k) && Number.isInteger(x)));
    for (const [id, r] of Object.entries(obj(v.runs))) { const x = okRun(id, r); if (!x) continue; if (id.startsWith('c-')) b.arc[id] = [x.g, x.p, x.t]; else b.runs[id] = x; }
    for (const [id, a] of Object.entries(obj(v.arc)).slice(0, 40)) if (/^c-\d{1,5}$/.test(id) && Array.isArray(a) && typeof a[0] === 'string' && /^[0-4]{100}$/.test(a[0])) b.arc[id] = [a[0], whole(a[1], 100), whole(a[2], 9e15)];
    b.gs = digits(v.gs, k => !!parse(k), 4095); b.sp = digits(v.sp, k => /^[a-z0-9]{6}$/.test(k), 1e7); b.un = digits(v.un, k => /^[a-z]{2,20}$/.test(k), 1); b.evt = Object.fromEntries(Object.entries(obj(v.evt)).filter(([k, d]) => /^[a-z]+-\d{4}$/.test(k) && isDate(d)));
    for (const [id, d] of Object.entries(obj(v.done))) if (parse(id) && Array.isArray(d)) b.done[id] = [Math.min(3, whole(d[0])), whole(d[1], 864000), isDate(d[2]) ? d[2] : '', whole(d[3], 99999) || 1, whole(d[4], 9e15), d[5] === 1 ? 1 : 0];
    for (const k of ['lost', 'hints', 'slips', 'perfect', 'clean']) b.st[k] = whole(st[k]); if (Array.isArray(st.diff)) b.st.diff = b.st.diff.map((_, i) => whole(st.diff[i])); b.st.modes = digits(st.modes, k => MODES.includes(k), 1e9);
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
    if (!v) return fresh(); if (v.sv >= 3) { const b = tidy(v); if (v.sv < VERSION && b.play === 'classic') b.play = 'three'; return b; }
    const b = tidy({ ...v, runs: {}, sv: VERSION, news: 0 }); if (b.play === 'classic') b.play = 'three'; for (const k of OLD) if (b.levels[k] > 1) b.old[k] = b.levels[k];
    const k = v.kind || String(v.n), key = v.level, id = key === undefined || key === null ? '' : idOf(k, key), x = id && k !== 'daily' && oldRun(v, g => right(k, key, g)); if (x) { const r = okRun(id, x.run); if (r && !x.won && /[1-4]/.test(r.g)) { if (k === 'color') b.arc[id] = [v.g, 0, Date.now()]; else b.runs[id] = r; } if (r && k !== 'color') b.cur = id; }
    /* the frame keeps the last rounds with their day: real numbers for the activity chart */
    for (const r of Array.isArray(hist) ? hist : []) if (Array.isArray(r) && r[3] && isDate(r[4])) { const d = b.st.days[r[4]] ||= [0, 0]; d[0]++; d[1] += whole(r[1]); }
    return b;
  };

  /* ---------- two copies of one save become one: another tab, or another device ---------- */
  const best = (a, b) => { const r = { ...a }; for (const k in b) r[k] = Math.max(r[k] || 0, b[k]); return r; };
  const merge = (a, b) => {
    const r = { ...b }; r.levels = best(a.levels, b.levels); r.stars = {}; for (const k of OLD) { const x = a.stars[k] || '', y = b.stars[k] || ''; if (x || y) r.stars[k] = Array.from({ length: Math.max(x.length, y.length) }, (_, i) => Math.max(+x[i] || 0, +y[i] || 0)).join(''); }
    for (const k of ['album', 'pieces', 'days']) r[k] = best(a[k], b[k]); r.gold = { ...a.gold, ...b.gold }; r.old = best(a.old, b.old); if (a.ev.m && (!b.ev.m || a.ev.m > b.ev.m)) r.ev = a.ev; else if (a.ev.m && a.ev.m === b.ev.m) r.ev = { m: a.ev.m, l: [...new Set([...a.ev.l, ...b.ev.l])] };
    r.done = { ...a.done }; for (const id in b.done) { const x = a.done[id], y = b.done[id]; r.done[id] = x ? [Math.max(x[0], y[0]), x[1] && y[1] ? Math.min(x[1], y[1]) : x[1] || y[1], [x[2], y[2]].filter(Boolean).sort()[0] || '', Math.max(x[3], y[3]), Math.max(x[4] || 0, y[4] || 0), x[5] || y[5] ? 1 : 0] : y; }
    r.gs = { ...a.gs }; for (const id in b.gs) r.gs[id] = (r.gs[id] || 0) | b.gs[id]; for (const id in r.gs) if (r.done[id]?.[5]) delete r.gs[id]; r.sp = best(a.sp, b.sp); r.un = { ...a.un, ...b.un }; r.arc = { ...a.arc, ...b.arc }; r.evt = { ...b.evt }; for (const k in a.evt) if (!(r.evt[k] < a.evt[k])) r.evt[k] = a.evt[k];
    r.runs = { ...a.runs }; for (const id in b.runs) if (!(r.runs[id]?.t > b.runs[id].t)) r.runs[id] = b.runs[id]; for (const id in r.runs) { const d = r.done[id]; if (d && d[4] > r.runs[id].t) delete r.runs[id]; }
    r.st = { days: { ...a.st.days }, diff: b.st.diff.map((v, i) => Math.max(v, a.st.diff[i])), modes: best(a.st.modes, b.st.modes) }; for (const k of ['lost', 'hints', 'slips', 'perfect', 'clean']) r.st[k] = Math.max(a.st[k], b.st[k]); for (const d in b.st.days) { const x = r.st.days[d], y = b.st.days[d]; r.st.days[d] = x ? [Math.max(x[0], y[0]), Math.max(x[1], y[1])] : y; }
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
  const DAY = [['one', 1], ['clean', 1], ['pure', 1], ['level', 1], ['daily', 1]], WEEK = [['many', 10], ['hard', 3], ['pure', 5], ['gold', 15], ['card', 9]];
  const reset = b => { const d = today(), w = monday(d), m = b.mis; if (m.d !== d) { m.d = d; m.dd = {}; } if (m.w !== w) { m.w = w; m.ww = {}; } return m; };
  /* one solved puzzle moves the goals. Returns the goals that are reached now; each one counts once a day or week. */
  const reach = (b, e) => {
    const m = reset(b), out = [], add = (box, list, k, yes) => { yes = +yes || 0; if (!yes) return; const need = list.find(x => x[0] === k)[1], was = box[k] || 0; if (was >= need) return; box[k] = Math.min(need, was + yes); if (was + yes >= need) { m.n++; out.push((list === DAY ? 'd' : 'w') + k); } };
    const pure = !e.hints; add(m.dd, DAY, 'one', true); add(m.dd, DAY, 'clean', !e.slips); add(m.dd, DAY, 'pure', pure); add(m.dd, DAY, 'level', e.diff === wanted(m.d)); add(m.dd, DAY, 'daily', e.kind === 'daily');
    add(m.ww, WEEK, 'many', true); add(m.ww, WEEK, 'hard', e.diff >= 3); add(m.ww, WEEK, 'pure', pure); add(m.ww, WEEK, 'gold', e.gold); add(m.ww, WEEK, 'card', e.piece); return out;
  };
  /* a puzzle was solved: records, numbers and goals in one place, once for each round */
  const won = (b, id, e) => {
    const d = today(), x = b.done[id], first = !x && !e.again; b.done[id] = x ? [Math.max(x[0], e.stars), x[1] && e.secs ? Math.min(x[1], e.secs) : x[1] || e.secs, x[2] || d, x[3] + 1, Date.now(), x[5] || e.paid ? 1 : 0] : [e.stars, e.secs, d, 1, Date.now(), e.paid ? 1 : 0]; delete b.runs[id]; if (e.paid) delete b.gs[id];
    const y = b.st.days[d] ||= [0, 0]; y[0]++; y[1] += e.secs; const keep = Object.keys(b.st.days).sort(); if (keep.length > 800) delete b.st.days[keep[0]];
    b.st.modes[e.mode] = (b.st.modes[e.mode] || 0) + 1; b.st.hints += e.hints; b.st.slips += e.slips; if (!first) return { first, goals: [] };
    /* solving the same puzzle again earns nothing new */
    b.st.diff[e.diff]++; if (!e.slips) b.st.clean++; if (!e.hints && !e.slips) b.st.perfect++; return { first, goals: reach(b, e) };
  };
  const lost = (b, e) => { b.st.lost++; b.st.hints += e.hints; b.st.slips += e.slips; const y = b.st.days[today()] ||= [0, 0]; y[1] += e.secs; };

  /* ---------- achievements: [id, name, what to do, how far, needed] ---------- */
  const X = window.ApneNonogramArt?.cards || [];
  /* different puzzles that were solved, however often */
  const unique = b => OLD.reduce((a, k) => a + solvedIn(b, k), 0) + Object.keys(b.album).length + Object.keys(b.pieces).length + new Set([...Object.keys(b.days), ...Object.keys(Apne.daily('nonogram')), ...Object.keys(b.done).filter(id => id[0] === 'd').map(id => id.slice(2))]).size + Object.keys(b.done).filter(id => id[0] === 'w').length;
  const solvedIn = (b, k) => { let c = b.levels[k] - 1; const s = b.stars[k] || ''; for (let l = b.levels[k]; l <= s.length; l++) if (+s[l - 1]) c++; return c; };
  const facts = b => {
    const s = Apne.stats('nonogram'), sum = k => Object.values(s).reduce((a, v) => a + (v[k] || 0), 0), cards = X.filter(c => c[2].every(p => b.pieces[p[0]])).length, days = new Set([...Object.keys(b.days), ...Object.keys(Apne.daily('nonogram'))]), streak = Apne.streak(today());
    return { won: unique(b), rounds: sum('won'), played: sum('played'), time: sum('time'), begin: b.st.diff[0], spotless: b.st.clean, found: earned(b), events: Object.keys(b.evt).length, color: solvedIn(b, 'color'), cards, days: days.size, daily: Object.keys(Apne.daily('nonogram')).length, streak, pics: Object.keys(b.album).length + Object.keys(b.pieces).length, stars: total(b), gold: Object.keys(b.gold).length, hard: b.st.diff[4] + b.st.diff[5], perfect: b.st.perfect, clean: (() => { try { return JSON.parse(localStorage.getItem('apne.hist')).nonogram.c || 0; } catch { return 0; } })(), fast: +(s[10]?.bestTime > 0 && s[10].bestTime <= 120), big: +((s[20]?.won || 0) + (s[25]?.won || 0) + (s[30]?.won || 0) > 0), goals: b.mis.n };
  };
  const ACH = [
    ['first', 'First puzzle', 'Solve a puzzle', f => f.won, 1, 'fill'], ['begin', '10 puzzles', 'Solve 10 puzzles', f => f.won, 10, 'fill'], ['fan', '50 puzzles', 'Solve 50 puzzles', f => f.won, 50, 'fill'], ['century', '100 puzzles', 'Solve 100 puzzles', f => f.won, 100, 'fill'], ['master', '250 puzzles', 'Solve 250 puzzles', f => f.won, 250, 'fill'], ['five', '500 puzzles', 'Solve 500 puzzles', f => f.won, 500, 'fill'], ['thousand', '1,000 puzzles', 'Solve 1,000 puzzles', f => f.won, 1000, 'fill'],
    ['perfect', 'Perfect solver', 'Solve 25 puzzles without hints and mistakes', f => f.perfect, 25, 'check'], ['nomiss', 'No mistakes', 'Solve 25 puzzles without a mistake', f => f.spotless, 25, 'check'], ['nohint', 'No hints', 'Solve 50 puzzles without a hint', f => f.clean, 50, 'hint'], ['speed', 'Speed solver', 'Solve a 10×10 level in 2 minutes', f => f.fast, 1, 'auto'], ['begm', 'Beginner master', 'Solve 50 Beginner puzzles', f => f.begin, 50, 'book'], ['logic', 'Expert master', 'Solve 10 Expert or Master puzzles', f => f.hard, 10, 'target'], ['expert', 'Big canvas', 'Solve a puzzle of 20×20 or larger', f => f.big, 1, 'full'],
    ['art', 'Picture collector', 'Uncover 40 pictures', f => f.pics, 40, 'photo'], ['post', 'Postcard collector', 'Finish 5 postcards', f => f.cards, 5, 'photo'], ['gold', 'Golden frames', 'Win 3 gold frames', f => f.gold, 3, 'photo'], ['golden', 'Golden star collector', 'Find 100 golden stars', f => f.found, 100, 'star'], ['stars', 'Three-star solver', 'Earn 300 rating stars', f => f.stars, 300, 'star'], ['event', 'Guest of honour', 'Complete a special event', f => f.events, 1, 'flag'],
    ['daily', 'Daily champion', 'Solve 10 Daily Nonograms', f => f.daily, 10, 'cal'], ['seven', '7-day streak', 'Solve a daily puzzle on 7 days in a row', f => f.streak.best, 7, 'cal'], ['thirty', '30-day streak', 'Solve a daily puzzle on 30 days in a row', f => f.streak.best, 30, 'cal'], ['goals', 'Goal getter', 'Reach 30 goals', f => f.goals, 30, 'target'],
    ['color', 'Colour expert', 'Solved 20 of the earlier colour levels', f => f.color, 20, 'drop', true]];
  /* an award of the earlier game is only shown to players who have it */
  const shown = b => ACH.filter(a => !a[6] || a[0] in b.ach);
  /* gives out what is earned. quiet: earned before this list existed, so nobody knows the day. */
  const award = (b, quiet) => { const f = facts(b), out = []; for (const [id, name, , get, need] of ACH) if (!(id in b.ach) && get(f) >= need) { b.ach[id] = quiet ? '' : today(); out.push(name); } return out; };

  const GOALS = { done: 'Solve a puzzle', dclean: 'Solve a puzzle without a mistake', dpure: 'Solve a puzzle without a hint', dlevel: 'Solve one puzzle of today\'s difficulty', ddaily: 'Solve the Daily Nonogram', wmany: 'Solve 10 puzzles', whard: 'Solve 3 puzzles that are Hard or harder', wpure: 'Solve 5 puzzles without a hint', wgold: 'Find 15 golden stars', wcard: 'Uncover 9 postcard pieces' }, goalName = k => GOALS[k];
  window.ApneNonogramStore = { VERSION, KINDS, SIDES, CONF, starCells, starMany, bits, earned, bonus, purse, spend, shown, count, fresh, tidy, upgrade, oldRun, okRun, merge, slim, idOf, parse, step, read, between, star, solved, open, status, pass, next, total, today, shift, monday, realDay, DAY, WEEK, wanted, reset, reach, won, lost, facts, unique, solvedIn, goalName, ACH, award, variantOf };
})();
