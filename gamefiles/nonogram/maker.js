/* Nonogram for Apne Games: the puzzle maker. Draw, or turn a photo into squares; the numbers, the check and the difficulty come by themselves.
   A finished puzzle travels in its link, so nothing is uploaded: neither the drawing nor a photo. */
(() => {
  'use strict';
  window.ApneNonogramMaker = G => {
    const T = G.T, R = G.R, SIZE = [5, 10, 15, 20], DRAFT = 'nonodraft'; let name = '', edit = null, saved = true, state = null;
    const sol = () => G.g.map(v => +(v === 1)), count = () => sol().reduce((a, b) => a + b, 0), hexOf = () => G.hex(sol());
    const open = (n = 10, g, title = '', from = null) => {
      if (G.side) G.go('idle'); else if (G.on) G.shutRound(); G.go('idle'); G.place('edit', null, { n, sol: null, cl: { r: [], c: [] } }, 2); G.enter(); G.clean(); G.g = g ? [...g] : Array(n * n).fill(0); G.puz.cl = R.clues(sol(), n); G.slips = G.hints = 0; G.fixed.clear(); G.hi = []; G.re = []; name = title; edit = from; saved = true; G.ui.unpack({ variant: 'own' }); G.ui.clock = false; G.go('edit'); G.setTool(1); G.dress(); note();
    };
    /* the note under the board: can this drawing be solved, and how hard is it? */
    const judge = () => { if (count() < G.n) return { ok: false, few: true }; const v = R.validate(R.clues(sol(), G.n), G.n); if (v.ok) v.diff = R.analyse(R.clues(sol(), G.n), G.n)?.level ?? 2; return v; };
    const note = () => {
      state = judge(); const text = state.few ? T('Draw a picture. The numbers appear by themselves.') : state.ok ? `${Apne.ico('check')} ${T('This puzzle has one answer and needs no guessing. Difficulty: {0}.', T(R.NAMES[state.diff]))}` : T('{0} squares would still need a guess.', state.open?.length || 0);
      G.coach(`${name ? `<b>${Apne.esc(name)}</b> ` : ''}${text}`, [...(state.ok ? [[T('Save and share'), finish, '']] : state.open ? [[T('Show where'), () => { G.unsure = new Set(state.open); G.V.paint(); Apne.toast(T('Change the picture near the question marks.')); }, '']] : []), [T('More'), menu], [T('Leave'), leave]]);
    };
    let wait = 0; const changed = () => { G.puz.cl = R.clues(sol(), G.n); saved = false; G.V.settle(); G.V.layout(); clearTimeout(wait); wait = setTimeout(() => { if (G.kind !== 'edit') return; Apne.setPref(DRAFT, count() ? { n: G.n, h: hexOf(), t: name } : null); note(); }, 250); };
    const entry = m => G.B.mine.findIndex(x => x[0] === m[0] && x[1] === m[1]);
    /* the same picture is kept once; an edited puzzle takes the place of the old one */
    const keep = (t, draft) => { const h = hexOf(), m = [G.n, h, t, draft ? 1 : 0]; delete G.B.del[G.n + h]; if (edit) { const i = entry(edit); if (i >= 0) { const o = G.B.mine.splice(i, 1)[0]; if (o[1] !== h) G.B.del[o[0] + o[1]] = 1; } } const i = entry(m); if (i >= 0) G.B.mine.splice(i, 1); G.B.mine = [m, ...G.B.mine].slice(0, 40); edit = m; name = t; saved = true; Apne.setPref(DRAFT, null); G.write('nonogram', G.B, back()); };
    const back = () => { const d = Apne.peek('nonogram')?.data; if (!d) return { label: '', pct: 0, over: true }; const { s, ...m } = d; return m; };
    const cut = s => s.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 24);
    const ask = (h, text, buttons) => { const d = G.ui.ask(`<h2>${h}</h2><p>${text}</p><input class="copy" id="pname" maxlength="24" aria-label="${T('Name of your puzzle')}" placeholder="${T('Name of your puzzle')}" autocomplete="off">`, buttons.map(([t, fn, c]) => [t, fn && (() => fn(cut(d.querySelector('#pname').value))), c])); d.querySelector('#pname').value = name; return d; };
    const finish = () => ask(T('It works!'), T('Your puzzle can be solved without guessing. Give it a name. Your friend sees it after solving.'), [[T('Get the link'), t => { keep(t, false); send(edit); note(); }], [T('Save'), t => { keep(t, false); note(); Apne.toast(T('Saved. You find it under Picture collections.')); }, 'alt'], [T('Keep drawing'), null, 'alt']]);
    const menu = () => {
      const d = G.ui.ask(`<h2>${T('Puzzle maker')}</h2><h3>${T('Size')}</h3><div class="pick two" role="group" aria-label="${T('Size')}">${SIZE.map(s => `<button type="button" data-n="${s}" aria-pressed="${s === G.n}">${s}×${s}</button>`).join('')}</div><div class="opts"></div><input type="file" accept="image/*" id="pfile" hidden>`, [[T('Keep drawing')]]), box = d.querySelector('.opts');
      for (const [t, fn] of [...(count() ? [[state?.ok ? T('Save') : T('Save as a draft'), () => state?.ok ? finish() : ask(T('Save as a draft'), T('You can go on with it later.'), [[T('Save'), t => { keep(t, true); note(); Apne.toast(T('Saved. You find it under Picture collections.')); }], [T('Keep drawing'), null, 'alt']])]] : []), ...(state?.ok ? [[T('Try it yourself'), () => { keep(name, false); G.begin('own', code(edit)); }], [T('Save as a picture'), () => G.hub.sheet(edit || [G.n, hexOf(), name])]] : []), [T('Make one from a photo'), null], [T('Clear everything'), reset]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'switch'; b.innerHTML = t + Apne.ico('next'); b.onclick = () => { if (!fn) return d.querySelector('#pfile').click(); G.ui.close(); fn(); }; box.append(b); }
      d.querySelector('#pfile').onchange = e => { const f = e.target.files[0]; if (f) { G.ui.close(); photo(f); } };
      d.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const s = +b.dataset.n; G.ui.close(); if (s === G.n) return; if (!count()) return open(s, null, name); G.ui.ask(`<h2>${T('Change the size?')}</h2><p>${T('Your drawing stays in the top left corner. What does not fit is cut off.')}</p>`, [[T('Change size'), () => { const o = G.g, n = G.n; open(s, Array.from({ length: s * s }, (_, i) => { const r = Math.floor(i / s), c = i % s; return r < n && c < n ? o[r * n + c] : 0; }), name); changed(); }], [T('Keep drawing'), null, 'alt']]); });
    };
    const reset = () => G.ui.ask(`<h2>${T('Clear everything?')}</h2><p>${T('You can bring it back with Undo.')}</p>`, [[T('Clear'), () => { const l = G.g.flatMap((v, i) => v ? [[i, v, 0]] : []); l.forEach(x => G.set(x[0], 0)); G.step(l); changed(); G.info(); }], [T('Keep drawing'), null, 'alt']]);
    const leave = () => { const go = () => { Apne.setPref(DRAFT, null); G.leave(); }; if (saved || !count()) return go(); ask(T('Keep your drawing?'), T('It is not saved yet.'), [[T('Save and leave'), t => { keep(t, !state?.ok); go(); }], [T('Leave without saving'), go, 'alt'], [T('Keep drawing'), null, 'alt']]); };

    /* a photo becomes squares here in the browser: the middle of the picture, dark and light parted where the two groups are furthest apart */
    const photo = async file => {
      const url = URL.createObjectURL(file), im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; }); URL.revokeObjectURL(url); if (!im || !im.width) return Apne.toast(T('This file is not a picture that the browser can read.'));
      const n = G.n, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), q = 8; c.width = c.height = n * q; const s = Math.min(im.width, im.height); x.fillStyle = '#fff'; x.fillRect(0, 0, n * q, n * q); x.imageSmoothingQuality = 'high'; x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, n * q, n * q); const px = x.getImageData(0, 0, n * q, n * q).data, v = Array(n * n).fill(0);
      for (let i = 0; i < px.length; i += 4) { const p = i / 4, r = Math.floor(p / (n * q) / q), k = Math.floor(p % (n * q) / q); v[r * n + k] += (px[i] * .299 + px[i + 1] * .587 + px[i + 2] * .114) / (q * q); }
      const hist = Array(256).fill(0); v.forEach(a => hist[Math.min(255, Math.round(a))]++); let cutAt = 128, best = -1, w = 0, sum = 0; const all = hist.reduce((a, h, i) => a + h * i, 0); for (let t = 0; t < 255; t++) { w += hist[t]; sum += t * hist[t]; if (!w || w === n * n) continue; const m0 = sum / w, m1 = (all - sum) / (n * n - w), b = w * (n * n - w) * (m0 - m1) ** 2; if (b > best) { best = b; cutAt = t; } }
      const make = level => v.map(a => +(a <= level)), d = G.ui.ask(`<h2>${T('Your photo as squares')}</h2><div class="prev"></div><label class="slide">${T('Darker or lighter')}<input type="range" min="10" max="245" value="${cutAt}"></label><p class="soft">${T('The photo stays on your device. A few squares usually need a touch by hand afterwards.')}</p>`, [[T('Use it'), () => { const g = make(+d.querySelector('input').value), l = g.flatMap((a, i) => a === G.g[i] ? [] : [[i, G.g[i], a]]); l.forEach(([i, , a]) => G.set(i, a)); G.step(l); changed(); G.info(); }], [T('Cancel'), null, 'alt']]), show = () => { d.querySelector('.prev').innerHTML = G.hub.mini({ n, sol: make(+d.querySelector('input').value) }); }; d.querySelector('input').oninput = show; show();
    };

    /* ---------- links ---------- */
    const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))), code = m => `${m[0]}-${m[1]}-${m[2]}`;
    const send = m => G.ui.send(T('Send your puzzle'), T('I made a {0} Nonogram for you. Can you find the picture?', `${m[0]}×${m[0]}`), location.origin + '/games/nonogram#p=' + b64(code(m)), 'Nonogram');
    const visitor = () => {
      const m = location.hash.match(/^#p=([\w-]{4,600})$/); if (!m) return false; history.replaceState(null, '', location.pathname + location.search); let c = '', p = null; try { c = un64(m[1]); p = G.own(c); } catch {}
      if (!p) { Apne.toast(T('This puzzle link is not complete, so here is your own game.')); return true; } G.ui.ask(`<h2>${T('A friend made this for you')}</h2><p>${T('A {0} Nonogram. You see its name when you solve it.', `${p.n}×${p.n}`)}</p>`, [[T('Play it'), () => G.begin('own', c)], [T('Not now'), null, 'alt']]); return true;
    };
    /* everything one can do with a saved puzzle */
    const card = i => {
      const m = G.B.mine[i]; if (!m) return; const g = G.unhex(m[0], m[1]); G.ui.ask(`<h2>${Apne.esc(m[2] || T('No name'))}</h2><div class="prev">${G.hub.mini({ n: m[0], sol: g })}</div><p>${m[3] ? T('A draft, {0}', `${m[0]}×${m[0]}`) : `${m[0]}×${m[0]}`}</p>`, [...(m[3] ? [] : [[T('Send to a friend'), () => send(m)], [T('Play it'), () => G.begin('own', code(m)), 'alt']]), [T('Edit'), () => open(m[0], g, m[2], m), m[3] ? '' : 'alt'], ...(m[3] ? [] : [[T('Save as a picture'), () => G.hub.sheet(m), 'alt']]), [T('Delete'), () => G.ui.ask(`<h2>${T('Delete this puzzle?')}</h2><p>${T('Links you have already sent keep working.')}</p>`, [[T('Delete'), () => { const j = entry(m); if (j >= 0) { G.B.mine.splice(j, 1); G.B.del[m[0] + m[1]] = 1; G.write('nonogram', G.B, back()); G.hub.draw(); } }], [T('Keep it'), null, 'alt']]), 'alt'], [T('Close'), null, 'alt']]);
    };
    const start = () => { const d = Apne.pref(DRAFT, null); if (d && [5, 10, 15, 20].includes(d.n) && /^[0-9a-f]+$/.test(d.h || '')) { open(d.n, G.unhex(d.n, d.h).concat(Array(d.n * d.n).fill(0)).slice(0, d.n * d.n), cut(String(d.t || ''))); saved = false; Apne.toast(T('Your last drawing is back.')); } else open(); };
    return { open, start, changed, reset, visitor, card, send, leave };
  };
})();
