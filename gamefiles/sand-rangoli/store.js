/* The saved game and a ledger that pays each reward once. The page around the game (game.js) keeps the save with
   Apne.save, so it is stored like that of every other game and travels with the player's account. */
(function (SR) {
  const H = () => SR.host;
  const sum = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  SR.BOOST = [['clear', 30], ['filter', 30], ['shuffle', 30], ['magnet', 45], ['box', 40], ['cap', 40], ['hammer', 25], ['undo', 15], ['hint', 10], ['slow', 20], ['bomb', 45], ['instant', 40], ['rainbow', 50]];
  SR.UPS = [[8, 90], [5, 110], [5, 130]];
  const fresh = () => ({ v: 3, rev: 0, lv: 1, max: 1, coins: 60, st: {}, best: {}, done: {}, fav: {}, b: { clear: 2, filter: 2, shuffle: 2, magnet: 1, box: 1, cap: 1, hammer: 1, undo: 2, hint: 3, slow: 1, bomb: 1, instant: 1, rainbow: 1 }, up: [0, 0, 0], tx: {}, gold: {}, tips: {}, stats: { levels: 0, sand: 0, boxes: 0, perfect: 0, noboost: 0, daily: 0, gold: 0, rangoli: 0, mandala: 0, login: 0, combo5: 0, lowbelt: 0, stars: 0 }, cats: {}, per: {}, run: null, mine: {}, skin: { frame: 0, belt: 0, box: 0, sand: 0 }, chest: 0, story: 0, friend: {}, set: { lang: 'en', langSet: 1, master: 1, music: .3, sfx: .8, asmr: .8, vib: 1, sym: 0, q: 'a', motion: 0, brush: 1 } });
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
  const num = (x, d, a, b) => Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : d;
  /* Rebuilds a save from untrusted data: right shape, right types, sane ranges. */
  function clean(o) {
    const f = fresh(); if (!isObj(o)) return null;
    for (const k of ['st', 'best', 'done', 'fav', 'tx', 'gold', 'tips', 'cats', 'per', 'friend']) if (isObj(o[k])) f[k] = o[k];
    for (const k of ['b', 'stats', 'set', 'skin']) if (isObj(o[k])) for (const j in f[k]) if (typeof o[k][j] === typeof f[k][j]) f[k][j] = o[k][j];
    /* Saves made while Hindi was the default move to English once; a later choice in Settings is kept. */
    if (isObj(o.set) && !o.set.langSet) f.set.lang = 'en';
    for (const j in f.b) f.b[j] = Math.floor(num(f.b[j], 0, 0, 9999));
    for (const j in f.stats) f.stats[j] = num(f.stats[j], 0, 0, 1e12);
    f.rev = num(o.rev, 0, 0, 1e15); f.coins = Math.floor(num(o.coins, 60, 0, 1e9)); f.max = Math.floor(num(o.max, 1, 1, 1e9)); f.lv = Math.floor(num(o.lv, 1, 1, f.max));
    if (Array.isArray(o.up)) f.up = f.up.map((_, i) => Math.floor(num(o.up[i], 0, 0, SR.UPS[i][0])));
    f.era = num(o.era, 0, 0, 1e15); f.chest = Math.floor(num(o.chest, 0, 0, 1e6)); f.story = Math.floor(num(o.story, 0, 0, 99));
    if (isObj(o.mine)) for (const k of Object.keys(o.mine).slice(0, 12)) { const m = o.mine[k]; if (/^p[a-z0-9]{4,12}$/.test(k) && isObj(m) && typeof m.g === 'string' && /^([0-9a-z]{4})+$/.test(m.g) && Array.isArray(m.pal) && m.pal.length > 1 && m.pal.length < 13 && m.pal.every(c => /^#[0-9a-f]{6}$/.test(c))) { const g = SR.unrle(m.g); if (g.length === SR.N && g.every(c => c < m.pal.length)) f.mine[k] = { n: String(m.n).slice(0, 30), pal: m.pal, g: m.g, d: Math.floor(num(m.d, 11, 1, 300)), t: num(m.t, 0, 0, 1e15) }; } }
    if (isObj(o.run) && typeof o.run.id === 'string' && isObj(o.run.s)) f.run = o.run;
    return f;
  }
  SR.load = () => { SR.sv = clean(H().load()) || fresh(); };
  SR.save = () => { SR.sv.rev++; return H().save(SR.sv); };
  SR.exportSave = () => { const j = JSON.stringify(SR.sv); return 'SR3.' + sum(j) + '.' + btoa(unescape(encodeURIComponent(j))); };
  SR.importSave = str => { try { const p = String(str).trim().split('.'); if (p[0] !== 'SR3') return false; const j = decodeURIComponent(escape(atob(p[2]))); if (sum(j) !== p[1]) return false; const c = clean(JSON.parse(j)); if (!c) return false; c.rev = Math.max(c.rev, SR.sv.rev); c.era = Date.now(); SR.sv = c; SR.save(); return true; } catch (e) { return false; } };
  /* era marks a new beginning that the player asked for. The server then does not bring the old progress back. */
  SR.resetSave = () => { const set = SR.sv.set, rev = SR.sv.rev; SR.sv = fresh(); SR.sv.set = set; SR.sv.rev = rev; SR.sv.era = Date.now(); SR.save(); };
  /* Ledger. pay() returns false if this transaction was already paid. */
  SR.pay = function (id, coins, items) { const sv = SR.sv; if (sv.tx[id]) return false; sv.tx[id] = 1; sv.coins += Math.max(0, Math.floor(coins || 0)); for (const k in items || {}) sv.b[k] += items[k]; return true; };
  SR.spend = function (n) { if (!(n > 0) || SR.sv.coins < n) return false; SR.sv.coins -= n; return true; };
  /* India date for everyone, so a day's puzzle and rewards are shared and never depend on the phone's zone. */
  SR.day = (t = Date.now()) => Math.floor((t + 19800000) / 864e5);
  SR.week = (t = Date.now()) => Math.floor((SR.day(t) + 3) / 7);
  SR.bump = function (k, n = 1) { const sv = SR.sv; sv.stats[k] += n; for (const p of ['d' + SR.day(), 'w' + SR.week()]) { const o = sv.per[p] || (sv.per[p] = {}); o[k] = (o[k] || 0) + n; } const keep = ['d' + SR.day(), 'w' + SR.week()]; for (const p in sv.per) if (!keep.includes(p)) delete sv.per[p]; };
  const pack = a => { let o = '', k = 0; while (k < a.length) { let n = 1; while (a[k + n] === a[k]) n++; o += (a[k] + 1).toString(36) + n.toString(36).padStart(3, '0'); k += n; } return o; };
  const unpack = s => { const a = []; for (let i = 0; i < s.length; i += 4) { const c = parseInt(s[i], 36) - 1, n = parseInt(s.substr(i + 1, 3), 36); for (let j = 0; j < n; j++) a.push(c); } return a; };
  SR.freeze = st => Object.assign({}, JSON.parse(JSON.stringify(Object.assign({}, st, { grid: 0, hard: 0 }))), { grid: pack(st.grid), hard: pack(st.hard) });
  SR.thaw = o => { const s = JSON.parse(JSON.stringify(o)); s.grid = unpack(s.grid); s.hard = unpack(s.hard); return s.grid.length === SR.N && s.hard.length === SR.N && s.belt.length === SR.COLS && s.q.length === 5 ? s : null; };
})(globalThis.SR);
