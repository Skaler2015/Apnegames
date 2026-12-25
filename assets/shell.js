/* The frame around every built-in game: clock, score line, tool buttons, pause, sound, full screen, dialogs. */
(() => {
  'use strict';
  const I = { restart: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5', undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', hint: 'M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5C14.8 15.2 15 16 15 16H9S9.2 15.2 8.5 14.5Z', auto: 'M13 2 4 14h7l-1 8 9-12h-7l1-8Z', add: 'M12 5v14M5 12h14', pause: 'M9 5v14M15 5v14', on: 'M4 9v6h4l5 4V5L8 9H4ZM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', off: 'M4 9v6h4l5 4V5L8 9H4ZM17 9.5l5 5M22 9.5l-5 5', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', notes: 'M4 20l1-5L16 4l4 4L9 19l-5 1ZM14 6l4 4', erase: 'M8 20H20M5 15l9-10 6 5-8 10H8l-3-5ZM9 10l6 6', check: 'M4 12l5 5L20 6', cross: 'M6 6l12 12M18 6 6 18', flag: 'M6 21V4l12 4.5L6 13', next: 'M5 12h14M13 6l6 6-6 6', sort: 'M4 6h16M4 12h11M4 18h6', fill: 'M5 5h14v14H5Z' };

  Apne.ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
  Apne.shell = o => {
    const root = document.getElementById('stage'); root.className = 'shell ' + o.cls; root.style.setProperty('--felt', o.color[0]); root.style.setProperty('--bar', o.color[1]);
    const tools = [...o.tools, { id: 'restart', icon: 'restart', label: 'Restart', key: 'r', run: () => o.restart() }, ...(o.create ? [{ id: 'new', icon: 'add', label: 'New', key: 'n', run: () => o.create() }] : [])];
    root.innerHTML = `<div class="bar"><button data-a="pause" aria-label="Pause">${Apne.ico('pause')}</button>${o.info.map(([k, l]) => `<div><b data-t="${k}"></b><span>${l}</span></div>`).join('')}<button data-a="sound"></button><button data-a="full" aria-label="Full screen">${Apne.ico('full')}</button></div><div class="board"></div><div class="tools" style="grid-template-columns:repeat(${tools.length},minmax(0,1fr))">${tools.map(t => `<button data-a="${t.id}">${Apne.ico(t.icon)}<span>${t.label}</span></button>`).join('')}</div><div class="cover" hidden><h2>Game paused</h2><button class="btn" data-a="pause">Resume</button></div><dialog></dialog>`;
    const $ = s => root.querySelector(s), dlg = $('dialog'), cover = $('.cover'), board = $('.board');
    const ui = {
      root, board, secs: 0, clock: false, paused: false, meta: { variant: '', started: false, ended: false },
      set(k, v) { const n = $(`[data-t="${k}"]`); if (n && n.textContent !== String(v)) { n.textContent = v; n.classList.toggle('long', String(v).length > 6); } },
      tool: id => $(`.tools [data-a="${id}"]`),
      get busy() { return ui.paused || dlg.open; },
      /* one round of play */
      fresh(variant) { const m = ui.meta; if (m.started && !m.ended) { m.ended = true; Apne.finished(o.id, m.variant, { won: false, seconds: ui.secs, ...(o.partial?.() || {}) }); } ui.secs = 0; ui.meta = { variant, started: false, ended: false }; ui.wake(); },
      touch() { if (!ui.meta.started) { ui.meta.started = true; Apne.started(o.id, ui.meta.variant); } },
      end(r) { if (ui.meta.ended) return { record: false }; ui.touch(); ui.meta.ended = true; ui.clock = false; const x = Apne.finished(o.id, ui.meta.variant, { seconds: ui.secs, ...r }); ui.record(); if (r.won) ui.cheer(); return x; },
      /* winning: bright game pieces fly out from the middle of the board */
      cheer() {
        if (Apne.still()) return; const n = document.createElement('div'); n.className = 'win'; n.setAttribute('aria-hidden', 'true'); const K = ['#ffb52e', '#e5484d', '#1fa79a', '#fff', '#5b8cff'], R = Math.min(root.clientWidth, 700);
        n.innerHTML = Array.from({ length: 34 }, (_, i) => { const a = i / 34 * 6.283 + Math.random() * .3, d = R * (.28 + Math.random() * .42); return `<i style="--w:${10 + i % 4 * 5}px;--r:${i % 3 ? '26%' : '50%'};--k:${K[i % 5]};--x:${Math.cos(a) * d | 0}px;--y:${Math.sin(a) * d + 60 | 0}px;--a:${200 + Math.random() * 500 | 0}deg;--t:${900 + Math.random() * 600 | 0}ms"></i>`; }).join('');
        root.append(n); try { n.popover = 'manual'; n.showPopover(); } catch {} setTimeout(() => n.remove(), 1600);
      },
      pack: () => ({ secs: ui.secs, ...ui.meta }),
      unpack(m) { ui.secs = m.secs || 0; ui.meta = { variant: m.variant || '', started: !!m.started, ended: !!m.ended }; ui.wake(); },
      wake() { ui.paused = false; cover.hidden = true; ui.set('time', Apne.time(ui.secs)); },
      pause(on = !ui.paused) { if (on && !ui.clock) return; ui.paused = on; cover.hidden = !on; o.onPause?.(on); if (on) { o.store(); cover.querySelector('button').focus({ preventScroll: true }); } },
      ask(html, buttons, esc = true) {
        if (dlg.open) dlg.close(); dlg.innerHTML = html;
        buttons.forEach(([t, fn, cls], i) => { const b = document.createElement('button'); b.className = 'btn ' + (cls ?? (i ? 'alt' : '')); b.innerHTML = t; b.onclick = () => { dlg.close(); fn?.(); }; dlg.append(b); });
        dlg.oncancel = e => { if (!esc) e.preventDefault(); }; dlg.showModal(); return dlg;
      },
      /* new-game window: groups of choices [key, heading, [[value, label], ...], chosen] */
      setup(title, groups, start, note = '') {
        const v = Object.fromEntries(groups.map(g => [g[0], g[3]]));
        const d = ui.ask(`<h2>${title}</h2>${note ? `<p>${note}</p>` : ''}${groups.map(([k, h, opts]) => `<div data-g="${k}" role="group" aria-label="${h}"><h3>${h}</h3><div class="pick${opts.length % 3 ? ' two' : ''}">${opts.map(([x, l]) => `<button type="button" data-v="${x}">${l}</button>`).join('')}</div></div>`).join('')}`, [['Start', () => start(v)], ['Close', null, 'alt']]);
        const paint = () => { d.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(v[b.closest('[data-g]').dataset.g]) === b.dataset.v)); for (const g of groups) if (g[4]) d.querySelector(`[data-g="${g[0]}"]`).hidden = !g[4](v); };
        d.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { v[b.closest('[data-g]').dataset.g] = b.dataset.v; paint(); }); paint(); return d;
      },
      close() { if (dlg.open) dlg.close(); },
      result(title, text, stats, again) { setTimeout(() => ui.ask(`<h2>${title}</h2><p>${text}</p><div class="stats">${stats.map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join('')}</div>`, [...again, ['Close', null, 'alt']]), o.resultDelay ?? 700); },
      record: () => Apne.record(document.getElementById('rec'), o.id, o.only)
    };
    const sound = () => { const b = $('[data-a="sound"]'); b.innerHTML = Apne.ico(Apne.sound ? 'on' : 'off'); b.setAttribute('aria-label', Apne.canBuzz ? 'Sound and vibration' : Apne.sound ? 'Turn sound off' : 'Turn sound on'); };
    const mute = () => { Apne.sound = !Apne.sound; sound(); Apne.play('move'); };
    const act = {
      pause: () => ui.pause(),
      sound() {
        if (!Apne.canBuzz) { mute(); return; }
        const d = ui.ask('<h2>Sound and vibration</h2><p></p>', [['Done']]), p = d.querySelector('p'); p.style.margin = '12px 0 4px';
        for (const [k, label] of [['sound', 'Sound'], ['buzz', 'Vibration']]) { const b = document.createElement('button'), show = () => { b.setAttribute('aria-pressed', Apne[k]); b.innerHTML = `${label}<b>${Apne[k] ? 'On' : 'Off'}</b>`; }; b.className = 'switch'; b.onclick = () => { Apne[k] = !Apne[k]; show(); sound(); Apne.play('good'); }; show(); p.append(b); }
      },
      mute: () => mute(),
      full() { const on = root.classList.toggle('full'); document.documentElement.classList.toggle('noscroll', on); if (on) root.requestFullscreen?.()?.catch?.(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); },
      ...Object.fromEntries(tools.map(t => [t.id, t.run]))
    };
    root.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a && act[a] && (!ui.paused || ['pause', 'sound', 'full'].includes(a))) act[a](); });
    const keys = Object.fromEntries([...tools.filter(t => t.key).map(t => [t.key, t.id]), ['p', 'pause'], ['m', 'mute'], ['f', 'full']]);
    document.addEventListener('keydown', e => {
      if (dlg.open || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase(); if (k === 'escape' && root.classList.contains('full')) return act.full();
      if (!ui.paused && o.onKey?.(e, k)) return e.preventDefault();
      if (keys[k] && (!ui.paused || k === 'p') && !e.repeat) { e.preventDefault(); act[keys[k]](); }
    });
    /* without this the browser reads a quick swipe as a scroll and swallows the next tap */
    board.addEventListener('touchmove', e => { if (e.cancelable && getComputedStyle(board).touchAction === 'none' && !e.target.closest('.log')) e.preventDefault(); }, { passive: false });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { root.classList.remove('full'); document.documentElement.classList.remove('noscroll'); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ui.clock && !ui.paused && ui.meta.started && !dlg.open) ui.pause(true); else o.store(); } });
    addEventListener('pagehide', () => o.store());
    setInterval(() => { if (ui.clock && !ui.paused && !dlg.open && !document.hidden && ui.meta.started) { ui.secs++; ui.set('time', Apne.time(ui.secs)); if (ui.secs % 10 === 0) o.store(); } }, 1000);
    const help = document.getElementById('keys'); if (help) { document.getElementById('keysec').hidden = false; help.innerHTML = [...(o.keys || []), ...tools.filter(t => t.key).map(t => [t.key.toUpperCase(), t.label]), ['P', 'Pause'], ['M', 'Sound'], ['F', 'Full screen']].map(([k, l]) => `<span><kbd>${k}</kbd>${l}</span>`).join(' '); }
    sound(); ui.wake(); ui.record(); return ui;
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
  Apne.fit = (area, el, ratio = 1, max = 700, pad = 8) => { const f = () => { const r = typeof ratio === 'function' ? ratio() : ratio, w = Math.min(area.clientWidth - pad, (area.clientHeight - pad) * r, max * Math.max(1, r)); if (w > 40) { el.style.width = Math.floor(w) + 'px'; el.style.height = Math.floor(w / r) + 'px'; el.style.setProperty('--w', Math.floor(w) + 'px'); } }; new ResizeObserver(f).observe(area); f(); return f; };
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
