/* Drawing only. Nothing in this file changes the rules' state. */
(function (SR) {
  const G = SR.G, N = SR.N, V = SR.view = {}, TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rgbOf = h => SR.rgb(h);
  SR.tint = (h, k) => 'rgb(' + rgbOf(h).map(v => clamp(v * k | 0, 0, 255)).join() + ')';
  const NOISE = new Uint8Array(128 * 128); { const r = SR.rng(99); for (let i = 0; i < NOISE.length; i++) NOISE[i] = SR.rnd(r) * 256; }
  const noise = (x, y) => NOISE[(y & 127) << 7 | x & 127];
  const QUAL = [{ q: 1, p: 420, g: .3 }, { q: 2, p: 900, g: .6 }, { q: 3, p: 1600, g: 1 }, { q: 4, p: 2400, g: 1.4 }];
  const Font = z => `800 ${z}px "Baloo 2",system-ui,sans-serif`;

  /* ---- grain board: each cell is drawn as q x q grains, with cell borders softened into natural edges ---- */
  let shine = 0;
  SR.board = (a, q) => makeBoard(a.g, a.g, a.pal, null, q);
  function makeBoard(grid, art, pal, hard, q) {
    const S = G * q, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S), D = im.data, cls = new Int8Array(S * S), col = pal.map(rgbOf);
    D.fill(255);
    const at = (i, j) => grid[clamp(j, 0, G - 1) * G + clamp(i, 0, G - 1)], sum = new Float32Array(14);
    function paint(ci0, cj0, ci1, cj1) {
      const x0 = Math.max(0, (ci0 - 1) * q), y0 = Math.max(0, (cj0 - 1) * q), x1 = Math.min(S, (ci1 + 2) * q), y1 = Math.min(S, (cj1 + 2) * q);
      for (let y = y0; y < y1; y++) for (let X = x0; X < x1; X++) {
        const u = (X + .5) / q - .5, v = (y + .5) / q - .5, i = Math.floor(u), j = Math.floor(v), a = at(i, j), b = at(i + 1, j), e = at(i, j + 1), f = at(i + 1, j + 1);
        let r = a;
        if (a !== b || a !== e || a !== f) {
          const n = (noise(X, y) / 255 - .5) * .34, s = clamp(u - i + n, 0, 1), t = clamp(v - j + (noise(y + 50, X) / 255 - .5) * .34, 0, 1);
          sum[a + 1] = sum[b + 1] = sum[e + 1] = sum[f + 1] = 0; sum[a + 1] += (1 - s) * (1 - t); sum[b + 1] += s * (1 - t); sum[e + 1] += (1 - s) * t; sum[f + 1] += s * t;
          if (sum[b + 1] > sum[r + 1]) r = b; if (sum[e + 1] > sum[r + 1]) r = e; if (sum[f + 1] > sum[r + 1]) r = f;
        }
        cls[y * S + X] = r;
      }
      for (let y = y0; y < y1; y++) for (let X = x0; X < x1; X++) {
        const p = y * S + X, o = p * 4, c0 = cls[p], n = noise(X * 3 + (y >> 5), y * 5 + (X >> 6)), cell = Math.floor(y / q) * G + Math.floor(X / q);
        const up = y > 0 ? cls[p - S] : 0, up2 = y > 1 ? cls[p - 2 * S] : 0, dn = y < S - 1 ? cls[p + S] : 0;
        if (c0 < 0) { D[o] = D[o + 1] = D[o + 2] = 0; D[o + 3] = up >= 0 && y > 0 ? 90 : up2 >= 0 && y > 1 ? 45 : 0; continue; } D[o + 3] = 255;
        const g = col[c0]; let k = .83 + (n & 31) * .0095, w = 0;
        if (up < 0) k += .16; if (dn < 0) k -= .2;
        if (n > (shine === 1 ? 236 : 250)) w = shine === 1 ? 90 : 46; if (shine === 2) { k += .06; w += 14; }
        const hc = hard ? hard[cell] : 0;
        if (hc === 1) { const lx = X % q, ly = y % q; k = k * .6 + (lx === 0 || ly === 0 ? .2 : 0) - (lx === q - 1 || ly === q - 1 ? .12 : 0); w = 26; }
        else if (hc > 1) { const cx = cell % G, cy = Math.floor(cell / G), z = hc === 2 ? (cx + cy * 2) % 9 < 2 ? .78 : .55 : cx % 6 === 0 || cy % 6 === 0 ? .9 : .66, m = hc === 2 ? [205, 238, 255] : cx % 6 === 0 || cy % 6 === 0 ? [214, 160, 60] : [44, 28, 48], b = hc === 2 ? 1 + (n & 15) * .006 : .9 + (n & 15) * .008; D[o] = clamp((g[0] * k * (1 - z) + m[0] * z) * b, 0, 255); D[o + 1] = clamp((g[1] * k * (1 - z) + m[1] * z) * b, 0, 255); D[o + 2] = clamp((g[2] * k * (1 - z) + m[2] * z) * b, 0, 255); continue; }
        D[o] = clamp(g[0] * k + w, 0, 255); D[o + 1] = clamp(g[1] * k + w, 0, 255); D[o + 2] = clamp(g[2] * k + w, 0, 255);
      }
      x.putImageData(im, 0, 0, x0, y0, x1 - x0, y1 - y0);
    }
    paint(0, 0, G - 1, G - 1);
    return { c, paint, q };
  }
  SR.artCanvas = (art, q) => makeBoard(art.g, art.g, art.pal, null, q).c;

  /* ---- symbols, so colour is never the only clue ---- */
  function sym(x, i, X, Y, s, fill, line) {
    x.beginPath(); const star = (n, k) => { for (let a = 0; a < n * 2; a++) { const t = a * Math.PI / n - Math.PI / 2, r = a % 2 ? s * k : s; x.lineTo(X + Math.cos(t) * r, Y + Math.sin(t) * r); } x.closePath(); }, pol = (n, o = 0) => { for (let a = 0; a < n; a++) { const t = a * TAU / n - Math.PI / 2 + o; x.lineTo(X + Math.cos(t) * s, Y + Math.sin(t) * s); } x.closePath(); };
    switch (i % 12) { case 0: x.arc(X, Y, s * .85, 0, TAU); break; case 1: pol(3); break; case 2: x.rect(X - s * .75, Y - s * .75, s * 1.5, s * 1.5); break; case 3: star(5, .45); break; case 4: pol(4); break; case 5: x.rect(X - s * .3, Y - s, s * .6, s * 2); x.rect(X - s, Y - s * .3, s * 2, s * .6); break; case 6: pol(6); break; case 7: star(4, .35); break; case 8: x.arc(X, Y, s * .9, .5, TAU - .5); x.arc(X + s * .5, Y, s * .6, TAU - .9, .9, true); break; case 9: pol(3, Math.PI); break; case 10: star(8, .6); break; case 11: x.rect(X - s, Y - s * .8, s * 2, s * .5); x.rect(X - s, Y + s * .3, s * 2, s * .5); }
    x.fillStyle = fill; x.strokeStyle = line; x.lineWidth = s * .32; x.lineJoin = 'round'; x.stroke(); x.fill();
  }

  /* ---- per-colour grain sprites ---- */
  function sprites(pal, d) {
    return pal.map((h, ci) => {
      const mk = (w, hh, f) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * d); c.height = Math.ceil(hh * d); const x = c.getContext('2d'); x.scale(d, d); f(x); return c; };
      const r = SR.rng(ci * 77 + 5), R = () => SR.rnd(r), dot = (x, a, b, s) => { x.fillStyle = SR.tint(h, .78 + R() * .42); x.beginPath(); x.ellipse(a, b, s, s * (.7 + R() * .3), R() * 3, 0, TAU); x.fill(); };
      const heap = Array.from({ length: 6 }, () => mk(10, 7, x => { for (let i = 0; i < 17; i++) { const a = 5 + (R() + R() - 1) * 4.6; dot(x, a, 6 - R() * (4.8 - Math.abs(a - 5) * .55), .75 + R() * .55); } }));
      const grain = Array.from({ length: 4 }, () => mk(4, 4, x => { dot(x, 2, 2, 1.1 + R() * .6); x.fillStyle = '#ffffff55'; x.fillRect(1.4, 1.1, .8, .6); }));
      const tex = mk(48, 48, x => { x.fillStyle = SR.tint(h, .92); x.fillRect(0, 0, 48, 48); for (let i = 0; i < 620; i++) dot(x, R() * 48, R() * 48, .7 + R() * .6); });
      return { heap, grain, tex };
    });
  }

  /* ---- skins: [name key, price, values]. The first of each kind is free. ---- */
  SR.SKINS = {
    frame: [['gold', 0, ['#fffaf0', '#ffe2ad', '#f3b94f', '#b8741c']], ['silver', 250, ['#ffffff', '#dfe6ee', '#a9b6c6', '#66758a']], ['rose', 300, ['#fff3f5', '#ffc4cf', '#ee7f97', '#a33d57']], ['jade', 350, ['#f2fff8', '#a8ebc9', '#37ac7e', '#17614a']], ['royal', 600, ['#f6efff', '#c9a6f5', '#7a4fd0', '#3d2280']]],
    belt: [['world', 0, null], ['leather', 200, '#7a4a24'], ['steel', 250, '#4a5668'], ['ruby', 350, '#8c1434'], ['peacock', 500, '#0a6a78']],
    box: [['round', 0, 14], ['square', 150, 4], ['pill', 200, 24], ['pot', 400, -1]],
    sand: [['plain', 0, 0], ['glitter', 300, 1], ['silk', 300, 2]] };
  const skin = k => (SR.SKINS[k][SR.sv.skin[k]] || SR.SKINS[k][0])[2];
  let cv, x, st, lv, gd, bd, sp, wd, L = {}, T = 0, claimed, parts = [], free = [], txt = [], motes = [], cur = null, hint = null, shake = 0, reveal = -1, qi = 2, load = 0, pats = [], pop = [], stat = null, spots = [];
  V.init = c => { cv = c; x = c.getContext('2d'); motes = Array.from({ length: 22 }, () => [Math.random(), Math.random(), 1 + Math.random() * 2.2, .015 + Math.random() * .04]); };
  V.quality = () => qi;
  const pal = c => c < 0 ? '#c9a6f5' : lv.pal[c], spr = c => sp[c < 0 ? 0 : c];
  V.setGame = function (level, state, no, gold) { lv = level; st = state; claimed = gold; wd = Object.assign({}, SR.WORLDS[no]); if (skin('belt')) wd.belt = skin('belt'); shine = skin('sand'); parts.forEach(p => free.push(p)); parts = []; txt = []; pop = [0, 0, 0, 0, 0]; reveal = -1; hint = null; cur = null; shake = 0; const s = SR.sv.set.q; qi = s === 'a' ? 2 : +s; load = 0; V.layout(); };
  V.setState = s => { st = s; V.rebuild(); };
  V.rebuild = () => { bd = makeBoard(st.grid, lv.grid, lv.pal, st.hard, QUAL[qi].q); };
  V.layout = function () {
    if (!cv || !st) return; const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(qi > 1 ? 3 : 2, devicePixelRatio || 1); if (!W || !H) return;
    cv.width = W * d; cv.height = H * d;
    const wide = W > H * 1.35, r = 20, bh = 126, fh = wide ? 34 : clamp(H * .1, 42, 66); let S, X, bx0, bx1, boxY, px0, pw; const Y = 13;
    if (wide) { S = Math.max(70, H - Y - fh - 82); const cx = Math.max(S / 2 + 20, W * .27); X = cx - S / 2; bx0 = cx - Math.max(86, S * .5) + r; bx1 = 2 * cx - bx0; px0 = W * .54; pw = W * .46 - 10; boxY = Math.max(10, (H - bh) / 2); }
    else { S = Math.max(80, Math.min(W - 44, H - bh - fh - 97)); X = (W - S) / 2; const b = Math.min(W * .36, 190); bx0 = W / 2 - b; bx1 = W / 2 + b; boxY = H - bh; px0 = 8; pw = W - 16; }
    const cx = X + S / 2, nw = 13, y1 = Y + S + 8, y2 = y1 + fh, by = y2 + r + 11;
    L = { W, H, d, S, X, Y, r, bx0, bx1, by, boxY, px0, pw, cell: S / G, wide, w: bx1 - bx0, cx, nw, y1, y2, hs: S / 2 + 3 };
    /* Places for waiting sand, filled from the neck upwards. */
    spots = []; { const R = SR.rng(3); for (let y = y2 - 1; y > y1 - 4; y -= 2.5) { const h = (Math.min(1, (y2 - y) / fh)) * (L.hs - nw - 3) + nw - 2, row = []; for (let q = -h; q <= h; q += 3) row.push([cx + q + SR.rnd(R) * 3 - 1.5, y + SR.rnd(R) * 3 - 1.5 - (1 - Math.abs(q) / h) * 3, Math.abs(q)]); row.sort((a, b) => a[2] - b[2]); spots.push(...row); } }
    sp = sprites(lv.pal, d); pats = sp.map(s => { const p = x.createPattern(s.tex, 'repeat'); try { p.setTransform(new DOMMatrix().scale(1 / d)); } catch (e) {} return p; }); still(); V.rebuild();
  };
  V.cellAt = (px, py) => [(px - L.X) / L.cell, (py - L.Y) / L.cell];
  V.cursor = (px, py, r) => { cur = px === null ? null : [px, py, r]; };
  V.hint = k => { hint = k === null ? null : { k, t: 180 }; };
  const beltPos = s => { if (s >= SR.LOOP) s -= SR.LOOP; const { bx0, bx1, by, r, w } = L, A = 69.12; if (s < 320) return [bx0 + s / 320 * w, by - r]; if (s < 389.12) { const t = (s - 320) / A * Math.PI - Math.PI / 2; return [bx1 + Math.cos(t) * r, by + Math.sin(t) * r]; } if (s < 709.12) return [bx1 - (s - 389.12) / 320 * w, by + r]; const t = (s - 709.12) / A * Math.PI + Math.PI / 2; return [bx0 + Math.cos(t) * r, by + Math.sin(t) * r]; };
  const slotX = k => { const s = SR.slots(st), z = Math.max(0, s.indexOf(k)); return L.px0 + L.pw * (z + .5) / s.length; }, boxW = () => Math.min(98, L.pw / SR.slots(st).length - 8);
  V.boxAt = k => [slotX(k), L.boxY + 30];
  function part(X, Y, vx, vy, g, life, c, kind, s) { if (parts.length >= QUAL[qi].p) return; const p = free.pop() || {}; p.x = X; p.y = Y; p.vx = vx; p.vy = vy; p.g = g; p.t = life; p.c = c; p.k = kind; p.s = s; p.a = Math.random() * 4 | 0; parts.push(p); }
  const slopeY = px => L.y2 - clamp((Math.abs(px - L.cx) - L.nw) / (L.hs - L.nw), 0, 1) * (L.y2 - L.y1);
  const cellXY = k => [L.X + (k % G + .5) * L.cell, L.Y + (Math.floor(k / G) + .5) * L.cell];
  /* Scratch results: open the board and send grains to where the logical unit will land. */
  V.scratched = function (out) {
    let i0 = 99, j0 = 99, i1 = -1, j1 = -1; const n = QUAL[qi].g;
    for (const [k, c, kind] of out) {
      if (kind === 2) continue; if (kind > 2) { const [X, Y] = cellXY(k); if (kind === 3) { if (Math.random() < .25) part(X, Y, (Math.random() - .5) * 90, -50, 500, .35, c, 2, 1); continue; } V.say(t2(kind === 4 ? 'gotkey' : 'safe'), X, Y, kind === 4 ? '#ffe37c' : '#8ff0c8', 22); if (kind === 4) V.rebuild(); for (let q = 0; q < 14; q++) part(X, Y, (Math.random() - .5) * 260, -60 - Math.random() * 160, 600, .7, c, 2, 2); SR.sound(kind === 4 ? 'melt' : 'coin'); continue; } const i = k % G, j = Math.floor(k / G), [X, Y] = cellXY(k); i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
      if (kind === 1) { for (let q = 0; q < 3; q++) part(X, Y, (Math.random() - .5) * 150, -40 - Math.random() * 80, 700, .45, c, 0, 1); continue; }
      if (Math.random() > n) continue;
      const all = SR.fallTicks(i, j) / 60, sl = SR.slideTicks(i) / 60, t1 = (all - sl) * (.9 + Math.random() * .2), x0 = X + (Math.random() - .5) * L.cell, dy = slopeY(x0) - 2 - Y;
      part(x0, Y, (Math.random() - .5) * 8, 0, 2 * dy / (t1 * t1), t1, c, 1, .75 + Math.random() * .6);
    }
    if (i1 >= 0) bd.paint(i0, j0, i1, j1);
  };
  /* A grain that reaches the slope runs along it to the neck. */
  function slide(p) { const t = Math.max(.05, Math.abs(p.x - L.cx) / L.cell * .3 / 60 + .05); p.k = 5; p.t = t; p.g = 0; p.vx = (L.cx + (Math.random() - .5) * L.nw - p.x) / t; p.vy = (L.y2 - 3 - p.y) / t; if (Math.random() < .2) SR.sound('land'); }
  const t2 = k => SR.t(k);
  V.say = (s, X, Y, c = '#fff', z = 22) => txt.push({ s, x: X, y: Y, c, z, t: 1.15 });
  V.coin = (k, n) => { const [X, Y] = cellXY(k); V.say('+' + n, X, Y, '#ffe37c', 22); for (let i = 0; i < 8; i++) part(X, Y, (Math.random() - .5) * 220, -140 * Math.random(), 600, .6, -1, 2, 2); };
  V.events = function (ev) {
    for (const [ty, k, c, z] of ev) {
      if (ty === 'slide') { for (let a = 0; a < G; a++) if (st.act[a]) { let b = a; while (b + 1 < G && st.act[b + 1]) b++; bd.paint(a, 0, b, G - 1); a = b; } }
      if (ty === 'key' || ty === 'melt') { V.rebuild(); V.say(t2(ty === 'key' ? 'gotkey' : 'melted'), L.cx, L.Y + L.S * .5, '#bfefff', 26); SR.sound('melt'); }
      if (ty === 'boom') { const [X, Y] = cellXY(k), a = k % G, b = Math.floor(k / G); bd.paint(Math.max(0, a - 10), Math.max(0, b - 10), Math.min(G - 1, a + 10), Math.min(G - 1, b + 10)); for (let q = 0; q < 60; q++) part(X, Y, (Math.random() - .5) * 420, -Math.random() * 330, 800, .9, Math.random() * lv.pal.length | 0, 0, 1 + Math.random()); V.say(t2('boom'), X, Y, '#ff8a5c', 32); if (!SR.calm()) shake = .35; SR.sound('boom'); SR.buzz(80); }
      if (ty === 'drop') { for (let q = 0; q < Math.min(3, k); q++) part(L.cx + (Math.random() - .5) * L.nw * 1.6, L.y2 - 4, (Math.random() - .5) * 20, 90, 500, .1, c, 0, .8 + Math.random() * .6); SR.sound('land'); }
      if (ty === 'take') { const X = L.bx0 + z / 320 * L.w, Y = L.by + L.r + 6, tt = .25, tx = slotX(k); if (Math.random() < .25 + qi * .2) { const e = tx + (Math.random() - .5) * boxW() * .62, t2 = tt * (.85 + Math.random() * .3); part(X + (Math.random() - .5) * 7, Y, (e - X) / t2, (L.boxY + 16 - Y - 450 * t2 * t2) / t2, 900, t2, c, 0, .8 + Math.random() * .6); } SR.sound('pour'); }
      if (ty === 'box') { pop[k] = 1; const X = slotX(k), Y = L.boxY + 30; for (let q = 0; q < 14 + z * 6; q++) part(X, Y, (Math.random() - .5) * (280 + z * 40), -90 - Math.random() * (230 + z * 30), 720, .85, c, 0, 1 + Math.random()); if (z > 1) V.say(SR.t('p' + z) + ' ×' + z, L.X + L.S / 2, L.Y + L.S * .45, ['', '', '#fff', '#ffe37c', '#ffb03b', '#ff6b8d'][z], 26 + z * 3); if (z > 3 && !SR.calm()) shake = .22; }
    }
  };
  V.win = () => { reveal = 0; const c = ['#ffd046', '#f2496d', '#58d6a8', '#4cb8f0', '#ffffff']; for (let i = 0; i < 90; i++) { part(Math.random() * L.W, -Math.random() * 160, (Math.random() - .5) * 80, 60 + Math.random() * 130, 130, 1.6 + Math.random() * 1.6, c[i % 5], 4, 4); } };
  V.sweepFx = () => { for (let i = 0; i < 40; i++) part(L.bx0 + Math.random() * L.w, L.by, (Math.random() - .5) * 60, 120 + Math.random() * 160, 500, .5, Math.random() * lv.pal.length | 0, 0, 1); };
  V.magnetFx = out => { for (const [k, c, b] of out) { const [X, Y] = cellXY(k), tt = .5; part(X, Y, (slotX(b) - X) / tt, (L.boxY + 16 - Y) / tt, 0, tt, c, 0, 1.4); } V.rebuild(); };
  V.tick = function (dt) {
    T += dt; for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t <= 0) { if (p.k === 1) slide(p); else { free.push(p); parts[i] = parts[parts.length - 1]; parts.pop(); } } }
    for (let i = txt.length - 1; i >= 0; i--) { txt[i].t -= dt; txt[i].y -= 36 * dt; if (txt[i].t <= 0) txt.splice(i, 1); }
    for (let k = 0; k < 5; k++) pop[k] = Math.max(0, pop[k] - dt * 3); shake = Math.max(0, shake - dt); if (hint && --hint.t <= 0) hint = null;
    if (reveal >= 0 && reveal < G) { const to = Math.min(G, reveal + dt * 80); for (let j = Math.floor(reveal); j < Math.floor(to); j++) { for (let i = 0; i < G; i++) { const k = (G - 1 - j) * G + i; st.grid[k] = lv.grid[k]; } bd.paint(0, G - 1 - j, G - 1, G - 1 - j); } reveal = to; }
  };
  /* Auto quality: steps down one level when frames really arrive slowly, never up, at most once every 2 s. */
  let slow = 0, seen = 0;
  V.cost = (ms, gap) => { load = load * .97 + ms * .03; if (SR.sv.set.q !== 'a' || qi === 0) return; seen++; if (gap > 24 && gap < 400) slow++; if (seen >= 120) { if (slow > 60) { qi--; V.layout(); } seen = slow = 0; } };
  V.load = () => load;
  const rr = (a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fill(); };
  const lg = (y0, y1, ...c) => { const g = x.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => g.addColorStop(i / (c.length - 1), k)); return g; };
  const label = (s, X, Y, z, c) => { x.font = Font(z); x.lineWidth = z / 5; x.lineJoin = 'round'; x.strokeStyle = '#3a1020'; x.strokeText(s, X, Y); x.fillStyle = c; x.fillText(s, X, Y); };
  const spark = (a, b, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4 - Math.PI / 2, R = i % 2 ? r * .33 : r; x.lineTo(a + Math.cos(t) * R, b + Math.sin(t) * R); } x.fill(); };
  /* Frame and belt housing never change while playing, so they are drawn once per layout. */
  function still() {
    const { W, H, d, S, X, Y, by, r, bx0, bx1, cx, nw, y1, y2, hs } = L, main = x; stat = document.createElement('canvas'); stat.width = W * d; stat.height = H * d; x = stat.getContext('2d'); x.scale(d, d); x.lineJoin = 'round'; x.lineCap = 'round';
    const hopper = () => { x.beginPath(); x.moveTo(cx - nw - 2, y2); x.lineTo(cx - hs - 2, y1); x.lineTo(cx - hs - 2, Y - 5); x.lineTo(cx + hs + 2, Y - 5); x.lineTo(cx + hs + 2, y1); x.lineTo(cx + nw + 2, y2); };
    const loop = g => { x.beginPath(); x.arc(bx0, by, r + g, Math.PI / 2, Math.PI * 1.5); x.arc(bx1, by, r + g, -Math.PI / 2, Math.PI / 2); x.closePath(); };
    const dark = SR.tint(wd.belt, .6), rim = lg(Y, by + r, ...skin('frame').slice(0, 3));
    /* thick lower lip, then the bright rim, then one dark inside that joins the hopper to the belt */
    x.strokeStyle = skin('frame')[3]; x.lineWidth = 9; x.save(); x.shadowColor = '#0007'; x.shadowBlur = 14; x.shadowOffsetY = 5; x.translate(0, 6); hopper(); x.stroke(); loop(11); x.stroke(); x.restore();
    x.strokeStyle = rim; hopper(); x.stroke(); loop(11); x.stroke();
    x.fillStyle = dark; hopper(); x.closePath(); x.fill(); loop(8); x.fill(); x.fillRect(cx - nw + 2, y2 - 6, nw * 2 - 4, 14);
    x.fillStyle = lg(y1, y2, '#ffffff12', '#0000'); x.beginPath(); x.moveTo(cx - hs + 3, y1); x.lineTo(cx + hs - 3, y1); x.lineTo(cx + nw - 3, y2); x.lineTo(cx - nw + 3, y2); x.fill();
    x.strokeStyle = rim; x.lineWidth = 5; loop(-9); x.stroke(); x.fillStyle = '#160f14'; x.fill();
    x = main;
  }
  V.draw = function () {
    const { W, H, d, S, X, Y, cell, by, r, bx0, bx1, boxY } = L, calm = SR.calm(), sy = SR.sv.set.sym; if (!W) return;
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); if (shake > 0) x.translate((Math.random() - .5) * 6, (Math.random() - .5) * 6);
    if (!calm) { x.fillStyle = wd.m; for (const m of motes) { x.globalAlpha = .2 + .3 * Math.abs(Math.sin(T * 1.3 + m[0] * 9)); const y = ((m[1] + (wd.p === 'snow' ? T : -T) * m[3]) % 1 + 1) % 1; x.beginPath(); x.arc((m[0] + Math.sin(T * .4 + m[1] * 9) * .02) * W, y * H, m[2], 0, TAU); x.fill(); } x.globalAlpha = 1; }
    /* frame */
    x.imageSmoothingEnabled = true; x.drawImage(stat, 0, 0, W, H);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(bd.c, X, Y, S, S);
    if (sy) for (let j = 6; j < G; j += 12) for (let i = 6; i < G; i += 12) { const k = j * G + i, c = st.grid[k]; if (c >= 0 && st.grid[k - 1] === c && st.grid[k + 1] === c && st.grid[k - G] === c && st.grid[k + G] === c) sym(x, c, X + (i + .5) * cell, Y + (j + .5) * cell, cell * 1.9, '#fff', '#2a0d1a'); }
    if (reveal < 0) lv.gold.forEach((k, i) => { if (st.grid[k] < 0 || claimed(i)) return; const [a, b] = cellXY(k), z = .75 + .35 * Math.sin(T * 4 + k); spark(a, b, cell * 2.6 * z + 2, '#a85f00'); spark(a, b, cell * 2.6 * z, '#fff3a0'); }); else if (reveal < G) { x.fillStyle = '#fff9'; x.fillRect(X, Y + S - reveal * cell - 4, S, 7); }
    if (reveal < 0 && st.key >= 0) { const [a, b] = cellXY(st.key), z = 9 + 1.5 * Math.sin(T * 4); x.save(); x.translate(a, b); x.rotate(-.6); for (const [c, w] of [['#3a1020', 6.5], ['#ffd046', 3.4]]) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.arc(-z * .7, 0, z * .5, 0, TAU); x.moveTo(-z * .2, 0); x.lineTo(z * 1.2, 0); x.moveTo(z * .75, 0); x.lineTo(z * .75, z * .55); x.moveTo(z * 1.2, 0); x.lineTo(z * 1.2, z * .55); x.stroke(); } x.restore(); }
    if (reveal < 0) for (const [k, left] of st.bombs) { const [a, b] = cellXY(k), s = Math.ceil(left / 60), z = 13 + (s < 11 ? 2 * Math.sin(T * 12) : 0); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, z + 2.5, 0, TAU); x.fill(); x.fillStyle = s < 11 ? '#d3203f' : '#2b2140'; x.beginPath(); x.arc(a, b, z, 0, TAU); x.fill(); x.strokeStyle = '#8a5a30'; x.lineWidth = 3; x.beginPath(); x.moveTo(a + z * .6, b - z * .7); x.quadraticCurveTo(a + z, b - z * 1.5, a + z * 1.5, b - z * 1.2); x.stroke(); spark(a + z * 1.5, b - z * 1.2, 5 + 2 * Math.sin(T * 20), '#ffb03b'); label(String(s), a, b + 1.5, 14, '#fff'); }
    if (reveal < 0 && st.iceN > 0) { let a = 0, b = 0, n = 0; for (let k = 0; k < N; k += 7) if (st.hard[k] === 2 && st.grid[k] >= 0) { a += k % G; b += Math.floor(k / G); n++; } if (n) { const X2 = X + a / n * cell, Y2 = Y + b / n * cell; rr(X2 - 21, Y2 - 13, 42, 26, 13, '#0d5a8ccc'); x.strokeStyle = '#dff6ff'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < 3; i++) { const q = i * Math.PI / 3; x.moveTo(X2 - 9 - Math.cos(q) * 7, Y2 - Math.sin(q) * 7); x.lineTo(X2 - 9 + Math.cos(q) * 7, Y2 + Math.sin(q) * 7); } x.stroke(); label(String(st.iceN), X2 + 9, Y2 + 1.5, 15, '#fff'); } }
    if (hint) { const [a, b] = cellXY(hint.k), z = 13 + 5 * Math.sin(T * 7); x.lineWidth = 4; x.strokeStyle = '#2a0d1a'; x.beginPath(); x.arc(a, b, z + 2, 0, TAU); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(a, b, z, 0, TAU); x.stroke(); }
    if (cur) { x.strokeStyle = '#fffc'; x.lineWidth = 1.5; x.beginPath(); x.arc(cur[0], cur[1], cur[2] * cell, 0, TAU); x.stroke(); }
    /* belt */
    const n = SR.beltCount(st), fr = n / st.cap, st4 = fr > .9 ? 3 : fr > .75 ? 2 : fr > .5 ? 1 : 0;
    if (st4 > 1) { x.globalAlpha = calm ? .9 : .5 + .5 * Math.sin(T * st4 * 4); x.strokeStyle = '#ff3355'; x.lineWidth = 4; x.beginPath(); x.arc(bx0, by, r + 11, Math.PI / 2, Math.PI * 1.5); x.lineTo(L.cx - L.nw - 6, by - r - 11); x.moveTo(L.cx + L.nw + 6, by - r - 11); x.arc(bx1, by, r + 11, -Math.PI / 2, Math.PI / 2); x.lineTo(bx0, by + r + 11); x.stroke(); x.globalAlpha = 1; }
    x.fillStyle = '#ffffff26'; for (let i = 0; i < 12; i++) { const s = (st.off + i * SR.LOOP / 12) % SR.LOOP, a = beltPos(s), b = beltPos((s + 6) % SR.LOOP), q = Math.atan2(b[1] - a[1], b[0] - a[0]); x.save(); x.translate(a[0], a[1]); x.rotate(q); x.beginPath(); x.moveTo(5, 0); x.lineTo(-4, -5); x.lineTo(-4, 5); x.fill(); x.restore(); }
    const mx = bx0 - 7, mw = bx1 - bx0 + 14; if (n) { const c = [['#6be0b4', '#138a78'], ['#ffe27a', '#d99313'], ['#ffb173', '#d9581b'], ['#ff7a86', '#c81a3a']][st4]; rr(mx, by - 7.5, Math.max(15, mw * Math.min(1, fr)), 15, 7.5, lg(by - 7, by + 7, ...c)); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; for (const f of [.7, .92]) { x.globalAlpha = st.peak < f ? 1 : .35; sym(x, 3, mx + mw * f, by, 4.6, '#ffd046', '#3a1020'); } x.globalAlpha = 1;
    label((st4 > 2 ? SR.t('danger') + '! ' : st4 > 1 ? SR.t('careful') + '! ' : '') + Math.round(fr * 100) + '%', mx + mw * .42, by + 1.5, 14, '#fff');
    /* sand waiting in the hopper */
    const big = qi < 1 ? 2 : 1, bf = st.buf.length, lim = Math.min(bf, Math.ceil(bf / SR.HOPPER * spots.length)); for (let i = lim - 1; i >= 0; i -= big) { const p = spots[i], z = 4.6 * (big > 1 ? 1.4 : 1); x.drawImage(sp[st.buf[i][0]].grain[i & 3], p[0] - z / 2, p[1] - z / 2, z, z); }
    /* sand on the belt: every logical unit is one small heap */
    for (let i = 0; i < SR.COLS; i++) { const col = st.belt[i], m = col.length; if (!m) continue; let s = st.off + i * SR.LOOP / SR.COLS; if (s >= SR.LOOP) s -= SR.LOOP; const [a, b] = beltPos(s), h = Math.min(2.6, 12 / m); for (let k = 0; k < m; k += m > 3 ? 2 : 1) x.drawImage(sp[col[k]].heap[(i * 5 + k) % 6], a - 4, b + 2 - k * h, 8, 6); }
    /* boxes */
    const bw = boxW(), sr = skin('box'), rad = sr < 0 ? [8, 8, 30, 30] : sr, rain = (a, w) => { const g = x.createLinearGradient(a, 0, a + w, 0); ['#ff5b6e', '#ffb03b', '#ffe066', '#4cb963', '#3a86d8', '#8a5ad0'].forEach((c, i) => g.addColorStop(i / 5, c)); return g; };
    /* chain between two linked boxes at the front, or a mark on one that is waiting */
    { const s = SR.slots(st); for (let a = 0; a < s.length; a++) for (let b = a + 1; b < s.length; b++) { const p = st.q[s[a]][0], q = st.q[s[b]][0]; if (p && q && p.link && p.link === q.link) { x.strokeStyle = '#3a1020'; x.lineWidth = 9; x.beginPath(); x.moveTo(slotX(s[a]), boxY + 46); x.lineTo(slotX(s[b]), boxY + 46); x.stroke(); x.strokeStyle = '#ffd046'; x.lineWidth = 5; x.setLineDash([7, 5]); x.stroke(); x.setLineDash([]); } } }
    for (const k of SR.slots(st)) {
      const cx = slotX(k), x0 = cx - bw / 2, q = st.q[k], sl = st.slide[k] / SR.SLIDE * 22;
      /* closed boxes waiting below, farthest first */
      for (let i = Math.min(2, q.length - 1); i > 0; i--) {
        const y = boxY + 26 + i * 30 + sl, b = q[i], c = b.hid ? '#6d5a6b' : pal(b.c), w = bw - 6; rr(x0 + 3, y + 3, w, 42, 11, SR.tint(c, .5)); rr(x0 + 3, y, w, 42, 11, lg(y, y + 42, SR.tint(c, 1.18), SR.tint(c, .82))); x.strokeStyle = b.au ? '#ffd046' : '#ffffff3a'; x.lineWidth = b.au ? 3 : 1.5; x.stroke();
        const ty = y + 29; if (b.hid) label('?', cx, ty, 18, '#fff'); else if (b.lock) { rr(cx - 9, ty - 4, 18, 13, 4, '#ffc02b'); x.strokeStyle = '#ffe9b0'; x.lineWidth = 3; x.beginPath(); x.arc(cx, ty - 4, 5.5, Math.PI, 0); x.stroke(); } else { label(b.need - b.got, cx - (sy ? 8 : 0), ty, 15, '#fff'); if (sy) sym(x, b.c, cx + 20, ty - 1, 5, '#fff', '#2a0d1a'); }
      }
      const b = q[0]; if (!b) { rr(x0, boxY, bw, 60, 14, '#0004'); x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx - 12, boxY + 30); x.lineTo(cx - 3, boxY + 39); x.lineTo(cx + 13, boxY + 20); x.stroke(); continue; }
      const y = boxY + sl, pc = pal(b.c), near = b.got / b.need > .8 && !b.lock;
      x.save(); if (pop[k] > 0) { x.translate(cx, y + 30); const z = 1 + Math.sin(pop[k] * Math.PI) * .09; x.scale(z, z); x.translate(-cx, -y - 30); }
      /* open bin: wide mouth showing the sand, amount still needed on the front */
      x.shadowColor = near ? '#fff' : '#0006'; x.shadowBlur = qi < 2 ? 0 : near ? 12 : 8; x.shadowOffsetY = near ? 0 : 4; rr(x0, y + 3, bw, 60, rad, SR.tint(pc, .5)); x.shadowColor = 'transparent'; x.shadowBlur = x.shadowOffsetY = 0;
      rr(x0, y, bw, 59, rad, b.any ? rain(x0, bw) : lg(y, y + 59, SR.tint(pc, 1.3), pc, SR.tint(pc, .78))); x.strokeStyle = b.au ? '#ffd046' : '#fff6'; x.lineWidth = b.au ? 4 : 2; x.stroke();
      const mh = 25; rr(x0 + 6, y + 6, bw - 12, mh, 9, lg(y + 6, y + 31, SR.tint(pc, .22), SR.tint(pc, .45)));
      const h = (mh - 1) * b.got / b.need; if (h > .4) { const t = y + 6 + mh - h; x.save(); x.beginPath(); x.roundRect ? x.roundRect(x0 + 6, y + 6, bw - 12, mh, 9) : x.rect(x0 + 6, y + 6, bw - 12, mh); x.clip(); x.fillStyle = b.any ? rain(x0, bw) : pats[b.c]; x.beginPath(); x.moveTo(x0 + 6, y + 33); x.lineTo(x0 + 6, t + 3); x.quadraticCurveTo(cx, t - 4, x0 + bw - 6, t + 3); x.lineTo(x0 + bw - 6, y + 33); x.fill(); x.restore(); }
      if (b.lock) { rr(x0, y, bw, 59, rad, '#2a0d1ab8'); x.strokeStyle = '#ffe9b0'; x.lineWidth = 4; x.beginPath(); x.arc(cx, y + 22, 8, Math.PI, 0); x.stroke(); rr(cx - 14, y + 22, 28, 25, 7, lg(y + 22, y + 47, '#ffe07a', '#eda21c')); x.font = Font(18); x.fillStyle = '#3a1020'; x.fillText(b.lock, cx, y + 36); }
      else { label(b.need - b.got, cx - (sy ? 9 : 0), y + 46, 19, '#fff'); if (sy && !b.any) sym(x, b.c, cx + 23, y + 44, 6, '#fff', '#2a0d1a'); }
      if (b.link) { const X = x0 + bw - 9, Y2 = y + 3; x.strokeStyle = '#3a1020'; x.lineWidth = 6; for (let z = 0; z < 2; z++) { x.beginPath(); x.ellipse(X - 4 + z * 7, Y2, 6, 4, -.5, 0, TAU); x.stroke(); x.strokeStyle = '#ffd046'; x.lineWidth = 3; } x.beginPath(); x.ellipse(X - 4, Y2, 6, 4, -.5, 0, TAU); x.stroke(); }
      x.restore();
    }
    for (const p of parts) { x.globalAlpha = Math.min(1, p.t * 6); if (p.k === 4) { x.fillStyle = p.c; x.fillRect(p.x - 4, p.y - 4, 8, 3 + 5 * Math.abs(Math.sin(p.t * 9))); } else if (p.k === 2) { x.fillStyle = '#ffd046'; x.fillRect(p.x - 2, p.y - 2, 4, 4); } else if (p.k === 3) { x.globalAlpha = p.t * .35; x.fillStyle = pal(p.c); x.beginPath(); x.arc(p.x, p.y, p.s * (1.6 - p.t), 0, TAU); x.fill(); } else { const z = 3.6 * p.s; x.drawImage(spr(p.c).grain[p.a], p.x - z / 2, p.y - z / 2, z, z); } }
    x.globalAlpha = 1; for (const t of txt) { x.globalAlpha = Math.min(1, t.t * 2.5); label(t.s, t.x, t.y, t.z * (t.t > 1 ? 1 + (t.t - 1) * 3 : 1), t.c); } x.globalAlpha = 1;
  };
})(globalThis.SR);
