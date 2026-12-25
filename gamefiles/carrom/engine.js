/* Carrom: table physics, rules and computer player. No drawing here. Units: the playing square is 740 by 740.
   Pieces: 0 striker, 1 to 9 white, 10 to 18 black, 19 queen. A pocketed piece has on = 0. */
(root => {
  'use strict';
  const S = 740, R = 15.5, RS = 20.5, HOLE = 24, LINE = 104, XMIN = 124, XMAX = S - 124, DT = 1 / 240, DRAG = 620, MASS = 2.6, BOUNCE = .78, HIT = .93;
  const HOLES = [[0, 0], [S, 0], [0, S], [S, S]].map(([x, y]) => [x ? S - 21 : 21, y ? S - 21 : 21]), POW = 1750;
  const kind = i => i === 0 ? 's' : i < 10 ? 'w' : i < 19 ? 'b' : 'q', radius = i => i ? R : RS;
  const setup = () => { const p = Array.from({ length: 20 }, () => ({ x: 0, y: 0, on: 0 })), c = S / 2, put = (i, a, r) => { p[i] = { x: c + Math.cos(a) * r, y: c + Math.sin(a) * r, on: 1 }; }; put(19, 0, 0); let w = 1, b = 10; const D = R * 2 + .4; for (let k = 0; k < 6; k++) put(k % 2 ? b++ : w++, k * Math.PI / 3 + Math.PI / 6, D); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + Math.PI / 6; put(k % 2 ? w++ : b++, a, k % 2 ? D * 1.7321 : D * 2); } while (w < 10) put(w++, 0, 0); return p; };
  const base = seat => seat > 0 ? S - LINE : LINE;
  /* one shot, run to the end. track(p) is called about 60 times a second when given */
  const world = (p, x, seat, ang, pow) => {
    const q = p.map((o, i) => ({ x: o.x, y: o.y, on: o.on, vx: 0, vy: 0, r: radius(i), m: i ? 1 : MASS })), v = pow * POW; Object.assign(q[0], { x, y: base(seat), on: 1, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v });
    const got = [], w = { q, got, hits: 0, wall: 0, t: 0, first: -1 };
    w.step = () => {
      let live = false; w.t += DT;
      for (let i = 0; i < 20; i++) { const a = q[i]; if (!a.on) continue; const s = Math.hypot(a.vx, a.vy); if (s > 0) { const n = Math.max(0, s - DRAG * DT) / s; a.x += a.vx * DT; a.y += a.vy * DT; a.vx *= n; a.vy *= n; if (n > 0) live = true;
        for (const h of HOLES) if (Math.hypot(a.x - h[0], a.y - h[1]) < HOLE) { a.on = 0; a.vx = a.vy = 0; got.push(i); break; } if (!a.on) continue;
        if (a.x < a.r) { a.x = a.r; a.vx = Math.abs(a.vx) * BOUNCE; w.wall++; } else if (a.x > S - a.r) { a.x = S - a.r; a.vx = -Math.abs(a.vx) * BOUNCE; w.wall++; } if (a.y < a.r) { a.y = a.r; a.vy = Math.abs(a.vy) * BOUNCE; w.wall++; } else if (a.y > S - a.r) { a.y = S - a.r; a.vy = -Math.abs(a.vy) * BOUNCE; w.wall++; } } }
      for (let i = 0; i < 20; i++) { const a = q[i]; if (!a.on) continue; const ma = a.vx || a.vy; for (let j = i + 1; j < 20; j++) { const b = q[j]; if (!b.on || !ma && !b.vx && !b.vy) continue; const dx = b.x - a.x, dy = b.y - a.y, d = a.r + b.r; if (dx > d || dx < -d || dy > d || dy < -d) continue; const l = Math.hypot(dx, dy); if (l >= d) continue; const nx = l ? dx / l : 1, ny = l ? dy / l : 0, M = a.m + b.m, o = d - l; a.x -= nx * o * b.m / M; a.y -= ny * o * b.m / M; b.x += nx * o * a.m / M; b.y += ny * o * a.m / M; const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv <= 0) continue; const J = (1 + HIT) * rv / M; a.vx -= J * b.m * nx; a.vy -= J * b.m * ny; b.vx += J * a.m * nx; b.vy += J * a.m * ny; live = true; if (i === 0 && w.first < 0) w.first = j; w.hits = Math.max(w.hits, rv); } }
      return live && w.t < 12;
    };
    return w;
  };
  const shoot = (p, x, seat, ang, pow) => { const w = world(p, x, seat, ang, pow); while (w.step()); return { p: w.q.map(o => ({ x: o.x, y: o.y, on: o.on })), got: w.got }; };
  const clearAt = (p, x, y, r, skip = -1) => p.every((o, i) => i === 0 || i === skip || !o.on || Math.hypot(o.x - x, o.y - y) >= r + R);
  const centre = (p, i) => { for (let r = 0; r < 300; r += 6) for (let k = 0; k < (r ? 16 : 1); k++) { const x = S / 2 + Math.cos(k * Math.PI / 8) * r, y = S / 2 + Math.sin(k * Math.PI / 8) * r; if (clearAt(p, x, y, R + .3, i)) { p[i] = { x, y, on: 1 }; return; } } };
  const left = (p, side) => { let n = 0; for (let i = side > 0 ? 1 : 10; i < (side > 0 ? 10 : 19); i++) n += p[i].on; return n; };
  /* who: 1 white, -1 black. queen: 0 on the table, 2 or -2 waiting for a cover, 1 or -1 won. Returns the next state. */
  const rule = (g, p, got) => {
    p = p.map(o => ({ ...o })); p[0].on = 0; const me = g.who, mine = got.filter(i => kind(i) === (me > 0 ? 'w' : 'b')), foul = got.includes(0), took = got.includes(19), say = []; let queen = g.queen, again = mine.length > 0;
    const back = n => { for (let i = me > 0 ? 1 : 10; i < (me > 0 ? 10 : 19) && n; i++) if (!p[i].on) { centre(p, i); n--; } };
    const before = left(g.p, me);
    if (foul) { again = false; back(mine.length + 1); if (took || queen === me * 2) { centre(p, 19); queen = 0; } say.push('foul'); }
    else {
      if (queen === me * 2) { if (mine.length) { queen = me; say.push('cover'); } else { centre(p, 19); queen = 0; say.push('uncovered'); } }
      if (took) { if (before === 9 && !mine.length) { centre(p, 19); say.push('early'); } else if (mine.length) { queen = me; say.push('cover'); } else { queen = me * 2; again = true; say.push('queen'); } }
    }
    /* the last piece may not go in while the queen is still open */
    for (const s of [me, -me]) if (!left(p, s) && queen !== 1 && queen !== -1) { const i = [...got].reverse().find(i => kind(i) === (s > 0 ? 'w' : 'b')); if (i !== undefined) { centre(p, i); say.push('last'); again = false; if (queen === me * 2) { centre(p, 19); queen = 0; } } }
    let win = 0; if (!left(p, me)) win = me; else if (!left(p, -me)) win = -me;
    const pts = win ? left(p, -win) + (queen === win ? 3 : 0) : 0;
    return { p, queen, who: win || again ? me : -me, win, pts, say, again, mine: mine.length, theirs: got.filter(i => i && i < 19).length - mine.length };
  };
  const score = (g, r) => { const n = rule(g, r.p, r.got), me = g.who; let v = n.win === me ? 900 : n.win ? -900 : 0; v += n.mine * 100 - n.theirs * 80 - (n.say.includes('foul') ? 160 : 0) + (n.queen === me ? g.queen === me ? 0 : 130 : n.queen === me * 2 ? 60 : 0) - (n.say.includes('last') ? 120 : 0) + (n.again ? 30 : 0);
    for (let i = 1; i < 19; i++) if (n.p[i].on) { const d = Math.min(...HOLES.map(h => Math.hypot(h[0] - n.p[i].x, h[1] - n.p[i].y))); v += (kind(i) === (me > 0 ? 'w' : 'b') ? 1 : -1) * Math.max(0, 260 - d) * .03; } return v; };
  const seg = (ax, ay, bx, by, px, py) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - px, ay + dy * t - py); };
  const LEVEL = { easy: { n: 10, err: .075, pick: 4 }, medium: { n: 30, err: .028, pick: 2 }, hard: { n: 130, err: .004, pick: 1 }, hint: { n: 110, err: 0, pick: 1 } };
  const think = (g, { n, err, pick }, ms = 1800) => {
    const { p, who, seat } = g, end = Date.now() + ms, y0 = base(seat), list = [], own = []; for (let i = 1; i < 20; i++) if (p[i].on && (kind(i) === (who > 0 ? 'w' : 'b') || i === 19 && g.queen === 0 && left(p, who) < 9)) own.push(i);
    const spots = []; for (let x = XMIN; x <= XMAX; x += (XMAX - XMIN) / 12) if (clearAt(p, x, y0, RS)) spots.push(x);
    for (const i of own) for (const h of HOLES) { const o = p[i], dx = h[0] - o.x, dy = h[1] - o.y, l = Math.hypot(dx, dy), gx = o.x - dx / l * (R + RS), gy = o.y - dy / l * (R + RS); if (gx < RS || gy < RS || gx > S - RS || gy > S - RS) continue; if (p.some((q, k) => k && k !== i && q.on && seg(o.x, o.y, h[0], h[1], q.x, q.y) < R * 1.9)) continue;
      for (const x of spots) { const ax = gx - x, ay = gy - y0, d = Math.hypot(ax, ay), cos = (ax * dx + ay * dy) / (d * l); if (cos < .25) continue; if (p.some((q, k) => k && k !== i && q.on && seg(x, y0, gx, gy, q.x, q.y) < R + RS - 1)) continue; const need = Math.sqrt(2 * DRAG * (l + 40)) / cos * (MASS + 1) / (MASS * (1 + HIT)), v = Math.sqrt(need * need + 2 * DRAG * d); list.push({ x, a: Math.atan2(ay, ax), w: Math.min(1, v / POW * 1.08), q: cos * 2 - l / 700 - d / 1400 + (i === 19 ? .1 : 0) }); } }
    list.sort((a, b) => b.q - a.q); const tries = list.slice(0, n); for (const t of tries.slice(0, n > 40 ? 20 : 0)) tries.push({ ...t, w: Math.min(1, t.w * 1.25) });
    const cx = own.length ? own : [19]; for (let k = 0; k < Math.max(6, n / 6); k++) { const o = p[cx[k % cx.length]], x = spots[Math.floor(Math.random() * spots.length)] ?? S / 2; tries.push({ x, a: Math.atan2(o.y - y0, o.x - x) + (Math.random() - .5) * .06, w: .55 + Math.random() * .45 }); }
    const r = []; for (const t of tries) { r.push({ ...t, v: score(g, shoot(p, t.x, seat, t.a, t.w)) }); if (Date.now() > end) break; } r.sort((a, b) => b.v - a.v);
    const c = r[Math.floor(Math.random() * Math.min(pick, r.length))], nz = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; return { x: c.x, a: c.a + nz() * err, w: Math.max(.12, Math.min(1, c.w * (1 + nz() * err * 2))), v: c.v };
  };
  root.ApneCarrom = { S, R, RS, HOLE, HOLES, XMIN, XMAX, DT, kind, setup, base, world, shoot, rule, left, clearAt, think, LEVEL, answer: m => think(m.g, LEVEL[m.level], m.quick ? 500 : 1500) };
  if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => postMessage({ id: e.data.id, r: root.ApneCarrom.answer(e.data) });
})(typeof self !== 'undefined' ? self : globalThis);
