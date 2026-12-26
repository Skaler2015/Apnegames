/* Carrom for Apne Games: table physics, rules, the computer players and the tests for shot puzzles. No drawing here.
   The playing square is 740 by 740. Pieces: 0 striker, 1 to 9 white, 10 to 18 black, 19 queen. A pocketed piece has on = 0.
   The physics uses only plus, minus, times, divided by and square roots, so every device gets the same result. app/lib/carrom.php holds the same steps for online games. */
(root => {
  'use strict';
  const S = 740, R = 15.5, RS = 20.5, HOLE = 24, LINE = 104, XMIN = 124, XMAX = S - 124, DT = 1 / 240, DRAG = 620, MASS = 2.6, BOUNCE = .78, HIT = .93, POW = 1750, sq = Math.sqrt;
  const HOLES = [[21, 21], [S - 21, 21], [21, S - 21], [S - 21, S - 21]], r2 = v => Math.floor(v * 100 + .5) / 100;
  const kind = i => i === 0 ? 's' : i < 10 ? 'w' : i < 19 ? 'b' : 'q', radius = i => i ? R : RS, len = (x, y) => sq(x * x + y * y);
  /* seats: 0 at the bottom, then 1 right, 2 top, 3 left. A shot is always described as its own player sees it. */
  const toAbs = (seat, x, y) => seat === 0 ? [x, y] : seat === 1 ? [y, S - x] : seat === 2 ? [S - x, S - y] : [S - y, x], toLoc = (seat, x, y) => toAbs((4 - seat) % 4, x, y), vec = (seat, x, y) => seat === 0 ? [x, y] : seat === 1 ? [y, -x] : seat === 2 ? [-x, -y] : [-y, x];
  const DIR = [...Array(16).keys()].map(k => [r2(Math.cos(k * Math.PI / 8) * 100) / 100, r2(Math.sin(k * Math.PI / 8) * 100) / 100]), NONE = () => Array.from({ length: 20 }, () => ({ x: 0, y: 0, on: 0 }));
  /* k: pieces of each colour, 9 in a full game and 5 in a short one */
  const setup = (k = 9) => {
    const p = NONE(), D = R * 2 + .4, put = (i, a, r) => { p[i] = { x: r2(S / 2 + Math.cos(a) * r), y: r2(S / 2 + Math.sin(a) * r), on: 1 }; }; let w = 1, b = 10; put(19, 0, 0); for (let j = 0; j < 6; j++) put(j % 2 ? b++ : w++, j * Math.PI / 3 + Math.PI / 6, D);
    if (k === 5) for (let j = 0; j < 4; j++) put(j % 2 ? b++ : w++, j * Math.PI / 2 + Math.PI / 4, D * 2); else for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6 + Math.PI / 6; put(j % 2 ? w++ : b++, a, j % 2 ? D * 1.7321 : D * 2); } return p;
  };
  /* the shot of a player: x along the own base line, angle and power. Up is -90 degrees. */
  const aim = (seat, x, a, w) => { const [vx, vy] = vec(seat, r2(Math.cos(a) * w * POW), r2(Math.sin(a) * w * POW)), [X, Y] = toAbs(seat, r2(x), S - LINE); return { x: X, y: Y, vx, vy }; };
  /* one shot, run to the end */
  const world = (p, shot) => {
    const q = p.map((o, i) => ({ x: o.x, y: o.y, on: o.on, vx: 0, vy: 0, r: radius(i), m: i ? 1 : MASS })); Object.assign(q[0], { x: shot.x, y: shot.y, on: 1, vx: shot.vx, vy: shot.vy });
    const w = { q, got: [], falls: [], imp: 0, at: null, first: -1, bank: false, walls: Array(20).fill(0), by: Array(20).fill(-1), n: 0 };
    w.step = () => {
      let live = false; w.n++;
      for (let i = 0; i < 20; i++) {
        const a = q[i]; if (!a.on) continue; const s = sq(a.vx * a.vx + a.vy * a.vy); if (!(s > 0)) continue;
        const d = s - DRAG * DT, n = d > 0 ? d / s : 0; a.x += a.vx * DT; a.y += a.vy * DT; a.vx *= n; a.vy *= n; if (n > 0) live = true;
        for (const h of HOLES) { const x = a.x - h[0], y = a.y - h[1]; if (x * x + y * y < HOLE * HOLE) { a.on = 0; w.falls.push({ i, x: a.x, y: a.y, h }); a.vx = a.vy = 0; w.got.push(i); break; } } if (!a.on) continue;
        let b = false; if (a.x < a.r) { a.x = a.r; if (a.vx < 0) a.vx = -a.vx; a.vx *= BOUNCE; b = true; } else if (a.x > S - a.r) { a.x = S - a.r; if (a.vx > 0) a.vx = -a.vx; a.vx *= BOUNCE; b = true; } if (a.y < a.r) { a.y = a.r; if (a.vy < 0) a.vy = -a.vy; a.vy *= BOUNCE; b = true; } else if (a.y > S - a.r) { a.y = S - a.r; if (a.vy > 0) a.vy = -a.vy; a.vy *= BOUNCE; b = true; }
        if (b) { w.walls[i]++; if (s > w.imp) { w.imp = s * .7; w.at = [a.x, a.y]; } }
      }
      for (let i = 0; i < 20; i++) {
        const a = q[i]; if (!a.on) continue;
        for (let j = i + 1; j < 20; j++) {
          const b = q[j]; if (!b.on || a.vx === 0 && a.vy === 0 && b.vx === 0 && b.vy === 0) continue; const dx = b.x - a.x, dy = b.y - a.y, d = a.r + b.r; if (dx > d || dx < -d || dy > d || dy < -d) continue; const l = sq(dx * dx + dy * dy); if (l >= d) continue;
          const nx = l > 0 ? dx / l : 1, ny = l > 0 ? dy / l : 0, M = a.m + b.m, o = d - l; a.x -= nx * o * b.m / M; a.y -= ny * o * b.m / M; b.x += nx * o * a.m / M; b.y += ny * o * a.m / M;
          const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv <= 0) continue; const J = (1 + HIT) * rv / M; a.vx -= J * b.m * nx; a.vy -= J * b.m * ny; b.vx += J * a.m * nx; b.vy += J * a.m * ny;
          if (rv > w.imp) { w.imp = rv; w.at = [(a.x + b.x) / 2, (a.y + b.y) / 2]; } if (!i && w.first < 0) { w.first = j; w.bank = w.walls[0] > 0; } w.by[j] = i; if (i) w.by[i] = j;
        }
      }
      return live && w.n < 2880;
    };
    w.end = () => q.map(o => ({ x: r2(o.x), y: r2(o.y), on: o.on }));
    return w;
  };
  const shoot = (p, shot) => { const w = world(p, shot); while (w.step()); return { p: w.end(), got: w.got, w }; };
  const clearAt = (p, x, y, r, skip = -1) => { const d = (r + R) * (r + R); for (let i = 1; i < 20; i++) if (i !== skip && p[i].on && (p[i].x - x) * (p[i].x - x) + (p[i].y - y) * (p[i].y - y) < d) return false; return true; };
  const centre = (p, i) => { for (let r = 0; r < 300; r += 6) for (let k = 0; k < (r ? 16 : 1); k++) { const x = r2(S / 2 + DIR[k][0] * r), y = r2(S / 2 + DIR[k][1] * r); if (clearAt(p, x, y, R + .3, i)) { p[i] = { x, y, on: 1 }; return; } } };
  const left = (p, side) => { let n = 0; for (let i = side > 0 ? 1 : 10; i < (side > 0 ? 10 : 19); i++) n += p[i].on; return n; };
  /* games without own colours: value of white, black and queen, whether the queen needs a cover, and the points that win (0: until the table is empty) */
  const OPEN = { point: { w: 20, b: 10, q: 50, cover: 1, to: 160, off: 10 }, free: { w: 1, b: 1, q: 1, cover: 0, to: 10, off: 0 }, solo: { w: 1, b: 1, q: 1, cover: 1, to: 0, off: 0 }, five: { w: 20, b: 10, q: 50, cover: 0, to: 1e9, off: 10 } };
  /* g: { v, k, p, who: 1 white or -1 black, queen, sc: [white, black], foul: pieces to give back, early: queen at any time }
     queen: 0 on the table, 2 or -2 waiting for a cover, 1 or -1 won. Returns the next state. */
  const rule = (g, p, got) => {
    p = p.map(o => ({ ...o })); p[0].on = 0; const me = g.who, O = OPEN[g.v], sc = [...(g.sc || [0, 0])], foul = got.includes(0), took = got.includes(19), say = []; let queen = g.queen, win = 0;
    if (O) {
      const K = me > 0 ? 0 : 1, mine = got.filter(i => i && i < 19); let again = mine.length > 0 || took, v = 0; const rest = () => { let n = 0; for (let i = 1; i < 19; i++) n += p[i].on; return n; };
      if (foul) { again = false; for (const i of mine) centre(p, i); if (took || queen === me * 2) { centre(p, 19); queen = 0; } sc[K] = Math.max(0, sc[K] - O.off * (g.foul || 1)); say.push('foul'); }
      else {
        for (const i of mine) v += i < 10 ? O.w : O.b; const cover = mine.length > 0 || !O.cover || !rest(); if (queen === me * 2) { if (cover) { queen = me; v += O.q; say.push('cover'); } else { centre(p, 19); queen = 0; say.push('uncovered'); } }
        if (took) { if (cover) { queen = me; v += O.q; say.push(O.cover ? 'cover' : 'took'); } else { queen = me * 2; say.push('queen'); } }
      }
      sc[K] += v; const empty = !rest() && !p[19].on && Math.abs(queen) !== 2; if (sc[K] >= O.to && O.to) win = me; else if (empty) win = O.to ? sc[0] === sc[1] ? queen || me : sc[0] > sc[1] ? 1 : -1 : me;
      return { p, queen, sc, who: win || again ? me : -me, win, pts: win ? 1 : 0, say, again, mine: mine.length + (took && !foul ? 1 : 0), theirs: 0, val: v };
    }
    const mine = got.filter(i => kind(i) === (me > 0 ? 'w' : 'b')); let again = mine.length > 0; const from = me > 0 ? 1 : 10, k = g.k || 9;
    const back = n => { for (let i = from; i < from + k && n > 0; i++) if (!p[i].on) { centre(p, i); n--; } }, before = left(g.p, me);
    if (foul) { again = false; back(mine.length + (g.foul || 1)); if (took || queen === me * 2) { centre(p, 19); queen = 0; } say.push('foul'); }
    else {
      if (queen === me * 2) { if (mine.length) { queen = me; say.push('cover'); } else { centre(p, 19); queen = 0; say.push('uncovered'); } }
      if (took) { if (before === k && !mine.length && !g.early) { centre(p, 19); say.push('early'); } else if (mine.length) { queen = me; say.push('cover'); } else { queen = me * 2; again = true; say.push('queen'); } }
    }
    /* the last piece may not go in while the queen is still open */
    for (const s of [me, -me]) if (!left(p, s) && queen !== 1 && queen !== -1) { let i = 0; for (const j of got) if (kind(j) === (s > 0 ? 'w' : 'b')) i = j; if (i) { centre(p, i); say.push('last'); again = false; if (queen === me * 2) { centre(p, 19); queen = 0; } } }
    if (!left(p, me)) win = me; else if (!left(p, -me)) win = -me;
    return { p, queen, sc, who: win || again ? me : -me, win, pts: win ? left(p, -win) + (queen === win ? 3 : 0) : 0, say, again, mine: mine.length, theirs: got.filter(i => i && i < 19).length - mine.length, val: 0 };
  };

  /* ---------- computer ---------- */
  const near = (p, i) => { let m = 1e9; for (const h of HOLES) m = Math.min(m, len(h[0] - p[i].x, h[1] - p[i].y)); return m; };
  const seg = (ax, ay, bx, by, px, py) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return len(ax + dx * t - px, ay + dy * t - py); };
  const LEVEL = { beginner: { n: 6, err: .13, pick: 5 }, easy: { n: 10, err: .075, pick: 4 }, medium: { n: 30, err: .028, pick: 2 }, hard: { n: 130, err: .004, pick: 1 }, expert: { n: 190, err: .0022, pick: 1, far: 1 }, master: { n: 260, err: .0007, pick: 1, far: 1.4 }, hint: { n: 150, err: 0, pick: 1 } };
  const free = (p, ax, ay, bx, by, d, a = 0, b = 0) => { for (let k = 1; k < 20; k++) if (k !== a && k !== b && p[k].on && seg(ax, ay, bx, by, p[k].x, p[k].y) < d) return false; return true; };
  const own = g => { const l = []; for (let i = 1; i < 20; i++) if (g.p[i].on && (OPEN[g.v] ? g.queen === 0 || i < 19 : kind(i) === (g.who > 0 ? 'w' : 'b') || i === 19 && g.queen === 0 && (g.early || left(g.p, g.who) < (g.k || 9)))) l.push(i); return l; };
  /* shots that a good player would see. Everything is turned so that the player sits at the bottom. */
  const ideas = (g, st = {}) => {
    const { p } = g, y0 = S - LINE, list = [], spots = []; for (let x = XMIN; x <= XMAX; x += (XMAX - XMIN) / 12) if (clearAt(p, x, y0, RS)) spots.push(x);
    const speed = (l, cos, d) => { const need = sq(2 * DRAG * (l + 40)) / cos * (MASS + 1) / (MASS * (1 + HIT)); return sq(need * need + 2 * DRAG * d); };
    for (const i of own(g)) for (let h = 0; h < 4; h++) {
      const o = p[i], H = HOLES[h], dx = H[0] - o.x, dy = H[1] - o.y, l = len(dx, dy) || 1, gx = o.x - dx / l * (R + RS), gy = o.y - dy / l * (R + RS), worth = i === 19 ? .1 + (st.queen || 0) : 0;
      if (gx >= RS && gy >= RS && gx <= S - RS && gy <= S - RS && free(p, o.x, o.y, H[0], H[1], R * 1.9, i)) for (const x of spots) {
        const ax = gx - x, ay = gy - y0, d = len(ax, ay) || 1, cos = (ax * dx + ay * dy) / (d * l);
        if (cos > .25 && !(g.fwd && ay > -8) && free(p, x, y0, gx, gy, R + RS - 1, i)) list.push({ x, a: Math.atan2(ay, ax), w: Math.min(1, speed(l, cos, d) / POW * 1.08), q: cos * 2 - l / 700 - d / 1400 + worth, i, h });
        /* the striker by way of a side or the far wall */
        for (const W of [0, 1, 2]) { const D1 = W === 0 ? x - RS : W === 1 ? S - RS - x : y0 - RS, D2 = (W === 0 ? gx - RS : W === 1 ? S - RS - gx : gy - RS) / BOUNCE; if (D1 < 30 || D2 < 12) continue; const along = W < 2 ? gy - y0 : gx - x, f = D1 / (D1 + D2), hx = W === 0 ? RS : W === 1 ? S - RS : x + along * f, hy = W < 2 ? y0 + along * f : RS; if (hx < RS + 40 && W === 2 || hx > S - RS - 40 && W === 2 || hy < 70 || hy > S - 40) { if (W < 2 || hx < 70 || hx > S - 70) continue; }
          const bx = gx - hx, by = gy - hy, e = len(bx, by) || 1, c = (bx * dx + by * dy) / (e * l); if (c < .4 || g.fwd && hy > y0 - 8 || !free(p, x, y0, hx, hy, R + RS - 1) || !free(p, hx, hy, gx, gy, R + RS - 1, i)) continue; const t = len(hx - x, hy - y0); list.push({ x, a: Math.atan2(hy - y0, hx - x), w: Math.min(1, speed(l, c, t + e) / POW * 1.25), q: c * 1.4 - .75 + (st.bank || 0) - (l + t + e) / 1500 + worth, i, h, bank: 1 }); }
      }
      /* the piece itself by way of a wall */
      if (l > 200) for (const W of [0, 1, 2]) { const D1 = W === 0 ? o.x - R : W === 1 ? S - R - o.x : o.y - R, D2 = (W === 0 ? H[0] - R : W === 1 ? S - R - H[0] : H[1] - R) / BOUNCE; if (D1 < 20 || D2 < 200) continue; const along = W < 2 ? H[1] - o.y : H[0] - o.x, f = D1 / (D1 + D2), hx = W === 0 ? R : W === 1 ? S - R : o.x + along * f, hy = W < 2 ? o.y + along * f : R, bx = hx - o.x, by = hy - o.y, e = len(bx, by) || 1, tx = o.x - bx / e * (R + RS), ty = o.y - by / e * (R + RS); if (tx < RS || ty < RS || tx > S - RS || ty > S - RS || !free(p, o.x, o.y, hx, hy, R * 1.9, i) || !free(p, hx, hy, H[0], H[1], R * 1.9, i)) continue;
        for (const x of spots) { const ax = tx - x, ay = ty - y0, d = len(ax, ay) || 1, c = (ax * bx + ay * by) / (d * e); if (c > .4 && !(g.fwd && ay > -8) && free(p, x, y0, tx, ty, R + RS - 1, i)) list.push({ x, a: Math.atan2(ay, ax), w: Math.min(1, speed(e + len(H[0] - hx, H[1] - hy), c, d) / POW * 1.3), q: c * 1.4 - .9 + (st.bank || 0) - (e + d) / 1500 + worth, i, h, bank: 1 }); } }
    }
    list.sort((a, b) => b.q - a.q); return { list, spots };
  };
  const score = (g, r, st, far) => {
    const n = rule(g, r.p, r.got), me = g.who; let v = n.win === me ? 900 : n.win ? -900 : 0;
    if (OPEN[g.v]) { v += n.val / OPEN[g.v].w * 100 - (n.say.includes('foul') ? 160 : 0) + (n.queen === me * 2 ? 60 : 0) + (n.again ? 30 : 0); for (let i = 1; i < 20; i++) if (n.p[i].on) v += (n.again ? 1 : -1) * Math.max(0, 260 - near(n.p, i)) * .02; }
    else { v += n.mine * 100 - n.theirs * 80 - (n.say.includes('foul') ? 160 : 0) + (n.queen === me ? g.queen === me ? 0 : 130 + (st.queen || 0) * 100 : n.queen === me * 2 ? 60 : 0) - (n.say.includes('last') ? 120 : 0) + (n.again ? 30 : 0); for (let i = 1; i < 19; i++) if (n.p[i].on) v += (kind(i) === (me > 0 ? 'w' : 'b') ? 1 : -1) * Math.max(0, 260 - near(n.p, i)) * .03; }
    if (far && !n.win) { const t = n.again ? n.p : n.p.map(o => ({ ...o, x: S - o.x, y: S - o.y })), b = ideas({ ...g, p: t, who: n.who, queen: n.queen }).list[0]; v += (n.again ? 1 : -1) * far * 45 * (b ? Math.max(0, b.q) : 0); } return v;
  };
  /* g has the player at the bottom */
  const think = (g, { n, err, pick, far }, ms = 1800, st = {}) => {
    const { p } = g, end = Date.now() + ms, y0 = S - LINE, { list, spots } = ideas(g, st), l = own(g), tries = list.slice(0, n); for (const t of tries.slice(0, n > 40 ? 24 : 0)) tries.push({ ...t, w: Math.min(1, t.w * 1.25) });
    for (let k = 0; k < Math.max(6, n / 6); k++) { const i = l.length ? l[k % l.length] : 19, o = p[i], x = spots.length ? spots[Math.floor(Math.random() * spots.length)] : S / 2; let a = Math.atan2(o.y - y0, o.x - x) + (Math.random() - .5) * .06; if (g.fwd && Math.sin(a) > -.05) a = -Math.PI / 2 + (Math.random() - .5); tries.push({ x, a, w: .55 + Math.random() * .45, i, h: -1 }); }
    const r = []; for (const t of tries) { const w = Math.min(1, t.w * (st.hard || 1)); r.push({ ...t, w, v: score(g, shoot(p, aim(0, t.x, t.a, w)), st, 0) + (t.bank ? (st.bank || 0) * 25 : 0) }); if (Date.now() > end) break; } r.sort((a, b) => b.v - a.v);
    if (far) { const top = r.slice(0, 8); for (const t of top) { if (Date.now() > end + 400) break; t.v = score(g, shoot(p, aim(0, t.x, t.a, t.w)), st, far); } top.sort((a, b) => b.v - a.v); r.splice(0, top.length, ...top); }
    const c = r[Math.floor(Math.random() * Math.min(pick, r.length))], nz = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; let a = c.a + nz() * err; if (g.fwd && Math.sin(a) > -.03) a = c.a; return { x: c.x, a, w: Math.max(.12, Math.min(1, c.w * (1 + nz() * err * 2))), v: c.v, i: c.i, h: c.h, bank: c.bank || 0 };
  };
  const turned = (p, seat) => p.map(o => { const [x, y] = toLoc(seat, o.x, o.y); return { x, y, on: o.on }; });

  /* ---------- puzzles and exercises: is this shot what was asked for? ----------
     t: 'pot' all white pieces, 'bank' by way of a wall, 'combo' with the help of another piece, 'queen' the queen and a cover, 'stop' a piece rests in the ring z = [piece, x, y, r], 'open' the pieces lie apart */
  const judge = (z, before, res, shotNo) => {
    const { got, w, p } = res; if (got.includes(0)) return 'foul'; if (got.some(i => i > 9 && i < 19)) return 'black'; const whites = got.filter(i => i && i < 10);
    if (z.t === 'stop') { const [i, x, y, r] = z.z, o = p[i]; return o.on && len(o.x - x, o.y - y) <= r ? 'done' : 'miss'; } if (z.t === 'open') { let n = 0; for (let i = 1; i < 10; i++) if (p[i].on && len(p[i].x - S / 2, p[i].y - S / 2) > 95) n++; return n + whites.length >= z.need ? 'done' : 'miss'; }
    if (z.t === 'bank' && whites.some(i => !(w.walls[i] || w.bank && w.first === i))) return 'direct'; if (z.t === 'combo' && whites.length && whites.includes(w.first)) return 'direct'; if (z.t === 'queen' && got.includes(19) && !whites.length && shotNo >= z.n) return 'miss';
    if (z.t === 'queen' && !before[19].on && !whites.length) return 'cover'; if (z.t === 'queen' && whites.length && !left(p, 1) && p[19].on) return 'miss';
    if (!left(p, 1) && !p[19].on) return 'done'; return shotNo >= z.n ? 'miss' : 'go';
  };
  /* text form of a position: piece, x and y in steps of one unit */
  const pack = p => p.map((o, i) => i && o.on ? i.toString(36) + Math.round(o.x).toString(36).padStart(2, '0') + Math.round(o.y).toString(36).padStart(2, '0') : '').join(''), unpack = t => { const p = NONE(); for (const m of t.match(/.{5}/g) || []) p[parseInt(m[0], 36)] = { x: parseInt(m.slice(1, 3), 36), y: parseInt(m.slice(3), 36), on: 1 }; return p; };
  /* pieces thrown on the table, the same for the same seed */
  const scatter = (seed, nw, nb, q) => { let a = seed | 0; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, p = NONE(), put = i => { for (let k = 0; k < 200; k++) { const x = 60 + Math.floor(rnd() * 621), y = 60 + Math.floor(rnd() * 470); if (clearAt(p, x, y, R + 6, i)) { p[i] = { x, y, on: 1 }; return; } } }; for (let i = 0; i < nw; i++) put(1 + i); for (let i = 0; i < nb; i++) put(10 + i); if (q) put(19); return p; };
  root.ApneCarrom = { S, R, RS, LINE, HOLE, HOLES, XMIN, XMAX, DT, POW, BOUNCE, OPEN, LEVEL, kind, setup, aim, world, shoot, rule, left, clearAt, centre, think, ideas, judge, pack, unpack, scatter, toAbs, toLoc, vec, turned, NONE, answer: m => think({ ...m.g, p: turned(m.g.p, m.seat || 0) }, LEVEL[m.level], m.quick ? 500 : 1500, m.st) };
  if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => postMessage({ id: e.data.id, r: root.ApneCarrom.answer(e.data) });
})(typeof self !== 'undefined' ? self : globalThis);
