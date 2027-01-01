/* Level ids -> artwork and validated puzzle. The same id always gives the same puzzle.
   c12 classic · k3-7 category 3 no. 7 · d20818 daily · w2974 weekly · a20818-4 one of the day's ten
   e2-2027-3 festival 2, year 2027, picture 3 · pabc made by the player · s55 server level */
(function (SR) {
  const arts = new Map(), lvls = new Map(), keep = (m, k, v, n) => { m.set(k, v); if (m.size > n) m.delete(m.keys().next().value); return v; };
  const O = SR.ORDER, K = SR.KINDS.length, remote = new Map();
  SR.unrle = s => { const g = []; for (let k = 0; k < s.length; k += 4) { const c = parseInt(s[k], 36), n = parseInt(s.substr(k + 1, 3), 36); for (let j = 0; j < n; j++) g.push(c); } return g; };
  SR.rle = g => { let o = '', k = 0; while (k < g.length) { let n = 1; while (g[k + n] === g[k]) n++; o += g[k].toString(36) + n.toString(36).padStart(3, '0'); k += n; } return o; };
  function pic(i) { const p = SR.PICS[i], a = SR.finish({ g: SR.unrle(p[4]), pal: p[3].slice(), cat: p[2] }); a.names = [p[0], p[1]]; return a; }
  /* kind: who wins, when. Movable festivals are listed by year; the admin panel can add more. */
  SR.FEST = [
    { k: 'sankranti', kinds: [8, 20, 7], on: ['2027-01-12/2027-01-16', '2028-01-12/2028-01-16'] },
    { k: 'republic', kinds: [17, 6, 1], yearly: '01-24/01-28' },
    { k: 'holi', kinds: [10, 5, 0], on: ['2027-03-18/2027-03-24', '2028-03-06/2028-03-12'] },
    { k: 'independence', kinds: [17, 6, 1], yearly: '08-13/08-16' },
    { k: 'rakhi', kinds: [0, 1, 15], on: ['2027-08-17/2027-08-19'] },
    { k: 'janmashtami', kinds: [6, 19, 15], on: ['2027-08-23/2027-08-26'] },
    { k: 'dussehra', kinds: [11, 17, 2], on: ['2027-10-05/2027-10-11'] },
    { k: 'diwali', kinds: [8, 2, 0], on: ['2027-10-25/2027-11-01'] },
    { k: 'christmas', kinds: [3, 16, 7], yearly: '12-21/12-26' },
    { k: 'newyear', kinds: [13, 10, 5], yearly: '12-30/01-04' }];
  const iso = d => new Date(d * 864e5).toISOString().slice(0, 10);
  /* Running festival today (India date), as [index, year], or null. */
  SR.festival = function (day = SR.day()) {
    const t = iso(day), y = +t.slice(0, 4);
    for (let i = 0; i < SR.FEST.length; i++) { const f = SR.FEST[i]; for (const r of f.on || []) { const [a, b] = r.split('/'); if (t >= a && t <= b) return [i, +a.slice(0, 4)]; } if (f.yearly) { const [a, b] = f.yearly.split('/'), m = t.slice(5); if (a <= b ? m >= a && m <= b : m >= a || m <= b) return [i, a > b && m <= b ? y - 1 : y]; } }
    return null;
  };
  SR.festIds = f => Array.from({ length: 10 }, (_, i) => `e${f[0]}-${f[1]}-${i}`);
  const boss = n => n % 10 === 0;
  SR.isBoss = id => /^c\d+0$/.test(id);
  function spec(id) {
    let m;
    if ((m = /^c(\d+)$/.exec(id))) { const n = +m[1], h = n % 3 ? n - 1 - Math.floor(n / 3) : -1, ch = boss(n) ? 2 : 0; return h >= 0 && h < SR.PICS.length ? { pic: h, seed: n, d: n, ch } : { kind: n <= 30 ? (n % 2 ? 2 : 0) : O[n % K], seed: n, d: n, ch, nc: SR.coloursFor(n) + (ch ? 2 : 0) }; }
    if ((m = /^k(\d+)-(\d+)$/.exec(id))) return { kind: +m[1] % K, seed: 200000 + +m[2], d: 4 + +m[2] * 3 };
    if ((m = /^d(\d+)$/.exec(id))) return { kind: O[+m[1] % K], seed: 500000 + +m[1], d: 45, ch: 1 };
    if ((m = /^w(\d+)$/.exec(id))) return { kind: O[(+m[1] * 5) % K], seed: 600000 + +m[1], d: 120, ch: 1 };
    if ((m = /^a(\d+)-(\d+)$/.exec(id))) return { kind: O[(+m[1] * 10 + +m[2]) % K], seed: 700000 + +m[1] * 10 + +m[2], d: [3, 8, 11, 16, 24, 35, 50, 70, 100, 140][+m[2] % 10] };
    if ((m = /^e(\d+)-(\d+)-(\d+)$/.exec(id)) && SR.FEST[+m[1]]) { const f = SR.FEST[+m[1]]; return { kind: f.kinds[+m[3] % f.kinds.length], seed: 800000 + +m[1] * 10007 + +m[2] * 101 + +m[3], d: 5 + +m[3] * 5 }; }
    if (id[0] === 'p' && SR.sv.mine[id]) { let h = 7; for (const c of id) h = h * 31 + c.charCodeAt(0) & 0xfffff; return { mine: id, seed: h, d: SR.sv.mine[id].d || 11 }; }
    return null;
  }
  SR.artOf = function (id) {
    if (arts.has(id)) return arts.get(id);
    if (id[0] === 's') { const r = remote.get(id); return r ? keep(arts, id, { g: r.grid, pal: r.pal, cat: r.cat, names: r.names }, 200) : null; }
    const s = spec(id); if (!s) return null; let a;
    if (s.mine) { const q = SR.sv.mine[id]; a = { g: SR.unrle(q.g), pal: q.pal.slice(), cat: 'made', names: [q.n, q.n] }; } else a = s.pic !== undefined ? pic(s.pic) : SR.artwork(s.kind, s.seed, s.nc || SR.coloursFor(s.d));
    return keep(arts, id, a, 200);
  };
  SR.forget = id => { arts.delete(id); for (const k of [...lvls.keys()]) if (k.startsWith(id + '!') || k === id) lvls.delete(k); };
  SR.levelOf = function (id, mode) {
    if (mode === 'zen') { const a = SR.artOf(id); return a && SR.zenLevel(a); }
    const v = mode === 'hard' || mode === 'loose' ? '!' + mode : '', key = id + v; if (lvls.has(key)) return lvls.get(key);
    if (id[0] === 's' && !v) return remote.get(id) || null;
    if (/^d\d+$/.test(id) && !v) return keep(lvls, key, SR.dailyLevel(+id.slice(1)), 12);
    const s = spec(id) || (id[0] === 's' && remote.get(id) ? { seed: +id.slice(1), d: remote.get(id).d } : null); if (!s) return null;
    /* If all 16 box orders fail, go on with new orders and a gentler difficulty until one is solved. */
    let d = mode === 'hard' ? s.d + 40 : s.d, ch = mode === 'hard' ? 1 : mode === 'loose' ? 3 : s.ch || 0, l = SR.build(SR.artOf(id), s.seed, d, ch);
    for (let t = 1; !l.ok && t <= 12; t++) { d = Math.max(1, Math.floor(Math.min(d, 60) * .7)); l = SR.build(SR.artOf(id), s.seed + t * 99991, d, ch === 3 ? 3 : 0); }
    return keep(lvls, key, l, 12);
  };
  SR.nameOf = function (id) { const a = SR.artOf(id), hi = SR.sv.set.lang === 'hi'; if (!a) return ''; if (a.names && a.names[0]) return hi ? a.names[0] : a.names[1] || a.names[0]; return SR.t('c_' + a.cat); };
  SR.grade = s => s < 60 ? 0 : s < 85 ? 1 : s < 110 ? 2 : s < 130 ? 3 : 4;
  SR.dailyIds = () => Array.from({ length: 10 }, (_, i) => 'a' + SR.day() + '-' + i);
  /* Box capacities must match the picture exactly, colour by colour. */
  SR.fair = l => { const a = l.pal.map(() => 0); for (const c of l.grid) if (!(c in a)) return false; else a[c]++; for (const q of l.q) for (const b of q) a[b.c] -= b.need; return a.every(v => v === 0); };
  SR.remember = (id, l) => remote.set(id, l);

  /* Photo -> 88 x 88 cells in a few clear colours. Runs on the phone; the photo is never sent anywhere. */
  SR.fromPixels = function (px, nc) {
    const D = (a, b) => 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2, cs = [px[0]];
    while (cs.length < nc) { let bd = -1, bp; for (let i = 0; i < px.length; i += 3) { let m = 1e9; for (const c of cs) m = Math.min(m, D(px[i], c)); if (m > bd) { bd = m; bp = px[i]; } } if (bd < 900) break; cs.push(bp); }
    const g = Array(px.length).fill(0);
    for (let t = 0; t < 10; t++) { const s = cs.map(() => [0, 0, 0, 0]); px.forEach((p, k) => { let b = 0, bd = 1e9; cs.forEach((c, j) => { const v = D(p, c); if (v < bd) { bd = v; b = j; } }); g[k] = b; for (let z = 0; z < 3; z++) s[b][z] += p[z]; s[b][3]++; }); s.forEach((v, j) => { if (v[3]) cs[j] = [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; }); }
    /* two passes of 3 x 3 majority turn photo noise into patches that can be played */
    let h = g; for (let t = 0; t < 2; t++) { const o = h.slice(); for (let y = 0; y < SR.G; y++) for (let x = 0; x < SR.G; x++) { const n = {}; let bc = h[y * SR.G + x], bn = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= SR.G || Y >= SR.G) continue; const c = h[Y * SR.G + X]; n[c] = (n[c] || 0) + 1; if (n[c] > bn) { bn = n[c]; bc = c; } } o[y * SR.G + x] = bc; } h = o; }
    return SR.finish({ g: h, pal: cs.map(c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')), cat: 'made' });
  };
  SR.addMade = function (art, name, d) { const m = SR.sv.mine, ks = Object.keys(m); if (ks.length >= 12) return null; if (art.pal.length < 2) return null; const id = 'p' + Date.now().toString(36); m[id] = { n: String(name).slice(0, 30), pal: art.pal, g: SR.rle(art.g), d: d || 11, t: Date.now() }; return id; };
})(globalThis.SR);
