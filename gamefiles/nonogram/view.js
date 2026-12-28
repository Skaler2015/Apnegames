/* Nonogram for Apne Games: how the board looks. Colour themes, the drawing on a canvas, zooming and moving.
   One continuous grid, one colour for filled squares. Works on the shared state G (see game.js) and never changes the puzzle. */
(() => {
  'use strict';
  /* f: filled square, n: filled square on a dark board, a: accent for buttons. The other colours follow from these. star: opened with golden stars. */
  const THEMES = {
    purple: { name: 'Apne Purple', f: '#514568', n: '#b9a3e6', a: '#8054b3', set: { cbg: '#efedf5', ink: '#342b48', grid: '#d1cdd8', bold: '#454052' } },
    navy: { name: 'Dark navy', f: '#22335e', n: '#9db4ee', a: '#2f4f9e' },
    black: { name: 'Classic black', f: '#1c1c1e', n: '#e4e4e8', a: '#3c3c42' },
    ocean: { name: 'Ocean blue', f: '#0b5c80', n: '#7cc8ec', a: '#0b6e99' },
    forest: { name: 'Forest green', f: '#22593b', n: '#86cfa2', a: '#2a7049' },
    burgundy: { name: 'Burgundy', f: '#742238', n: '#eb9fb2', a: '#9a2c4a' },
    graphite: { name: 'Graphite', f: '#434b54', n: '#b4c0cc', a: '#55606b' },
    amoled: { name: 'AMOLED dark', f: '#c9b6f2', n: '#c9b6f2', a: '#a98be6', night: 1, set: { bg: '#000000', cell: '#0b0b0e', cbg: '#17171c', ink: '#f2f2f6', grid: '#2f2f38', bold: '#85858f' } },
    sunset: { name: 'Sunset orange', f: '#9a3c12', n: '#f5ab80', a: '#b04a17', star: 1 },
    pastel: { name: 'Soft pastel', f: '#5f6bb0', n: '#aab4f0', a: '#5d6bb0', star: 1 }
  };
  const STAR = '#ffbe32', BAD = '#ef476f', GOOD = '#36a875';
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  /* all colours of the board for one theme, light or dark */
  const colours = (t, dark, hc) => {
    const night = dark || !!t.night, a = t.a, base = night ? { bg: mix('#121117', a, .06), cell: mix('#1c1b23', a, .07), cbg: mix('#282631', a, .12), ink: mix('#f3f1f8', a, .06), grid: mix('#3d3a49', a, .1), bold: mix('#9691a3', a, .12), fill: t.n, x: mix('#a09bb0', a, .1), acc: t.n, on: '#15121c' }
      : { bg: '#ffffff', cell: '#fafafc', cbg: mix('#f4f4f8', a, .09), ink: mix('#1d1a26', a, .22), grid: mix('#d6d5dc', a, .08), bold: mix('#3b3946', a, .16), fill: t.f, x: mix('#7a7688', a, .2), acc: a, on: '#ffffff' };
    const c = { ...base, ...(!dark || t.night ? t.set : null), night }; if (hc) Object.assign(c, night ? { bg: '#000000', cell: '#000000', cbg: '#141414', ink: '#ffffff', grid: '#8a8a8a', bold: '#ffffff', x: '#ffffff', fill: '#ffffff' } : { cell: '#ffffff', cbg: '#ffffff', ink: '#000000', grid: '#777777', bold: '#000000', x: '#333333', fill: '#000000' });
    c.hot = mix(c.cell, c.acc, night ? .2 : .11); c.chot = mix(c.cbg, c.acc, night ? .34 : .24); return c;
  };

  const make = G => {
    const R = window.ApneNonogramRules, opt = G.opt, range = n => [...Array(n).keys()], FX = { cell: 160, line: 520, bad: 560, star: 760 };
    let cv, cx, area, D = 1, S = 0, S0 = 0, OX = 0, OY = 0, CX = 0, CY = 0, Z = 1, px = 0, py = 0, F = 12, CW = 0, CH = 0, AW = 0, AH = 0, f = .46, k = .62, gap = .24, waiting = 0, skin = null;
    const fx = new Map(), T = () => skin ??= colours(THEMES[opt.theme] || THEMES.purple, G.dark(), !!opt.hc), still = () => Apne.still() || !!opt.still, coarse = matchMedia('(pointer:coarse)').matches;
    const line = q => q < G.n ? G.g.slice(q * G.n, q * G.n + G.n) : range(G.n).map(r => G.g[r * G.n + q - G.n]), clue = q => q < G.n ? G.puz.cl.r[q] : G.puz.cl.c[q - G.n], cells = q => range(G.n).map(i => q < G.n ? q * G.n + i : i * G.n + q - G.n);
    const same = q => { const c = clue(q), r = R.runs(line(q)); return r.length === c.length && r.every((x, i) => x === c[i]); };
    /* which lines have what their numbers ask for, and which single numbers are placed: a number counts when everything between it and the edge is known. Only the two lines of a changed square are looked at again. */
    let ok = [], set = [], ring = null;
    const placed = q => { const l = line(q), c = clue(q), out = c.map(() => false), n = l.length, walk = (at, step, j) => { let i = at; while (i >= 0 && i < n && j >= 0 && j < c.length) { if (l[i] === 2) { i += step; continue; } if (l[i] !== 1) return; let m = 0; while (l[i] === 1) { m++; i += step; } if (m !== c[j]) return; out[j] = true; j += step; } }; walk(0, 1, 0); walk(n - 1, -1, c.length - 1); return out; };
    const settle = i => { const n = G.n; for (const q of i === undefined ? range(2 * n) : [Math.floor(i / n), n + i % n]) { const now = same(q); if (i !== undefined && now && !ok[q] && !G.over && G.kind !== 'edit' && clue(q)[0] > 0) { G.lineDone?.(q); if (!still()) { fx.set('l' + q, performance.now()); paint(); } } ok[q] = now; set[q] = now ? null : placed(q); } if (i === undefined) ok.length = set.length = 2 * n; };

    /* ---------- when to draw: many changes in one moment are drawn once ---------- */
    const life = q => typeof q === 'number' ? FX.cell : FX[{ b: 'bad', l: 'line', s: 'star' }[q[0]]];
    const paint = () => { if (!waiting) waiting = requestAnimationFrame(t => { waiting = 0; for (const [q, t0] of fx) if (t - t0 > life(q)) fx.delete(q); draw(); if (fx.size) paint(); }); };
    const start = q => { if (!still()) fx.set(q, performance.now()); paint(); }, pop = i => start(i), shake = i => start('b' + i), shine = i => start('s' + i);

    /* ---------- sizes ---------- */
    const unit = z => { const s = Math.floor(S0 * z * D) / D; return z === 1 ? s : Math.min(s, Math.max(S0, Math.min(13 / f, S0 * 2, .42 * AW / G.rw, .42 * AH / G.cw))); };
    function layout() {
      const w = area.clientWidth, h = area.clientHeight, n = G.n, puz = G.puz; if (!w || !h || !puz) return; D = Math.min(3, devicePixelRatio || 1); AW = w; AH = h;
      const big = opt.big ? 1.25 : 1, rows = puz.cl.r, cols = puz.cl.c; f = Math.min(.74, (n > 10 ? .58 : .44) * big); gap = n > 10 ? .22 : .24; k = f * 1.06 + .06;
      G.rw = Math.max(...rows.map(x => x.reduce((a, v) => a + String(v).length * .58 * f + gap, 0))) + .24; G.cw = Math.max(1, ...cols.map(x => x.length)) * k + .26;
      S0 = Math.min((w - 10) / (n + G.rw), (h - 10) / (n + G.cw), 84); S = Math.floor(S0 * Z * D) / D; F = unit(Z); CW = F * G.rw; CH = F * G.cw;
      const at = v => Math.round(v * D) / D, fit = (all, sn, c, p) => { const room = all - c - 5; if (sn <= room) return [at((all - sn - c) / 2 + c), null, 0]; const q = Math.max(0, Math.min(p, sn - room)); return [at(c + 3 - q), at(c + 3), q]; };
      let a; [OX, a, px] = fit(w, S * n, CW, px); CX = a ?? OX; [OY, a, py] = fit(h, S * n, CH, py); CY = a ?? OY;
      const W = Math.round(w * D), H = Math.round(h * D); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = w + 'px'; cv.style.height = h + 'px'; } G.ui.root.classList.toggle('zoomed', Z > 1); cancelAnimationFrame(waiting); waiting = 0; draw(); if (fx.size) paint();
    }
    /* a level without a drawing of its own gets two colours that belong to its number */
    const glow = i => { const n = G.n, h = (typeof G.key === 'number' ? G.key : [...String(G.key ?? '')].reduce((a, x) => a * 31 + x.charCodeAt(0) | 0, 7) >>> 0) * 47 % 360, t = (Math.floor(i / n) + i % n) / (2 * n - 2), H = (h + t * 70) % 360, s = .55, l = .4 + t * .16, m = s * Math.min(l, 1 - l), q = x => { const y = (x + H / 30) % 12; return Math.round(255 * (l - m * Math.max(-1, Math.min(y - 3, 9 - y, 1)))).toString(16).padStart(2, '0'); }; return '#' + q(0) + q(8) + q(4); };
    /* the colour of a square in the finished picture */
    const tint = i => { const p = G.puz; if (p.pix) return p.pix[i] === '.' ? G.sky : G.ART.pal[p.pix[i].toLowerCase()]; if (p.paint) return p.paint[i] || '#eef3fb'; return p.sol[i] ? glow(i) : '#f6f4fa'; };
    const starPath = (x, y, r) => { cx.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, q = j % 2 ? r * .46 : r; cx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } cx.closePath(); };

    /* ---------- the board ---------- */
    function draw() {
      if (!S || !G.puz) return; const n = G.n, puz = G.puz, g = G.g, W = S * n, t = T(), edit = G.kind === 'edit', won = G.phase === 'won', cur = G.cur, over = G.over, now0 = performance.now(), one = 1 / D;
      cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, AW, AH); cx.textBaseline = 'middle'; cx.textAlign = 'center';
      const right = Math.min(AW, OX + W), low = Math.min(AH, OY + W), first = Math.max(0, Math.floor((CY - OY) / S)), last = Math.min(n - 1, Math.floor((AH - OY) / S)), left0 = Math.max(0, Math.floor((CX - OX) / S)), end = Math.min(n - 1, Math.floor((AW - OX) / S)), gone = won ? Math.max(0, 1 - G.reveal / .3) : 1;
      const flash = q => { const a = fx.get('l' + q); return a === undefined ? 0 : Math.max(0, 1 - (now0 - a) / FX.line); }, dim = opt.lines !== false && !edit;

      /* ---------- the numbers ---------- */
      if (gone > 0) {
        const size = Math.max(6, Math.min(F * f, S * .92)), wide = Math.max(1, F * f * .1); cx.font = `700 ${size.toFixed(1)}px "Bricolage Grotesque", sans-serif`;
        const num = (v, x, y, done, hot, w) => { cx.globalAlpha = gone * (done ? opt.hc ? .62 : .42 : 1); cx.fillStyle = t.ink; cx.fillText(v, x, y); if (done && size > 7) { cx.fillRect(x - w / 2 - 1, y - wide / 2, w + 2, wide); } };
        const panel = (q, x, y, w, h) => { const hot = cur && !over && (q < n ? cur[0] === q : cur[1] === q - n), fl = flash(q); cx.globalAlpha = gone; cx.fillStyle = hot ? t.chot : t.cbg; cx.fillRect(x, y, w, h); if (fl) { cx.globalAlpha = fl * .5; cx.fillStyle = GOOD; cx.fillRect(x, y, w, h); } if (G.lit === q) { cx.globalAlpha = gone; cx.strokeStyle = GOOD; cx.lineWidth = 2.5; cx.strokeRect(x + 1.25, y + 1.25, w - 2.5, h - 2.5); } return hot; };
        cx.save(); cx.beginPath(); cx.rect(0, CY, CX, AH - CY); cx.clip(); const x0 = Math.max(0, CX - CW);
        for (let r = first; r <= last; r++) { const y = OY + r * S, hot = panel(r, x0, y + one, CX - x0 - 3, S - one), cl = puz.cl.r[r]; let x = CX - F * gap * .5 - 4; for (let i = cl.length - 1; i >= 0; i--) { const w = cx.measureText(cl[i]).width; num(cl[i], x - w / 2, y + S * .53, dim && (ok[r] || set[r]?.[i]), hot, w); x -= w + F * gap; } }
        cx.restore(); cx.save(); cx.beginPath(); cx.rect(CX, 0, AW - CX, CY); cx.clip(); const y0 = Math.max(0, CY - CH);
        for (let c = left0; c <= end; c++) { const x = OX + c * S, hot = panel(n + c, x + one, y0, S - one, CY - y0 - 3), cl = puz.cl.c[c]; for (let i = cl.length - 1, j = 0; i >= 0; i--, j++) num(cl[i], x + S / 2, CY - 3 - F * (k * .5 + .06) - j * F * k, dim && (ok[n + c] || set[n + c]?.[i]), hot, cx.measureText(cl[i]).width); }
        cx.restore(); cx.globalAlpha = 1;
      }

      /* ---------- the squares ---------- */
      cx.save(); cx.beginPath(); cx.rect(CX, CY, right - CX, low - CY); cx.clip(); cx.fillStyle = t.cell; cx.fillRect(CX, CY, right - CX, low - CY);
      if (cur && !over) { cx.fillStyle = t.hot; cx.fillRect(OX, OY + cur[0] * S, W, S); cx.fillRect(OX + cur[1] * S, OY, S, W); }
      const helped = G.auto() && !over && !edit, trial = G.trial, hint = G.pend && G.pend.level > 2 ? G.pend : null, cross = (x, y, w, a = S * .29) => { cx.lineWidth = w; cx.beginPath(); cx.moveTo(x + a, y + a); cx.lineTo(x + S - a, y + S - a); cx.moveTo(x + S - a, y + a); cx.lineTo(x + a, y + S - a); cx.stroke(); };
      if (won) { /* the lines fade and the picture takes on its colours, from the middle outwards */
        const mid = (n - 1) / 2;
        for (let r = first; r <= last; r++) for (let c = left0; c <= end; c++) { const i = r * n + c, base = puz.sol[i] ? t.fill : t.cell, p = Math.max(0, Math.min(1, (G.reveal - .32 - Math.hypot(r - mid, c - mid) / n * .4) / .34)); cx.fillStyle = p >= 1 ? tint(i) : p ? mix(base, tint(i), p) : base; cx.fillRect(OX + c * S, OY + r * S, S + one, S + one); }
      } else {
        for (const q of range(2 * n)) { const fl = flash(q); if (!fl || over) continue; cx.globalAlpha = fl * .4; cx.fillStyle = GOOD; q < n ? cx.fillRect(OX, OY + q * S, W, S) : cx.fillRect(OX + (q - n) * S, OY, S, W); } cx.globalAlpha = 1;
        /* all filled squares in one go */
        cx.fillStyle = t.fill; cx.beginPath(); for (let r = first; r <= last; r++) for (let c = left0; c <= end; c++) { const i = r * n + c; if (g[i] !== 1) continue; const t0 = fx.get(i), z = t0 === undefined ? 1 : .4 + .6 * (1 - (1 - Math.min(1, (now0 - t0) / FX.cell)) ** 3), o = S * (1 - z) / 2; cx.rect(OX + c * S + o, OY + r * S + o, S * z, S * z); } cx.fill();
        cx.lineCap = 'round'; cx.strokeStyle = t.x; const thin = Math.max(1.3, S * .075);
        for (let r = first; r <= last; r++) for (let c = left0; c <= end; c++) { const i = r * n + c, v = g[i], made = !v && helped && (ok[r] || ok[n + c]); if (v !== 2 && !made) continue; cx.globalAlpha = made ? .5 * (1 - Math.max(flash(r), flash(n + c)) * .8) : 1; cross(OX + c * S, OY + r * S, thin); } cx.globalAlpha = 1;
      }

      /* ---------- the lines ---------- */
      if (gone > 0) {
        cx.globalAlpha = gone; cx.fillStyle = t.grid; for (let i = 1; i < n; i++) if (i % 5) { cx.fillRect(OX + i * S, OY, one, W); cx.fillRect(OX, OY + i * S, W, one); }
        const b = Math.max(one * 2, Math.min(2.5, S * .07)) * (opt.hc ? 1.5 : 1), h = Math.round(b * D / 2) / D; cx.fillStyle = t.bold; for (let i = 5; i < n; i += 5) { cx.fillRect(OX + i * S - h, OY, h * 2, W); cx.fillRect(OX, OY + i * S - h, W, h * 2); } cx.globalAlpha = 1;
      }
      if (!won) {
        /* golden stars that wait for their square */
        if (G.gold && !over) for (const i of G.gold) { const r = Math.floor(i / n), c = i % n; if (G.found(i)) continue; const v = g[i], x = OX + (c + .5) * S, y = OY + (r + .5) * S; if (v) starPath(x + S * .3, y - S * .3, S * .17); else starPath(x, y, S * .3); cx.fillStyle = STAR; cx.fill(); cx.lineWidth = Math.max(.8, S * .035); cx.strokeStyle = t.night ? '#5a3d00' : '#b87900'; cx.stroke(); }
        for (let r = first; r <= last; r++) for (let c = left0; c <= end; c++) {
          const i = r * n + c, v = g[i], x = OX + c * S, y = OY + r * S;
          if (trial !== null && v && v !== +trial[i]) { cx.strokeStyle = '#d98200'; cx.lineWidth = Math.max(1.5, S * .08); cx.setLineDash([S * .18, S * .12]); cx.strokeRect(x + S * .13, y + S * .13, S * .74, S * .74); cx.setLineDash([]); }
          if (v && opt.errors && G.showBad() && (v === 1) !== !!puz.sol[i]) { cx.strokeStyle = BAD; cx.lineWidth = Math.max(2, S * .1); cx.strokeRect(x + S * .08, y + S * .08, S * .84, S * .84); cx.fillStyle = BAD; cx.beginPath(); cx.moveTo(x + S, y); cx.lineTo(x + S, y + S * .4); cx.lineTo(x + S * .6, y); cx.fill(); }
          if (hint?.cells.includes(i) && !v) { const w = hint.val[hint.cells.indexOf(i)]; cx.fillStyle = '#ffd97a'; cx.globalAlpha = .55; cx.fillRect(x, y, S, S); cx.globalAlpha = 1; if (w === 2) { cx.strokeStyle = '#1d7d55'; cross(x, y, Math.max(2, S * .1)); } else { cx.fillStyle = GOOD; cx.fillRect(x + S * .24, y + S * .24, S * .52, S * .52); } cx.strokeStyle = GOOD; cx.lineWidth = Math.max(1.5, S * .07); cx.strokeRect(x + 1.5, y + 1.5, S - 3, S - 3); }
          if (G.unsure?.has(i)) { cx.strokeStyle = BAD; cx.lineWidth = 2.5; cx.strokeRect(x + 2, y + 2, S - 4, S - 4); cx.fillStyle = v === 1 ? t.on : t.night ? '#ff9aae' : '#c22a50'; cx.font = `700 ${S * .55}px Figtree, sans-serif`; cx.fillText('?', x + S / 2, y + S * .54); }
        }
        /* a wrong move: the square turns red, a ring runs outwards, then the right mark stays */
        for (const [q, t0] of fx) { if (typeof q !== 'string') continue; const i = +q.slice(1), x = OX + (i % n + .5) * S, y = OY + (Math.floor(i / n) + .5) * S, p = Math.min(1, (now0 - t0) / life(q)); if (q[0] === 'b') { cx.globalAlpha = 1 - p * p; cx.fillStyle = BAD; cx.fillRect(x - S / 2, y - S / 2, S, S); cx.strokeStyle = '#fff'; cross(x - S / 2, y - S / 2, Math.max(2, S * .12)); cx.globalAlpha = (1 - p) * .8; cx.strokeStyle = BAD; cx.lineWidth = Math.max(2, S * .14 * (1 - p) + 1); cx.beginPath(); cx.arc(x, y, S * (.5 + p * 1.7), 0, 7); cx.stroke(); } else if (q[0] === 's') { cx.globalAlpha = 1 - p * p; starPath(x, y - p * S * .8, S * (.32 + p * .5)); cx.fillStyle = STAR; cx.fill(); cx.strokeStyle = '#b87900'; cx.lineWidth = 1; cx.stroke(); } } cx.globalAlpha = 1;
        if (G.lit !== null && !over) { const q = G.lit; cx.strokeStyle = GOOD; cx.lineWidth = 3; q < n ? cx.strokeRect(OX + 1.5, OY + q * S + 1.5, W - 3, S - 3) : cx.strokeRect(OX + (q - n) * S + 1.5, OY + 1.5, S - 3, W - 3); }
        if (cur && !over) { const x = OX + cur[1] * S, y = OY + cur[0] * S; if (G.showCur) { cx.strokeStyle = t.cell; cx.lineWidth = 5; cx.strokeRect(x + 2, y + 2, S - 4, S - 4); } cx.strokeStyle = t.acc; cx.lineWidth = G.showCur ? 3 : 1.5; cx.strokeRect(x + 1.5, y + 1.5, S - 3, S - 3); }
      }
      cx.restore();
      if (gone > 0) { cx.globalAlpha = gone; cx.strokeStyle = t.bold; cx.lineWidth = opt.hc ? 3 : 2; cx.strokeRect(CX - 1, CY - 1, right - CX + 2, low - CY + 2); cx.globalAlpha = 1; }
      /* the corner between the numbers is free: while zoomed in, it shows which part of the board is on the screen. It holds the player's own squares, never the answer. */
      if (Z > 1 && !won && CW > 40 && CH > 40) { const m = Math.min(CW, CH, 96) - 10, u = m / n, x = CX - m - 7, y = CY - m - 7; cx.fillStyle = t.cbg; cx.fillRect(x - 2, y - 2, m + 4, m + 4); cx.fillStyle = t.fill; cx.beginPath(); for (let i = 0; i < n * n; i++) if (g[i] === 1) cx.rect(x + i % n * u, y + Math.floor(i / n) * u, u, u); cx.fill(); cx.strokeStyle = t.acc; cx.lineWidth = 1.5; cx.strokeRect(x + (CX - OX) / S * u, y + (CY - OY) / S * u, Math.min(m, (right - CX) / S * u), Math.min(m, (low - CY) / S * u)); }
      if (ring) { const x = Math.max(24, Math.min(AW - 24, OX + (ring[1] + .5) * S)), y = Math.max(20, OY + ring[0] * S - 28); cx.fillStyle = t.night ? '#ffffff' : '#1d1a26'; cx.beginPath(); cx.roundRect(x - 21, y - 16, 42, 32, 16); cx.fill(); cx.fillStyle = t.night ? '#1d1a26' : '#ffffff'; cx.font = '800 19px "Bricolage Grotesque", sans-serif'; cx.fillText(ring[2], x, y + 1); }
    }
    /* zoom keeps the point under the fingers in place */
    const top = () => S0 ? Math.max(1.8, 52 / S0) : 2, zoom = (z, x = AW / 2, y = AH / 2) => { z = Math.max(1, Math.min(top(), z)); if (z < 1.05) z = 1; if (z === Z) return; const gx = (x - OX) / S, gy = (y - OY) / S; Z = z; const s = Math.floor(S0 * z * D) / D, u = unit(z); px = u * G.rw + 3 - (x - gx * s); py = u * G.cw + 3 - (y - gy * s); layout(); };
    const pan = (dx, dy) => { px -= dx; py -= dy; layout(); }, fitAll = () => { Z = 1; px = py = 0; layout(); };
    /* large puzzles open close enough to be tapped with a finger */
    const near = () => { if (coarse && S0 && S0 < 20) { Z = 1; zoom(26 / S0, 0, 0); px = py = 0; layout(); } };
    /* moves the board so that the chosen square can be seen */
    const show = () => { if (Z === 1 || !G.cur) return paint(); const x = OX + G.cur[1] * S, y = OY + G.cur[0] * S; pan(x < CX ? CX - x : x + S > AW ? AW - x - S - 4 : 0, y < CY ? CY - y : y + S > AH ? AH - y - S - 4 : 0); };
    const at = (X, Y) => { const r = cv.getBoundingClientRect(), x = X - r.left, y = Y - r.top, c = Math.floor((x - OX) / S), q = Math.floor((y - OY) / S); return x >= CX - 2 && y >= CY - 2 && c >= 0 && c < G.n && q >= 0 && q < G.n ? [q, c] : null; };
    /* how far a finger at the edge should push the board while it draws */
    const edge = (X, Y) => { if (Z === 1) return null; const r = cv.getBoundingClientRect(), x = X - r.left, y = Y - r.top, d = (v, a, b) => v < a + 22 ? 7 : v > b - 22 ? -7 : 0, e = [d(x, CX, AW), d(y, CY, AH)]; return e[0] || e[1] ? e : null; };
    const sheet = () => { skin = null; const t = T(), s = document.documentElement.style; G.ui.root.classList.toggle('night', t.night); for (const [k, v] of Object.entries({ sheet: t.bg, ink0: t.ink, acc: t.acc, onacc: t.on, tone: t.cbg, gap: t.grid })) s.setProperty('--n-' + k, v); };
    return { mount(a, c) { area = a; cv = c; cx = cv.getContext('2d'); }, layout, paint, draw, settle, pop, shake, shine, zoom, pan, fitAll, near, show, at, edge, sheet, tint, theme: T, still, line, clue, cells, len: x => x, get Z() { return Z; }, get S() { return S; }, get tiny() { return coarse && Z === 1 && S < 17; }, get ok() { return ok; }, set ring(v) { ring = v; }, home() { Z = 1; px = py = 0; fx.clear(); }, where: i => [OX + (i % G.n + .5) * S, OY + (Math.floor(i / G.n) + .5) * S], get CX() { return CX; }, get CY() { return CY; } };
  };
  window.ApneNonogramView = { make, THEMES, colours, STAR };
})();
