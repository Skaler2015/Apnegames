/* Nonogram for Apne Games: how it looks. Colour themes, the drawing of the board on a canvas, zooming and moving.
   Works on the shared state G (see game.js) and never changes the puzzle. */
(() => {
  'use strict';
  /* a: panel, b: bar, bg: behind the board, strip: behind the numbers, ink: numbers, cell / hot: empty square and the row and column you are in, gap: thin lines, bold: every fifth line, x: crosses, c: colours of the squares */
  const L = ['#7d1f9c', '#c25e00', '#0b7f5f'], N = ['#c98be6', '#ffb04d', '#4fd0a5'];
  const THEMES = {
    purple: { name: 'Apne Purple', a: '#8f22b3', b: '#5a1073', bg: '#f1eaf7', strip: '#ffffff', ink: '#3b0f52', cell: '#ffffff', hot: '#f3e4fb', gap: '#cbb5dc', bold: '#4d0c66', x: '#8d55a5', c: L },
    dusk: { name: 'Purple evening', a: '#8f22b3', b: '#5a1073', bg: '#8f22b3', strip: '#a23fc3', ink: '#ffffff', cell: '#f5ebfa', hot: '#ecd6f5', gap: '#7a1a9b', bold: '#4d0c66', x: '#8d55a5', c: L },
    bw: { name: 'Black and white', a: '#3a3a3a', b: '#161616', bg: '#f2f2f2', strip: '#ffffff', ink: '#111111', cell: '#ffffff', hot: '#e6e6e6', gap: '#bdbdbd', bold: '#111111', x: '#767676', c: ['#111111', '#c25e00', '#0b6fb8'] },
    ocean: { name: 'Ocean blue', a: '#0e6a80', b: '#083f4d', bg: '#e4f1f5', strip: '#ffffff', ink: '#06323e', cell: '#ffffff', hot: '#d6edf4', gap: '#a9cbd5', bold: '#0a4656', x: '#4f8595', c: ['#0a5c86', '#c25e00', '#7d1f9c'] },
    forest: { name: 'Forest green', a: '#1f6b3f', b: '#124226', bg: '#e8f2ea', strip: '#ffffff', ink: '#0f3520', cell: '#ffffff', hot: '#dbeedf', gap: '#b0cdb8', bold: '#124226', x: '#5a8a69', c: ['#1b6a3c', '#b85c00', '#7d1f9c'] },
    sunset: { name: 'Sunset orange', a: '#a8441a', b: '#6b260b', bg: '#fdeee2', strip: '#ffffff', ink: '#54200a', cell: '#ffffff', hot: '#ffe3cc', gap: '#e3bfa6', bold: '#6b260b', x: '#b06d49', c: ['#b23c10', '#7d1f9c', '#0b7f5f'] },
    pastel: { name: 'Soft pastel', a: '#5d6bb0', b: '#434f8c', bg: '#f6f1fb', strip: '#ffffff', ink: '#3b4478', cell: '#ffffff', hot: '#e9ecfb', gap: '#d2cfe6', bold: '#7a83b8', x: '#9a94bd', c: ['#6f7fd0', '#d07a4a', '#3f9c86'] },
    dark: { name: 'Dark', a: '#2c343c', b: '#1a2026', bg: '#161b20', strip: '#242c34', ink: '#e9eef2', cell: '#2a323b', hot: '#3a4550', gap: '#101418', bold: '#8fa2b3', x: '#8296a6', c: N, night: 1 },
    amoled: { name: 'AMOLED black', a: '#1c1c1f', b: '#000000', bg: '#000000', strip: '#131316', ink: '#f2f2f4', cell: '#17171b', hot: '#2b2b32', gap: '#000000', bold: '#7c7c88', x: '#83838f', c: N, night: 1 }
  };
  const TILES = { round: 'Rounded', square: 'Square', gem: 'Gem' };
  /* readable on that colour */
  const onto = c => { const v = c.length === 4 ? [...c.slice(1)].map(x => parseInt(x + x, 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return v[0] * .299 + v[1] * .587 + v[2] * .114 > 125 ? '#1c1204' : '#ffffff'; };

  const make = G => {
    const R = window.ApneNonogramRules, opt = G.opt, range = n => [...Array(n).keys()], filled = v => v === 2 ? 0 : v, FX = { cell: 170, line: 520, bad: 420 };
    let cv, cx, area, D = 1, S = 0, S0 = 0, OX = 0, OY = 0, CX = 0, CY = 0, Z = 1, px = 0, py = 0, F = 12, CW = 0, CH = 0, AW = 0, AH = 0, f = .46, k = .62, gap = .24, waiting = 0;
    const fx = new Map(), T = () => { const t = THEMES[opt.theme] || THEMES.purple; return !opt.hc ? t : t.night ? { ...t, strip: '#000000', ink: '#ffffff', cell: '#000000', hot: '#3a3a3a', gap: '#8a8a8a', bold: '#ffffff', x: '#ffffff', c: ['#ffffff', '#ffb000', '#4fd0ff'] } : { ...t, bg: '#ffffff', strip: '#ffffff', ink: '#000000', cell: '#ffffff', hot: '#ffeeb0', gap: '#6b6b6b', bold: '#000000', x: '#4a4a4a', c: ['#000000', '#a84300', '#00587a'] }; };
    const still = () => Apne.still() || !!opt.still;
    const line = q => q < G.n ? G.g.slice(q * G.n, q * G.n + G.n) : range(G.n).map(r => G.g[r * G.n + q - G.n]), clue = q => q < G.n ? G.puz.cl.r[q] : G.puz.cl.c[q - G.n], cells = q => range(G.n).map(i => q < G.n ? q * G.n + i : i * G.n + q - G.n), len = x => G.puz.color ? x[0] : x, ink = x => G.puz.color ? x[1] : 1;
    const same = q => { const l = line(q), c = clue(q); if (G.puz.color) { const r = R.runs3(l); return r.length === c.length && r.every((x, i) => x[0] === c[i][0] && x[1] === c[i][1]); } const r = R.runs(l); return r.length === c.length && r.every((x, i) => x === c[i]); };
    /* which lines have what their numbers ask for. Only the two lines of a changed square are looked at again. */
    let ok = [], ring = null;
    const settle = i => { const n = G.n; for (const q of i === undefined ? range(2 * n) : [Math.floor(i / n), n + i % n]) { const now = same(q); if (i !== undefined && now && !ok[q] && !G.over && G.kind !== 'edit' && clue(q).some(x => len(x) > 0) && !still()) { fx.set('l' + q, performance.now()); spin(); } ok[q] = now; } if (i === undefined) ok.length = 2 * n; };
    const shade = () => { if (Apne.cb) return { 1: T().night ? '#6fc3f2' : '#0072b2', 3: '#e69f00', 4: T().night ? '#f2f2f2' : '#2b2b2b' }; const p = G.puz.pal; if (p) return { 1: p[0], 3: p[1], 4: p[2] }; const c = T().c; return { 1: c[0], 3: c[1], 4: c[2] }; };

    /* ---------- when to draw: many changes in one moment are drawn once ---------- */
    const paint = () => { if (!waiting) waiting = requestAnimationFrame(t => { waiting = 0; for (const [q, t0] of fx) if (t - t0 > (typeof q === 'number' ? FX.cell : q[0] === 'b' ? FX.bad : FX.line)) fx.delete(q); draw(); if (fx.size) paint(); }); };
    const spin = paint, pop = i => { if (!still()) fx.set(i, performance.now()); paint(); }, shake = i => { if (!still()) fx.set('b' + i, performance.now()); paint(); };

    /* ---------- sizes ---------- */
    function layout() {
      const w = area.clientWidth, h = area.clientHeight, n = G.n, puz = G.puz; if (!w || !h || !puz) return; D = Math.min(3, devicePixelRatio || 1); AW = w; AH = h;
      const big = opt.big ? 1.25 : 1, C = puz.color ? .34 : 0, rows = puz.cl.r, cols = puz.cl.c; f = (n > 10 ? .6 : .46) * big; gap = puz.color ? .1 : .24; k = (n > 10 ? .62 : .5) * big + .12 + C * .4;
      const rw = Math.max(...rows.map(x => x.reduce((a, v) => a + Math.max(String(len(v)).length * .6 * f, puz.color ? f * .95 : 0) + gap + (puz.color ? .08 : 0), 0))) + .2, cc = Math.max(1, ...cols.map(x => x.length));
      S0 = Math.floor(Math.min((w - 12) / (n + rw), (h - 8) / (n + cc * k + .25), 84) * 2) / 2; S = Math.round(S0 * Z * 2) / 2; const u = S0 * Math.min(Z, 1.5); F = u; CW = u * rw; CH = u * (cc * k + .25);
      const fit = (all, sn, c, p) => { const room = all - c - 4; if (sn <= room) return [Math.round((all - sn - c) / 2 + c), null, 0]; const q = Math.max(0, Math.min(p, sn - room)); return [Math.round(c - q), Math.round(c), q]; };
      let a; [OX, a, px] = fit(w, S * n, CW, px); CX = a ?? OX; [OY, a, py] = fit(h, S * n, CH, py); CY = a ?? OY;
      const W = Math.round(w * D), H = Math.round(h * D); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = w + 'px'; cv.style.height = h + 'px'; } G.ui.board.classList.toggle('small', S0 < 30 || Z > 1); G.ui.board.classList.toggle('zoomed', Z > 1); cancelAnimationFrame(waiting); waiting = 0; draw(); if (fx.size) paint();
    }
    /* a solved level has no colours of its own, so it gets two that belong to its number */
    const glow = (r, c) => { const h = (typeof G.key === 'number' ? G.key : [...String(G.key ?? '')].reduce((a, x) => a * 31 + x.charCodeAt(0) | 0, 7) >>> 0) * 47 % 360, t = (r + c) / (2 * G.n - 2); return `hsl(${Math.round(h + t * 70)} 62% ${Math.round(38 + t * 14)}%)`; };

    /* ---------- the board ---------- */
    function draw() {
      if (!S || !G.puz) return; const n = G.n, puz = G.puz, g = G.g, W = S * n, C = shade(), t = T(), edit = G.kind === 'edit', won = G.phase === 'won', cur = G.cur, over = G.over, now0 = performance.now();
      cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, AW, AH); cx.textBaseline = 'middle'; cx.textAlign = 'center';
      const right = Math.min(AW, OX + W + 4), low = Math.min(AH, OY + W + 4), flash = q => { const a = fx.get('l' + q); return a === undefined ? 0 : Math.max(0, 1 - (now0 - a) / FX.line); }, first = Math.max(0, Math.floor((CY - OY) / S)), last = Math.min(n - 1, Math.floor((AH - OY) / S)), left0 = Math.max(0, Math.floor((CX - OX) / S)), end = Math.min(n - 1, Math.floor((AW - OX) / S));
      cx.font = `700 ${Math.max(10, Math.round(F * f))}px "Bricolage Grotesque", sans-serif`;
      /* every line of numbers sits on its own strip */
      const strip = q => {
        const hot = cur && !over && (q < n ? cur[0] === q : cur[1] === q - n), fl = flash(q), a = q < n ? [Math.max(4, CX - CW - 4), OY + q * S + 1.5, Math.min(CX - 9, CW - 1), S - 3] : [OX + (q - n) * S + 1.5, Math.max(3, CY - CH - 3), S - 3, Math.min(CY - 7, CH - 1)], rad = Math.min(12, S * .2);
        cx.globalAlpha = ok[q] && !edit && !hot && !opt.hc ? .5 : 1; cx.fillStyle = hot ? t.night ? t.hot : '#ffe3a6' : t.strip; cx.beginPath(); cx.roundRect(...a, rad); cx.fill(); cx.globalAlpha = 1; if (opt.hc) { cx.strokeStyle = t.gap; cx.lineWidth = 1; cx.stroke(); }
        if (fl) { cx.globalAlpha = fl * .75; cx.fillStyle = '#1fa79a'; cx.beginPath(); cx.roundRect(...a, rad); cx.fill(); cx.globalAlpha = 1; } if (G.lit === q) { cx.strokeStyle = '#d98200'; cx.lineWidth = 3; cx.beginPath(); cx.roundRect(...a, rad); cx.stroke(); }
      };
      const num = (v, x, y, done, w, hot) => { const col = hot && !t.night ? '#3b2300' : t.ink; cx.globalAlpha = done ? opt.hc ? .75 : .55 : 1; if (puz.color) { const z = F * f * 1.12; cx.fillStyle = C[ink(v)]; cx.beginPath(); cx.roundRect(x - Math.max(z, w + 6) / 2, y - z / 2 - 1, Math.max(z, w + 6), z, z * .28); cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = t.night ? '#ffffff88' : '#fff'; cx.stroke(); cx.fillStyle = onto(C[ink(v)]); } else cx.fillStyle = col; cx.fillText(len(v), x, y); if (done) { cx.strokeStyle = col; cx.lineWidth = Math.max(1.5, F * .05); cx.beginPath(); cx.moveTo(x - w * .7, y + F * f * .32); cx.lineTo(x + w * .7, y - F * f * .38); cx.stroke(); } cx.globalAlpha = 1; };
      cx.save(); cx.beginPath(); cx.rect(0, CY - 2, CX, AH - CY + 2); cx.clip();
      for (let r = first; r <= last; r++) { strip(r); const cl = puz.cl.r[r], hot = cur && !over && cur[0] === r; let x = CX - F * .1 - 6; for (let i = cl.length - 1; i >= 0; i--) { const v = cl[i], w = cx.measureText(len(v)).width, w2 = puz.color ? Math.max(F * f * 1.12, w + 6) : w; num(v, x - w2 / 2, OY + r * S + S * .53, ok[r] && !edit, w, hot); x -= w2 + F * gap; } }
      cx.restore(); cx.save(); cx.beginPath(); cx.rect(CX - 2, 0, AW - CX + 2, CY); cx.clip();
      for (let c = left0; c <= end; c++) { strip(n + c); const cl = puz.cl.c[c], hot = cur && !over && cur[1] === c; for (let i = cl.length - 1, j = 0; i >= 0; i--, j++) num(cl[i], OX + c * S + S / 2, CY - F * (.36 + (puz.color ? .06 : 0)) - j * F * k, ok[n + c] && !edit, cx.measureText(len(cl[i])).width, hot); }
      cx.restore();
      cx.fillStyle = won ? '#ffffff' : t.gap; cx.beginPath(); cx.roundRect(CX - 3, CY - 3, right - CX + 2, low - CY + 2, 8); cx.fill();
      cx.save(); cx.beginPath(); cx.rect(CX, CY, right - CX - 3, low - CY - 3); cx.clip();
      const mid = (n - 1) / 2, helped = G.auto() && !over && !edit, form = opt.tile || 'round', rad = S * (form === 'square' ? 0 : form === 'gem' ? .1 : .14), trial = G.trial, pict = won && puz.pix, plain = won && !puz.pal && !puz.color && !Apne.cb && !opt.hc, hint = G.pend && G.pend.level > 2 ? G.pend : null;
      const cross = (x, y, col, w) => { cx.strokeStyle = col; cx.lineWidth = w; cx.lineCap = 'round'; const a = S * .32; cx.beginPath(); cx.moveTo(x + a, y + a); cx.lineTo(x + S - a, y + S - a); cx.moveTo(x + S - a, y + a); cx.lineTo(x + a, y + S - a); cx.stroke(); };
      for (let r = first; r <= last; r++) for (let c = left0; c <= end; c++) {
        const i = r * n + c, v = g[i], x = OX + c * S, y = OY + r * S, on = filled(v), near = !over && cur && (cur[0] === r || cur[1] === c);
        if (won) { /* the picture: no lines, its own colours */
          let z = S; if (G.reveal < 1) z = S * (1 + Math.sin(Math.max(0, Math.min(1, G.reveal * 2 - Math.hypot(r - mid, c - mid) / n * 1.4)) * Math.PI) * .22);
          const p = pict && puz.pix[i], col = p ? p === '.' ? G.sky : G.ART.pal[p.toLowerCase()] : on ? plain ? glow(r, c) : C[on] : '#ffffff', o = (S - z) / 2; cx.fillStyle = col; cx.fillRect(x + o, y + o, z + .6, z + .6); continue;
        }
        const t0 = on ? fx.get(i) : undefined, grow = t0 === undefined ? 1 : Math.min(1, (now0 - t0) / FX.cell); cx.fillStyle = on && grow === 1 ? C[on] : near ? t.hot : t.cell; cx.beginPath(); cx.roundRect(x + 1, y + 1, S - 2, S - 2, rad); cx.fill();
        if (grow < 1) { const z = S * (.35 + .65 * (1 - (1 - grow) ** 3)); cx.fillStyle = C[on]; cx.beginPath(); cx.roundRect(x + (S - z) / 2 + 1, y + (S - z) / 2 + 1, z - 2, z - 2, rad + (1 - grow) * S * .2); cx.fill(); }
        if (on && form === 'gem' && S > 12) { cx.fillStyle = '#ffffff45'; cx.beginPath(); cx.moveTo(x + 1, y + 1); cx.lineTo(x + S - 1, y + 1); cx.lineTo(x + S * .78, y + S * .22); cx.lineTo(x + S * .22, y + S * .22); cx.lineTo(x + S * .22, y + S * .78); cx.lineTo(x + 1, y + S - 1); cx.fill(); cx.fillStyle = '#00000030'; cx.beginPath(); cx.moveTo(x + S - 1, y + 1); cx.lineTo(x + S - 1, y + S - 1); cx.lineTo(x + 1, y + S - 1); cx.lineTo(x + S * .22, y + S * .78); cx.lineTo(x + S * .78, y + S * .78); cx.lineTo(x + S * .78, y + S * .22); cx.fill(); }
        if (on && t.night && puz.pal && !Apne.cb) { cx.strokeStyle = '#ffffff70'; cx.lineWidth = 1; cx.stroke(); }
        const fl = Math.max(flash(r), flash(n + c)); if (fl && !over) { cx.globalAlpha = fl * .45; cx.fillStyle = '#ffd76a'; cx.beginPath(); cx.roundRect(x + 1, y + 1, S - 2, S - 2, rad); cx.fill(); cx.globalAlpha = 1; }
        if (on && puz.color && on !== 1) { cx.fillStyle = onto(C[on]); cx.beginPath(); on === 3 ? cx.arc(x + S / 2, y + S / 2, S * .13, 0, 7) : cx.rect(x + S * .28, y + S * .43, S * .44, S * .14); cx.fill(); }
        if (trial !== null && v && v !== +trial[i]) { cx.strokeStyle = on ? '#ffb52e' : '#d98200'; cx.lineWidth = Math.max(2, S * .1); cx.setLineDash([S * .18, S * .12]); cx.strokeRect(x + S * .14, y + S * .14, S * .72, S * .72); cx.setLineDash([]); }
        const bad = G.fixed.has(i), made = !v && helped && (ok[r] || ok[n + c]);
        if (v === 2 || made) { cx.globalAlpha = made ? .5 : 1; cross(x, y, bad ? t.night ? '#ff8f96' : '#d02f38' : t.x, Math.max(1.6, S * (bad ? .12 : .07))); cx.globalAlpha = 1; }
        else if (bad) { cx.strokeStyle = '#ff5d66'; cx.lineWidth = Math.max(2, S * .08); cx.strokeRect(x + S * .1, y + S * .1, S * .8, S * .8); cx.strokeStyle = '#ffffff'; cx.lineWidth = 1; cx.strokeRect(x + S * .16, y + S * .16, S * .68, S * .68); }
        const hurt = fx.get('b' + i); if (hurt !== undefined) { cx.globalAlpha = 1 - Math.min(1, (now0 - hurt) / FX.bad); cx.fillStyle = '#e5484d'; cx.fillRect(x, y, S, S); cx.globalAlpha = 1; }
        if (hint?.cells.includes(i) && !v) { const w = hint.val[hint.cells.indexOf(i)]; cx.globalAlpha = .55; if (w === 2) cross(x, y, t.night ? '#ffcf6b' : '#a85d00', Math.max(2, S * .1)); else { cx.fillStyle = C[w]; cx.beginPath(); cx.roundRect(x + S * .24, y + S * .24, S * .52, S * .52, S * .1); cx.fill(); } cx.globalAlpha = 1; cx.strokeStyle = '#ffb52e'; cx.lineWidth = Math.max(2, S * .09); cx.strokeRect(x + 2.5, y + 2.5, S - 5, S - 5); }
        if (G.unsure?.has(i)) { cx.strokeStyle = '#c5363c'; cx.lineWidth = 3; cx.strokeRect(x + 3, y + 3, S - 6, S - 6); cx.fillStyle = on ? onto(C[on]) : t.night ? '#ff9aa0' : '#c5363c'; const old = cx.font; cx.font = `700 ${S * .5}px Figtree, sans-serif`; cx.fillText('?', x + S / 2, y + S * .54); cx.font = old; }
      }
      if (!won) { cx.strokeStyle = t.bold; cx.lineWidth = opt.hc ? 3 : 2; cx.beginPath(); for (let i = 5; i < n; i += 5) { cx.moveTo(OX + i * S, OY); cx.lineTo(OX + i * S, OY + W); cx.moveTo(OX, OY + i * S); cx.lineTo(OX + W, OY + i * S); } cx.stroke(); }
      if (G.lit !== null && !over) { const q = G.lit; cx.strokeStyle = t.night ? '#ffb52e' : '#c46a00'; cx.lineWidth = 4; q < n ? cx.strokeRect(OX + 2, OY + q * S + 2, W - 4, S - 4) : cx.strokeRect(OX + (q - n) * S + 2, OY + 2, S - 4, W - 4); }
      if (cur && G.showCur && !over) { const a = [OX + cur[1] * S + 3, OY + cur[0] * S + 3, S - 6, S - 6]; cx.strokeStyle = '#17231f'; cx.lineWidth = 6; cx.strokeRect(...a); cx.strokeStyle = '#ffb800'; cx.lineWidth = 3; cx.strokeRect(...a); }
      cx.restore();
      if (ring) { const x = Math.max(24, Math.min(AW - 24, OX + (ring[1] + .5) * S)), y = Math.max(20, OY + ring[0] * S - 26); cx.fillStyle = '#17231f'; cx.beginPath(); cx.roundRect(x - 21, y - 16, 42, 32, 12); cx.fill(); cx.fillStyle = '#ffb52e'; cx.font = '800 20px "Bricolage Grotesque", sans-serif'; cx.fillText(ring[2], x, y + 1); }
    }
    /* zoom keeps the point under the fingers in place */
    const top = () => S0 ? Math.max(2, 64 / S0) : 2, zoom = (z, x = AW / 2, y = AH / 2) => { z = Math.max(1, Math.min(top(), z)); if (z < 1.04) z = 1; if (z === Z) return; const gx = (x - OX) / S, gy = (y - OY) / S; Z = z; S = Math.round(S0 * Z * 2) / 2; const u = S0 * Math.min(Z, 1.5) / F; px = CW * u - (x - gx * S); py = CH * u - (y - gy * S); layout(); };
    const pan = (dx, dy) => { px -= dx; py -= dy; layout(); }, fitAll = () => { Z = 1; px = py = 0; layout(); };
    /* moves the board so that the chosen square can be seen */
    const show = () => { if (Z === 1 || !G.cur) return paint(); const x = OX + G.cur[1] * S, y = OY + G.cur[0] * S; pan(x < CX ? CX - x : x + S > AW ? AW - x - S - 4 : 0, y < CY ? CY - y : y + S > AH ? AH - y - S - 4 : 0); };
    const at = (X, Y) => { const r = cv.getBoundingClientRect(), x = X - r.left, y = Y - r.top, c = Math.floor((x - OX) / S), q = Math.floor((y - OY) / S); return x >= CX - 2 && y >= CY - 2 && c >= 0 && c < G.n && q >= 0 && q < G.n ? [q, c] : null; };
    const sheet = () => { const t = T(), s = G.ui.root.style; G.ui.root.classList.add('sheet'); G.ui.root.classList.toggle('night', !!t.night); s.setProperty('--sheet', t.bg); s.setProperty('--strip', t.strip); s.setProperty('--ink0', t.ink); s.setProperty('--gap', t.gap); };
    return { mount(a, c) { area = a; cv = c; cx = cv.getContext('2d'); }, layout, paint, draw, settle, pop, shake, zoom, pan, fitAll, show, at, shade, onto, sheet, theme: T, still, line, clue, cells, len, ink, get Z() { return Z; }, get S() { return S; }, get ok() { return ok; }, set ring(v) { ring = v; }, home() { Z = 1; px = py = 0; fx.clear(); }, where: i => [OX + (i % G.n + .5) * S, OY + (Math.floor(i / G.n) + .5) * S] };
  };
  window.ApneNonogramView = { make, THEMES, TILES, onto };
})();
