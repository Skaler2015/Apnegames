/* The frame around every built-in game: clock, score line, tool buttons, pause, sound, full screen, dialogs. */
(() => {
  'use strict';
  const I = { restart: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5', undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3', hint: 'M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5C14.8 15.2 15 16 15 16H9S9.2 15.2 8.5 14.5Z', auto: 'M13 2 4 14h7l-1 8 9-12h-7l1-8Z', add: 'M12 5v14M5 12h14', pause: 'M9 5v14M15 5v14', on: 'M4 9v6h4l5 4V5L8 9H4ZM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', off: 'M4 9v6h4l5 4V5L8 9H4ZM17 9.5l5 5M22 9.5l-5 5', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', notes: 'M4 20l1-5L16 4l4 4L9 19l-5 1ZM14 6l4 4', erase: 'M8 20H20M5 15l9-10 6 5-8 10H8l-3-5ZM9 10l6 6', check: 'M4 12l5 5L20 6', cross: 'M6 6l12 12M18 6 6 18', drop: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z', one: 'M5 4h14v16H5ZM10 9.5l2.5-1.5v8', flag: 'M6 21V4l12 4.5L6 13', next: 'M5 12h14M13 6l6 6-6 6', zoom: 'M11 4a7 7 0 1 0 .01 0M16 16l5 5M8 11h6M11 8v6', fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M9 9h6v6H9Z', keys: 'M3 7h18v11H3ZM7 11h.01M11 11h.01M15 11h.01M8 15h8', chart: 'M4 20h16M7 16v-5M12 16V6M17 16v-8', target: 'M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 12v.01', book: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2ZM5 17a2 2 0 0 1 2-2h12M9 8h6', sort: 'M4 6h16M4 12h11M4 18h6', fill: 'M5 5h14v14H5Z', look: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0', guess: 'M9 9a3 3 0 1 1 4.2 2.8C12.4 12.2 12 13 12 14M12 17.5v.5M12 3a9 9 0 1 0 .01 0', photo: 'M4 5h16v14H4ZM4 16l5-5 4 4 2-2 5 4M15 9h.01', film: 'M9 5v14l11-7ZM4 5v14', star: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8Z', out: 'M5 12h14', cal: 'M4 6h16v14H4ZM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4', lock: 'M6 11h12v9H6ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3', pencil: 'M4 20l1-5L16 4l4 4L9 19l-5 1ZM14 6l4 4', back: 'M15 5l-7 7 7 7', gear: 'M12 9a3 3 0 1 0 .01 0M12 5a7 7 0 1 0 .01 0M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1', more: 'M5 12h.01M12 12h.01M19 12h.01', heart: 'M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20Z' };
  /* board colours: [main, bar]. The first one is the game's own. */
  const THEMES = { classic: ['Classic'], midnight: ['Midnight', '#2f4070', '#1a2545'], forest: ['Forest', '#1f6b3f', '#124226'], ocean: ['Ocean', '#0e6a80', '#083f4d'], plum: ['Plum', '#7a2a6b', '#4c1742'], copper: ['Copper', '#8a4420', '#572a11'], slate: ['Slate', '#465459', '#283235'] };
  /* games in which the colour-blind setting changes something */
  const CB = ['ludo', 'water-sort', 'four-in-a-row', 'snakes-ladders', 'nonogram', 'carrom', 'checkers', 'minesweeper', 'solitaire', 'rummy', 'sudoku'];
  const look = Apne.pref('look', {}); Apne.cb = !!look.cb;

  Apne.ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
  Apne.shell = o => {
    /* o.tr: a game may bring its own texts for the frame in another language. {0} stands for a value. */
    const tr = o.tr || ((s, ...a) => a.length ? s.replace(/\{(\d)\}/g, (m, i) => a[i]) : s);
    const root = document.getElementById('stage'); root.className = 'shell ' + o.cls;
    const dress = () => { const t = THEMES[look.t] || THEMES.classic, own = o.skin?.(), c = own || (t[1] ? [t[1], t[2]] : o.color); ui.color = c; ui.theme = !own && t[1] ? look.t : 'classic'; root.style.setProperty('--felt', c[0]); root.style.setProperty('--bar', c[1]); root.classList.toggle('cb', !!look.cb); root.classList.toggle('left', !!look.left); o.onLook?.(); };
    const tools = [...o.tools, { id: 'restart', icon: 'restart', label: tr('Restart'), key: 'r', run: () => o.restart() }, ...(o.create ? [{ id: 'new', icon: 'add', label: tr('New'), key: 'n', run: () => o.create() }] : [])];
    root.innerHTML = `<div class="bar"><button data-a="pause" aria-label="${tr('Pause')}">${Apne.ico('pause')}</button>${o.info.map(([k, l]) => `<div><b data-t="${k}"></b><span>${l}</span></div>`).join('')}<button data-a="look" aria-label="${tr('Board settings')}">${Apne.ico('look')}</button><button data-a="sound"></button><button data-a="full" aria-label="${tr('Full screen')}">${Apne.ico('full')}</button></div><div class="board"></div><div class="tools" style="--n:${tools.length}">${tools.map(t => `<button data-a="${t.id}">${Apne.ico(t.icon)}<span>${t.label}</span></button>`).join('')}</div><div class="cover" hidden><h2>${tr('Game paused')}</h2><button class="btn" data-a="pause">${tr('Resume')}</button></div><dialog></dialog>`;
    let wide = null; const $ = s => root.querySelector(s), dlg = $('dialog'), cover = $('.cover'), board = $('.board');
    let must = false, held = false; const clock = () => o.time ? o.time(ui.secs) : Apne.time(ui.secs);
    const ui = {
      root, board, look, dress: () => dress(), sound: () => sound(), secs: 0, clock: false, paused: false, meta: { variant: '', started: false, ended: false },
      set(k, v) { const n = $(`[data-t="${k}"]`); if (n && n.textContent !== String(v)) { n.textContent = v; n.classList.toggle('long', String(v).length > 6); } },
      tool: id => $(`.tools [data-a="${id}"]`),
      get busy() { return ui.paused || dlg.open || held; },
      /* one round of play */
      fresh(variant) { const m = ui.meta; if (m.started && !m.ended) { m.ended = true; Apne.finished(o.id, m.variant, { won: false, seconds: ui.secs, ...(o.partial?.() || {}) }); } ui.secs = 0; ui.meta = { variant, started: false, ended: false, vs: m.vs }; ui.last = null; target(); ui.wake(); wide?.paint(); if (navigator.userActivation?.isActive) wide?.show(); },
      /* a game was chosen beside the board: bring the board to the front */
      front(how) { if (wide?.phone) wide.show(); else root.scrollIntoView(how); },
      touch() { if (!ui.meta.started) { ui.meta.started = true; Apne.started(o.id, ui.meta.variant); } },
      end(r) { if (ui.meta.ended) return { record: false }; ui.touch(); ui.meta.ended = true; ui.clock = false; const { hints = 0, ...rest } = r, x = Apne.finished(o.id, ui.meta.variant, { seconds: ui.secs, ...rest }); judge(r, hints); ui.news = Apne.log?.(o.id, ui.meta.variant, { won: r.won, score: r.score || 0, secs: ui.secs, hints: 'hints' in r ? hints : -1 }) || []; ui.record(); if (r.won) ui.cheer(); return x; },
      /* winning: bright game pieces fly out from the middle of the board */
      cheer() {
        if (Apne.still()) return; const n = document.createElement('div'); n.className = 'win'; n.setAttribute('aria-hidden', 'true'); const K = ['#ffb52e', '#e5484d', '#1fa79a', '#fff', '#5b8cff'], R = Math.min(root.clientWidth, 700);
        n.innerHTML = Array.from({ length: 34 }, (_, i) => { const a = i / 34 * 6.283 + Math.random() * .3, d = R * (.28 + Math.random() * .42); return `<i style="--w:${10 + i % 4 * 5}px;--r:${i % 3 ? '26%' : '50%'};--k:${K[i % 5]};--x:${Math.cos(a) * d | 0}px;--y:${Math.sin(a) * d + 60 | 0}px;--a:${200 + Math.random() * 500 | 0}deg;--t:${900 + Math.random() * 600 | 0}ms"></i>`; }).join('');
        root.append(n); try { n.popover = 'manual'; n.showPopover(); } catch {} setTimeout(() => n.remove(), 1600);
      },
      pack: () => ({ secs: ui.secs, ...ui.meta }),
      unpack(m) { ui.secs = m.secs || 0; ui.meta = { variant: m.variant || '', started: !!m.started, ended: !!m.ended, vs: m.vs }; ui.wake(); target(); wide?.paint(); },
      wake() { ui.paused = false; cover.hidden = true; ui.set('time', clock()); },
      pause(on = !ui.paused) { if (on && !ui.clock) return; ui.paused = on; cover.hidden = !on; o.onPause?.(on); if (on) { o.store(); cover.querySelector('button').focus({ preventScroll: true }); } },
      ask(html, buttons, esc = true) {
        if (dlg.open) dlg.close(); must = !esc; dlg.className = ''; dlg.innerHTML = html;
        buttons.forEach(([t, fn, cls], i) => { const b = document.createElement('button'); b.className = 'btn ' + (cls ?? (i ? 'alt' : '')); b.innerHTML = t; b.onclick = () => { dlg.close(); fn?.(); }; dlg.append(b); });
        dlg.oncancel = e => { if (!esc) e.preventDefault(); }; 
        /* a window that the game opens by itself waits until the player has pressed Play */
        held = !!wide?.away && !navigator.userActivation?.isActive; if (!held) dlg.showModal(); return dlg;
      },
      /* new-game window: groups of choices [key, heading, [[value, label], ...], chosen] */
      setup(title, groups, start, note = '') {
        const v = Object.fromEntries(groups.map(g => [g[0], g[3]]));
        const d = ui.ask(`<h2>${title}</h2>${note ? `<p>${note}</p>` : ''}${groups.map(([k, h, opts]) => `<div data-g="${k}" role="group" aria-label="${h}"><h3>${h}</h3><div class="pick${opts.length % 3 ? ' two' : ''}">${opts.map(([x, l]) => `<button type="button" data-v="${x}">${l}</button>`).join('')}</div></div>`).join('')}`, [['Start', () => start(v)], ['Close', null, 'alt']]);
        const paint = () => { d.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(v[b.closest('[data-g]').dataset.g]) === b.dataset.v)); for (const g of groups) if (g[4]) d.querySelector(`[data-g="${g[0]}"]`).hidden = !g[4](v); };
        d.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { v[b.closest('[data-g]').dataset.g] = b.dataset.v; paint(); }); paint(); return d;
      },
      close() { held = false; if (dlg.open) dlg.close(); },
      result(title, text, stats, again, top = '') {
        const vs = ui.verdict, news = ui.news || [], L = ui.last, more = L ? [[tr('Challenge a friend'), share, 'alt half'], [tr('Result picture'), () => picture(title, stats, L), 'alt half']] : []; ui.verdict = ''; ui.news = [];
        setTimeout(() => ui.ask(`${top}<h2>${title}</h2><p>${text}</p>${vs ? `<p class="vs">${vs}</p>` : ''}${news.map(n => `<p class="vs new">${Apne.ico('star')}${tr('New badge')}: ${tr(n)}</p>`).join('')}<div class="stats">${stats.map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join('')}</div>`, [...again, ...more, [tr('Close'), null, 'alt']]).classList.add('res'), typeof o.resultDelay === 'function' ? o.resultDelay() : o.resultDelay ?? 700);
      },
      record: () => Apne.record(document.getElementById('rec'), o.id, o.only),
      /* called once by each game after its saved state is on screen: opens a challenge that came with the link */
      invited() {
        setTimeout(() => { if (wide?.away && ui.meta.started && !held) ui.pause(true); });
        const c = link(); if (!c) return; if (P.today && c.d !== P.today) return Apne.toast(tr('That challenge was for an earlier puzzle. Today there is a new one for everyone.'));
        const name = Apne.esc(P.name || ''), l = label(c.v), goal = c.s ? `${tr('Score to beat')}: <b>${c.s.toLocaleString('en-IN')}</b>` : `${tr('Time to beat')}: <b>${Apne.time(c.t)}</b>`;
        const take = () => {
          if (P.today) { ui.meta.vs = c; target(); o.store(); return; }
          pending = c; if (o.deal) { if (!o.deal(c.p, c.v)) { pending = null; Apne.toast(tr('This challenge link is not complete, so here is a normal game.')); } } else o.create();
        };
        if (P.today && ui.meta.ended) return Apne.toast(tr('You have already solved this one. Challenge your friend back!'));
        ui.ask(`<h2>${tr('A friend challenges you')}</h2><p>${name}${l ? ', ' + l : ''}. ${goal}.</p><p>${P.today || c.p ? tr('You play exactly the same puzzle.') : o.deal ? tr('You start with an empty board.') : `Choose ${l || 'a new game'} to accept.`}${!P.today && !o.keeps && ui.meta.started && !ui.meta.ended ? ' Your saved game here will end.' : ''}</p>`, [[tr('Accept'), take], [tr('Not now'), null, 'alt']]);
      }
    };
    /* ---------- challenge a friend: the link itself carries the puzzle and the result, nothing is stored on the server ---------- */
    const P = window.APNE || {}, label = v => { const l = Apne.LABELS[o.id]?.[v]; return !l || v === 'daily' ? '' : l; }; let pending = null;
    const link = () => {
      const m = location.hash.match(/^#c=([\w-]{4,900})$/); if (!m) return null; history.replaceState(null, '', location.pathname + location.search);
      try { const c = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))), n = (x, max) => Number.isInteger(x) && x > 0 && x <= max ? x : 0, r = { v: typeof c.v === 'string' && (c.v === '' || Object.hasOwn(Apne.LABELS[o.id] || {}, c.v)) ? c.v : null, s: n(c.s, 1e9), t: n(c.t, 86400), p: typeof c.p === 'string' ? c.p : '', d: typeof c.d === 'string' ? c.d : '' }; return r.v === null || !r.s && !r.t ? null : r; } catch { return null; }
    };
    const target = () => { const m = ui.meta; if (pending && pending.v === m.variant) { m.vs = pending; pending = null; } const n = document.getElementById('dareinfo'), c = mine(); if (n) { n.hidden = !c; n.textContent = c ? `${tr('Challenge from a friend.')} ${c.s ? tr('Score to beat') + ': ' + c.s.toLocaleString('en-IN') : tr('Time to beat') + ': ' + Apne.time(c.t)}` : ''; } };
    const mine = () => { const c = ui.meta.vs; return c && c.v === ui.meta.variant && (P.today ? c.d === P.today : !c.p || !o.puzzle || c.p === o.puzzle()) ? c : null; };
    const judge = (r, hints) => {
      const score = Math.round(r.score || 0), good = !['friends', 'own'].includes(ui.meta.variant) && (r.won || r.keepScore && score > 0), c = mine(); ui.last = good ? { v: ui.meta.variant, s: P.today ? 0 : score, t: ui.secs, h: hints } : null; ui.verdict = ''; if (!c) return;
      const a = c.s ? score - c.s : r.won ? c.t - ui.secs : -1, own = c.s ? tr('{0} points', c.s.toLocaleString('en-IN')) : Apne.time(c.t); if (!r.won && !r.keepScore) return;
      ui.verdict = a > 0 ? tr("You beat your friend's {0}!", own) : a === 0 ? tr('Exactly level with your friend: {0}.', own) : tr("Your friend's {0} is still ahead.", own); if (a > 0) ui.meta.vs = null;
    };
    function share() {
      const L = ui.last, name = P.name || document.title, l = L ? label(L.v) : '', full = name + (L?.v === 'cpu' ? ' against the computer' : l ? ` (${l})` : ''), p = L && !P.today && o.puzzle?.() || '';
      const text = o.dare?.(L, p) || (!L ? `I am playing ${name} on Apne Games. It is free and opens in the browser. Can you beat me?` : P.today ? `I solved today's ${name} in ${Apne.time(L.t)}${L.h ? ` with ${L.h} ${L.h === 1 ? 'hint' : 'hints'}` : ' without a hint'}. You get the same puzzle. Can you beat my time?` : L.s ? `I scored ${L.s.toLocaleString('en-IN')} in ${full} on Apne Games. ${p ? 'You get the same puzzle. ' : ''}Can you beat me?` : `I won ${full} in ${Apne.time(L.t)} on Apne Games. Can you do it faster?`);
      const url = location.origin + location.pathname + (L ? '#c=' + btoa(JSON.stringify({ v: L.v, ...(L.s ? { s: L.s } : { t: Math.max(1, L.t) }), ...(p ? { p } : {}), ...(P.today ? { d: P.today } : {}) })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '');
      ui.send(tr('Challenge a friend'), text, url, name);
    }
    ui.send = (title, text, url, name) => {
      const copy = async () => { try { await navigator.clipboard.writeText(text + ' ' + url); Apne.toast(tr('Copied. Paste it in any chat.')); } catch { ui.ask(`<h2>${tr('Copy this link')}</h2><input readonly class="copy" aria-label="${tr('Link to share')}">`, [[tr('Close')]]); const i = dlg.querySelector('input'); i.value = url; i.select(); } };
      ui.ask(`<h2>${title}</h2><p class="quote">${Apne.esc(text)}</p>`, [[tr('Send on WhatsApp'), () => open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener')], ...(navigator.share ? [[tr('More apps'), () => navigator.share({ title: name, text, url }).catch(() => {}), 'alt']] : []), [tr('Copy link'), copy, 'alt'], [tr('Close'), null, 'alt']]);
    };
    /* ---------- a picture of the result, drawn here in the browser. It never shows the solved board. ---------- */
    async function picture(title, stats, L) {
      const W = 1080, c = document.createElement('canvas'), x = c.getContext('2d'), name = P.name || document.title, l = L.v === 'daily' ? P.today : label(L.v), head = (px, w = 800) => x.font = `${w} ${px}px "Bricolage Grotesque", sans-serif`; c.width = c.height = W;
      try { await Promise.all([document.fonts.load('800 40px "Bricolage Grotesque"'), document.fonts.load('600 30px Figtree')]); } catch {}
      const g = x.createRadialGradient(W / 2, 260, 80, W / 2, 420, 900); g.addColorStop(0, ui.color[0]); g.addColorStop(1, ui.color[1]); x.fillStyle = g; x.fillRect(0, 0, W, W);
      x.save(); x.translate(W / 2, 270); x.fillStyle = '#ffffff12'; for (let i = 0; i < 18; i++) { x.rotate(Math.PI / 9); x.beginPath(); x.moveTo(0, 0); x.lineTo(-70, -1100); x.lineTo(70, -1100); x.fill(); } x.restore();
      const im = P.thumb && await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = P.thumb; });
      x.fillStyle = '#fff'; x.beginPath(); x.roundRect(W / 2 - 158, 92, 316, 316, 74); x.fill(); if (im) { x.save(); x.beginPath(); x.roundRect(W / 2 - 146, 104, 292, 292, 62); x.clip(); x.drawImage(im, W / 2 - 146, 104, 292, 292); x.restore(); }
      x.textAlign = 'center'; x.fillStyle = '#ffb52e'; head(92); x.fillText(title.replace(/[!.]$/, ''), W / 2, 528, 960); x.fillStyle = '#fff'; head(50, 700); x.fillText(name + (l ? ', ' + l : ''), W / 2, 600, 960);
      if (ui.stars) for (let i = 0; i < 3; i++) { x.save(); x.translate(W / 2 + (i - 1) * 96, 668); x.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 17 : 40; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.lineJoin = 'round'; x.lineWidth = 6; x.strokeStyle = '#ffb52e'; x.stroke(); if (i < ui.stars) { x.fillStyle = '#ffb52e'; x.fill(); } x.restore(); }
      const y = ui.stars ? 736 : 690, w = 300; stats.slice(0, 3).forEach(([v, k], i, all) => { const X = W / 2 + (i - (all.length - 1) / 2) * (w + 20); x.fillStyle = ui.color[1]; x.beginPath(); x.roundRect(X - w / 2, y, w, 160, 34); x.fill(); x.fillStyle = '#fff'; head(62); x.fillText(String(v), X, y + 82, w - 30); x.font = '600 32px Figtree, sans-serif'; x.fillText(k, X, y + 130, w - 30); });
      head(44, 700); x.fillText(tr('Can you beat me?'), W / 2, 972); x.font = '600 32px Figtree, sans-serif'; x.fillText(tr('Free at') + ' ' + location.host + location.pathname, W / 2, 1024, 960);
      const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], `apne-games-${o.id}.png`, { type: 'image/png' }), src = URL.createObjectURL(blob), can = navigator.canShare?.({ files: [file] });
      const save = () => { const a = document.createElement('a'); a.href = src; a.download = file.name; a.click(); };
      ui.ask(`<h2>${tr('Your result picture')}</h2><img class="shot" src="${src}" width="1080" height="1080" alt="Result card: ${Apne.esc(name)}, ${stats.map(s => Apne.esc(s[1] + ' ' + s[0])).join(', ')}"><p>${tr('The solved board is not shown, so your friends can still play.')}</p>`, [...(can ? [[tr('Share picture'), () => navigator.share({ files: [file], text: `${name} on Apne Games` }).catch(() => {})]] : []), [tr('Save picture'), save, can ? 'alt' : ''], [tr('Close'), null, 'alt']]).addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(src), 4e4), { once: true });
    }
    ui.share = share; ui.shot = (title, stats) => ui.last && picture(title, stats, ui.last);
    document.getElementById('dare')?.addEventListener('click', () => { if (ui.clock && !ui.paused && ui.meta.started) o.store(); share(); });
    const sound = () => { const b = $('[data-a="sound"]'); if (!b) return; b.innerHTML = Apne.ico(Apne.sound ? 'on' : 'off'); b.setAttribute('aria-label', tr(Apne.canBuzz ? 'Sound and vibration' : Apne.sound ? 'Turn sound off' : 'Turn sound on')); };
    const mute = () => { Apne.sound = !Apne.sound; sound(); Apne.play('move'); };
    const act = {
      pause: () => ui.pause(),
      sound() { if (Apne.canBuzz) act.look(); else mute(); },
      look() {
        if (o.look) return o.look();
        const rows = [['Sound', () => Apne.sound, () => { Apne.sound = !Apne.sound; sound(); Apne.play('good'); }], ...(Apne.canBuzz ? [['Vibration', () => Apne.buzz, () => { Apne.buzz = !Apne.buzz; Apne.play('good'); }]] : []), ...(o.options || []),
          ['Left-hand buttons', () => !!look.left, () => { look.left = !look.left; put(); }], ...(CB.includes(o.id) ? [['Colour-blind colours', () => !!look.cb, () => { look.cb = Apne.cb = !look.cb; put(); if (o.redye) { o.store(); location.reload(); } }]] : [])];
        const put = () => { Apne.setPref('look', look); dress(); }, d = ui.ask(`<h2>Board settings</h2><div class="opts"></div><h3 id="thh">Board colour</h3><div class="swatches" role="radiogroup" aria-labelledby="thh">${Object.entries(THEMES).map(([k, [n, a, b]]) => `<button type="button" role="radio" data-th="${k}" style="--a:${a || o.color[0]};--b:${b || o.color[1]}"><i></i>${n}</button>`).join('')}</div>`, [['Done']]), box = d.querySelector('.opts');
        for (const [name, get, flip] of rows) { const b = document.createElement('button'), show = () => { b.setAttribute('aria-pressed', get()); b.innerHTML = `${name}<b>${get() ? 'On' : 'Off'}</b>`; }; b.type = 'button'; b.className = 'switch'; b.onclick = () => { flip(); show(); }; show(); box.append(b); }
        for (const [name, fn] of o.more || []) { const b = document.createElement('button'); b.type = 'button'; b.className = 'switch'; b.innerHTML = `${name}${Apne.ico('next')}`; b.onclick = () => { dlg.close(); fn(); }; box.append(b); }
        const sw = [...d.querySelectorAll('[data-th]')], mark = () => sw.forEach(b => { const on = b.dataset.th === (THEMES[look.t] ? look.t : 'classic'); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); mark();
        sw.forEach((b, i) => { b.onclick = () => { look.t = b.dataset.th; put(); mark(); }; b.onkeydown = e => { const m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (m) { e.preventDefault(); const n = sw[(i + m + sw.length) % sw.length]; n.click(); n.focus(); } }; });
      },
      mute: () => mute(),
      full() { if (o.full) return o.full(); if (wide.on) return wide.leave(); if (wide.phone) return wide.show(); const on = root.classList.toggle('full'); document.documentElement.classList.toggle('noscroll', on); if (on) root.requestFullscreen?.()?.catch?.(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); },
      ...Object.fromEntries(tools.map(t => [t.id, t.run]))
    };
    root.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a && act[a] && (!ui.paused || ['pause', 'sound', 'full', 'look'].includes(a))) act[a](); });
    const keys = Object.fromEntries([...tools.filter(t => t.key).map(t => [t.key, t.id]), ['p', 'pause'], ['m', 'mute'], ['f', 'full']]);
    document.addEventListener('keydown', e => {
      if (dlg.open || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase(); if (k === 'escape' && root.classList.contains('full')) return act.full();
      if (!ui.paused && o.onKey?.(e, k)) return e.preventDefault();
      if (keys[k] && (!ui.paused || k === 'p') && !e.repeat) { e.preventDefault(); act[keys[k]](); }
    });
    /* without this the browser reads a quick swipe as a scroll and swallows the next tap */
    board.addEventListener('touchmove', e => { if (e.cancelable && getComputedStyle(board).touchAction === 'none' && !e.target.closest('.log')) e.preventDefault(); }, { passive: false });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !wide?.on) { root.classList.remove('full'); document.documentElement.classList.remove('noscroll'); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ui.clock && !ui.paused && ui.meta.started && !dlg.open) ui.pause(true); else o.store(); } });
    addEventListener('pagehide', () => o.store());
    setInterval(() => { if (ui.clock && !ui.paused && !dlg.open && !document.hidden && ui.meta.started && !wide?.away) { ui.secs++; ui.set('time', clock()); if (ui.secs % 10 === 0) o.store(); o.tick?.(ui.secs); } }, 1000);
    const help = document.getElementById('keys'); if (help) { document.getElementById('keysec').hidden = false; help.innerHTML = [...(o.keys || []), ...tools.filter(t => t.key).map(t => [t.key.toUpperCase(), t.label]), ['P', tr('Pause')], ['M', tr('Sound')], ['F', tr('Full screen')]].map(([k, l]) => `<span><kbd>${k}</kbd>${l}</span>`).join(' '); }
    document.getElementById('look')?.addEventListener('click', () => act.look());
    /* a game with a play screen of its own (o.full) looks after this itself */
    const cross = on => { const b = $('[data-a="full"]'); if (b) { b.innerHTML = Apne.ico(on ? 'cross' : 'full'); b.setAttribute('aria-label', tr(on ? 'Close full screen' : 'Full screen')); } };
    if (!o.full) wide = Apne.wide({ root, going: () => ui.meta.started && !ui.meta.ended, show: () => { cross(true); if (ui.paused) ui.pause(false); if (held) { held = false; dlg.showModal(); } }, hide: () => { cross(false); if (dlg.open) { held = must; dlg.close(); } ui.pause(true); } });
    dress(); sound(); ui.wake(); ui.record(); return ui;
  };

  /* a board made of buttons: tap or click, or walk with the arrow keys */
  Apne.cells = (el, cols, n, pick) => {
    el.innerHTML = ''; el.style.setProperty('--cols', cols); el.style.setProperty('--rows', Math.ceil(n / cols)); let cur = 0;
    const list = Array.from({ length: n }, (_, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.tabIndex = i ? -1 : 0; el.append(b); return b; });
    if (pick) el.onclick = e => { const b = e.target.closest('[data-i]'); if (b && el.contains(b)) { at(+b.dataset.i); pick(+b.dataset.i); } };
    const at = (i, focus) => { list[cur].tabIndex = -1; cur = i; list[i].tabIndex = 0; if (focus) list[i].focus({ preventScroll: true }); };
    return { list, at, get cur() { return cur; }, key(k) { const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (!d) return false; const x = cur % cols + d[0], y = Math.floor(cur / cols) + d[1], i = y * cols + x; if (x >= 0 && x < cols && y >= 0 && i < n) at(i, true); else at(cur, true); return true; } };
  };
  /* keeps a square or oblong board as large as its space allows */
  Apne.fit = (area, el, ratio = 1, max = innerWidth >= 1100 ? 880 : 700, pad = 8) => { const f = () => { const r = typeof ratio === 'function' ? ratio() : ratio, w = Math.min(area.clientWidth - pad, (area.clientHeight - pad) * r, max * Math.max(1, r)); if (w > 40) { el.style.width = Math.floor(w) + 'px'; el.style.height = Math.floor(w / r) + 'px'; el.style.setProperty('--w', Math.floor(w) + 'px'); } }; new ResizeObserver(f).observe(area); f(); return f; };
  /* long computer turns run in a worker, so the page never freezes; without a worker they run here */
  Apne.brain = engine => {
    let w = null, n = 0, open = {}; const url = (window.APNE.files || []).find(f => f.includes('/engine.js'));
    const here = m => new Promise(r => setTimeout(() => r(engine.answer({ ...m, quick: true })), 30));
    const fail = () => { w?.terminate?.(); w = false; const o = open; open = {}; for (const [m, ok] of Object.values(o)) here(m).then(ok); };
    return m => { if (w === null) try { w = new Worker(url); w.onerror = fail; w.onmessage = e => { const o = open[e.data.id]; if (o) { delete open[e.data.id]; clearTimeout(o[2]); o[1](e.data.r); } }; } catch { w = false; } if (!w) return here(m); return new Promise(ok => { const id = ++n; open[id] = [m, ok, setTimeout(() => open[id] && fail(), 12000)]; w.postMessage({ ...m, id }); }); };
  };
  Apne.wait = ms => new Promise(r => setTimeout(r, ms));
  Apne.LEVELS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
  Apne.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
})();
