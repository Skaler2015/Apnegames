/* Solitaire (Klondike) for Apne Games. Card = 0..51, rank = c % 13 (0 = ace), suit = c / 13 | 0 (0 spade, 1 heart, 2 club, 3 diamond). */
(() => {
  'use strict';
  const ID = 'solitaire', RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'], NAMES = ['spades','hearts','clubs','diamonds'];
  const SUIT = [
    'M50 2C60 24 97 42 97 66 97 87 68 91 56 75 58 86 64 93 71 97H29C36 93 42 86 44 75 32 91 3 87 3 66 3 42 40 24 50 2Z',
    'M50 94C-12 52-2 8 24 8 40 8 50 19 50 30 50 19 60 8 76 8 102 8 112 52 50 94Z',
    'M43 70C30 90 2 80 4 58 6 40 24 34 34 42 20 24 30 2 50 2S80 24 66 42C76 34 94 40 96 58 98 80 70 90 57 70 58 84 64 92 71 97H29C36 92 42 84 43 70Z',
    'M50 2C60 22 72 38 87 50 72 62 60 78 50 98 40 78 28 62 13 50 28 38 40 22 50 2Z'];
  const svg = d => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}"/></svg>`;
  const ico = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const I = { undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', hint: 'M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5C14.8 15.2 15 16 15 16H9S9.2 15.2 8.5 14.5Z', auto: 'M13 2 4 14h7l-1 8 9-12h-7l1-8Z', restart: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5', add: 'M12 5v14M5 12h14', pause: 'M9 5v14M15 5v14', play: 'M8 5l11 7-11 7Z', on: 'M4 9v6h4l5 4V5L8 9H4ZM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', off: 'M4 9v6h4l5 4V5L8 9H4ZM17 9.5l5 5M22 9.5l-5 5', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' };
  const rank = c => c % 13, suit = c => c / 13 | 0, red = c => suit(c) % 2 === 1;
  const label = c => ['Ace',...RANKS.slice(1,10),'Jack','Queen','King'][rank(c)] + ' of ' + NAMES[suit(c)];

  /* ---------- rules (no DOM here, so they can be tested alone) ---------- */
  const deal = draw => {
    const d = [...Array(52).keys()];
    for (let i = 51; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return fromDeck(d, draw);
  };
  const fromDeck = (deck, draw) => {
    const d = [...deck], t = [];
    for (let i = 0; i < 7; i++) t.push({ down: d.splice(0, i), up: d.splice(0, 1) });
    return { deck: [...deck], draw, stock: d, waste: [], f: [0, 0, 0, 0], t, score: 0, moves: 0, secs: 0 };
  };
  const last = a => a[a.length - 1];
  const fitsF = (s, c) => s.f[suit(c)] === rank(c);
  const fitsT = (s, c, i) => { const top = last(s.t[i].up); return top === undefined ? rank(c) === 12 : red(top) !== red(c) && rank(top) === rank(c) + 1; };
  const find = (s, c) => {
    if (last(s.waste) === c) return { from: 'w', cards: [c] };
    if (s.f[suit(c)] === rank(c) + 1) return { from: 'f', cards: [c] };
    for (let i = 0; i < 7; i++) { const k = s.t[i].up.indexOf(c); if (k >= 0) return { from: i, cards: s.t[i].up.slice(k) }; }
    return null;
  };
  /* to: 'f' or tableau index. Returns true when the move is legal and done. */
  const move = (s, c, to) => {
    const p = find(s, c);
    if (!p || p.from === to || (to === 'f' ? p.cards.length > 1 || p.from === 'f' || !fitsF(s, c) : !fitsT(s, c, to))) return false;
    if (p.from === 'w') s.waste.pop(); else if (p.from === 'f') s.f[suit(c)]--;
    else {
      const col = s.t[p.from]; col.up.length -= p.cards.length;
      if (!col.up.length && col.down.length) { col.up.push(col.down.pop()); s.score += 5; }
    }
    if (to === 'f') { s.f[suit(c)]++; s.score += 10; } else { s.t[to].up.push(...p.cards); s.score += p.from === 'w' ? 5 : p.from === 'f' ? -15 : 0; }
    s.score = Math.max(0, s.score); s.moves++;
    return true;
  };
  const drawCards = s => {
    if (s.stock.length) s.waste.push(...s.stock.splice(-s.draw).reverse());
    else if (s.waste.length) { s.stock = s.waste.reverse(); s.waste = []; s.score = Math.max(0, s.score - (s.draw === 1 ? 50 : 15)); }
    else return false;
    s.moves++; return true;
  };
  const won = s => s.f.every(n => n === 13);
  const canFinish = s => !won(s) && s.t.every(c => !c.down.length) && (s.draw === 1 || !s.stock.length && s.waste.length < 2);
  const hint = s => {
    const w = last(s.waste);
    for (let i = 0; i < 7; i++) { const c = last(s.t[i].up); if (c !== undefined && fitsF(s, c)) return { c, to: 'f' }; }
    if (w !== undefined && fitsF(s, w)) return { c: w, to: 'f' };
    for (let i = 0; i < 7; i++) {
      const c = s.t[i].up[0]; if (c === undefined || (rank(c) === 12 && !s.t[i].down.length)) continue;
      for (let j = 0; j < 7; j++) if (i !== j && fitsT(s, c, j)) return { c, to: j };
    }
    if (w !== undefined) for (let j = 0; j < 7; j++) if (fitsT(s, w, j)) return { c: w, to: j };
    /* part of a run, only when that frees a card for the foundation */
    for (let i = 0; i < 7; i++) for (let k = 1; k < s.t[i].up.length; k++) {
      if (!fitsF(s, s.t[i].up[k - 1])) continue;
      for (let j = 0; j < 7; j++) if (i !== j && fitsT(s, s.t[i].up[k], j)) return { c: s.t[i].up[k], to: j };
    }
    return s.stock.length || s.waste.length ? { c: null } : null;
  };
  const best = (s, c) => { /* where a tapped card should go */
    const p = find(s, c); if (!p) return null;
    if (p.from !== 'f' && p.cards.length === 1 && fitsF(s, c)) return 'f';
    const opts = [0,1,2,3,4,5,6].filter(i => i !== p.from && fitsT(s, c, i));
    return opts.find(i => s.t[i].up.length) ?? opts[0] ?? null;
  };
  window.ApneSolitaireRules = { deal, fromDeck, move, drawCards, won, canFinish, hint, best, find };

  /* ---------- screen ---------- */
  let s, past = [], el = {}, cards = [], pos = [], W = 0, H = 0, X = [], timer, paused = false, running = false, auto = false;

  function mount(root) {
    root.innerHTML = `<div class="bar"><button data-a="pause" aria-label="Pause">${ico(I.pause)}</button><div><b data-t="time">0:00</b>Time</div><div><b data-t="score">0</b>Score</div><div><b data-t="moves">0</b>Moves</div><button data-a="sound" aria-label="Sound"></button><button data-a="full" aria-label="Full screen">${ico(I.full)}</button></div>
      <div class="felt"></div>
      <div class="tools"><button data-a="undo">${ico(I.undo)}Undo</button><button data-a="hint">${ico(I.hint)}Hint</button><button data-a="auto">${ico(I.auto)}Auto</button><button data-a="restart">${ico(I.restart)}Restart</button><button data-a="new">${ico(I.add)}New</button></div>
      <div class="cover" hidden><h2>Game paused</h2><button class="btn" data-a="pause">Resume</button></div>`;
    el = { root, felt: root.querySelector('.felt'), cover: root.querySelector('.cover'), dlg: document.getElementById('dlg') };
    for (const k of ['time', 'score', 'moves']) el[k] = root.querySelector(`[data-t=${k}]`);
    for (const k of ['undo', 'auto', 'sound']) el[k] = root.querySelector(`[data-a=${k}]`);
    const slot = (i, name, inner) => { const b = document.createElement('button'); b.className = 'slot'; b.dataset.slot = i; b.setAttribute('aria-label', name); b.innerHTML = inner; el.felt.append(b); return b; };
    el.slots = [0,1,2,3].map(i => slot('f' + i, 'Foundation, ' + NAMES[i], svg(SUIT[i])));
    el.stock = slot('stock', 'Stock pile', ico(I.restart));
    el.cols = [0,1,2,3,4,5,6].map(i => slot('t' + i, 'Empty column ' + (i + 1), ''));
    cards = [...Array(52).keys()].map(c => {
      const b = document.createElement('button'); b.dataset.c = c; b.className = 'pc' + (red(c) ? ' red' : '');
      b.innerHTML = `<span class="r">${RANKS[rank(c)]}</span><span class="s">${svg(SUIT[suit(c)])}</span><span class="m">${svg(SUIT[suit(c)])}</span>`;
      el.felt.append(b); return b;
    });
    root.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) act[a](); });
    pointer();
    document.addEventListener('keydown', keys);
    document.addEventListener('visibilitychange', () => { if (document.hidden && running && !paused && s.moves) act.pause(); });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) el.root.classList.remove('full'); });
    new ResizeObserver(() => running && layout()).observe(el.felt);
    soundIcon();
    timer = setInterval(() => { if (running && !paused && !won(s) && s.moves && !el.dlg.open) { s.secs++; el.time.textContent = Apne.time(s.secs); if (s.secs % 5 === 0) store(); } }, 1000);
  }

  const store = () => Apne.save(ID, won(s) ? null : { ...s, past: past.slice(-60) });
  function begin(state, isNew = true) {
    s = state; past = state.past || []; delete s.past; auto = false; paused = false; el.cover.hidden = true;
    if (isNew) Apne.started(ID);
    store(); layout();
  }
  const snap = () => { past.push(JSON.stringify(s)); if (past.length > 400) past.shift(); };

  function layout() {
    const w = el.felt.clientWidth, h = el.felt.clientHeight; if (!w || !h) return;
    const gap = Math.max(3, w * .012), pad = Math.max(5, w * .012);
    W = Math.min((w - pad * 2 - gap * 6) / 7, h * .17); H = Math.round(W * 1.42); W = Math.floor(W);
    const left = (w - W * 7 - gap * 6) / 2; X = [0,1,2,3,4,5,6].map(i => Math.round(left + i * (W + gap)));
    el.felt.style.setProperty('--w', W + 'px'); el.felt.style.setProperty('--h', H + 'px');
    const top = 10, t2 = top + H + Math.max(12, H * .16), put = (n, x, y, z) => { n.style.transform = `translate(${x}px,${y}px)`; n.style.zIndex = z; };
    el.slots.forEach((n, i) => put(n, X[i], top, 0)); put(el.stock, X[6], top, 0); el.cols.forEach((n, i) => put(n, X[i], t2, 0));
    const set = (c, x, y, z, up, on) => { const n = cards[c]; pos[c] = { x, y, z }; put(n, x, y, z); n.classList.toggle('down', !up); n.tabIndex = on ? 0 : -1; n.setAttribute('aria-label', up ? label(c) : 'Face-down card'); n.style.visibility = 'visible'; };
    s.stock.forEach((c, i) => set(c, X[6], top, i + 1, false, false));
    s.waste.forEach((c, i) => { const k = Math.min(2, s.waste.length - 1 - i); set(c, Math.round(X[5] - k * W * .5), top, i + 1, true, i === s.waste.length - 1); });
    for (let u = 0; u < 4; u++) for (let r = 0; r < s.f[u]; r++) set(u * 13 + r, X[u], top, r + 1, true, r === s.f[u] - 1);
    s.t.forEach((col, i) => {
      let dn = H * .15, up = H * .37; const room = h - t2 - H - 8, need = col.down.length * dn + (col.up.length - 1) * up;
      if (need > room) { dn = Math.min(dn, H * .1); up = Math.max(H * .16, (room - col.down.length * dn) / Math.max(1, col.up.length - 1)); }
      let y = t2, z = 1;
      col.down.forEach(c => { set(c, X[i], Math.round(y), z++, false, false); y += dn; });
      col.up.forEach(c => { set(c, X[i], Math.round(y), z++, true, true); y += up; });
    });
    el.stock.setAttribute('aria-label', s.stock.length ? `Draw from stock, ${s.stock.length} left` : 'Turn the waste pile over');
    el.time.textContent = Apne.time(s.secs); el.score.textContent = s.score; el.moves.textContent = s.moves;
    el.undo.disabled = !past.length; el.auto.classList.toggle('ready', canFinish(s));
  }

  function after(sfx) { Apne.play(sfx); store(); layout(); if (won(s)) finish(); }
  function tryMove(c, to) {
    const before = JSON.stringify(s); if (!move(s, c, to)) return false;
    past.push(before); clearHint(); after(to === 'f' ? 'good' : 'move'); return true;
  }
  function drawOne() { const before = JSON.stringify(s); if (drawCards(s)) { past.push(before); clearHint(); after('draw'); } }
  function tap(c) { const to = best(s, c); if (to === null || !tryMove(c, to)) { Apne.play('bad'); cards[c].animate([{ translate: '0' }, { translate: '-5px' }, { translate: '5px' }, { translate: '0' }], 180); } }
  const clearHint = () => el.root.querySelectorAll('.hint').forEach(n => n.classList.remove('hint'));

  function finish() {
    auto = false; const bonus = Math.max(0, 600 - s.secs); s.score += bonus; layout();
    const r = Apne.finished(ID, { won: true, score: s.score, seconds: s.secs }); Apne.save(ID, null); Apne.play('win');
    past = []; el.undo.disabled = true;
    cards.forEach((n, i) => n.animate([{ translate: '0 0' }, { translate: `0 ${-20 - (i % 13) * 3}px` }, { translate: '0 0' }], { duration: 500, delay: (i % 13) * 45 }));
    setTimeout(() => ask(`<h2>You won!</h2><p>${r.record ? 'A new personal best.' : 'All four suits are home.'} Time bonus: ${bonus}</p><div class="stats"><div><b>${s.score}</b>Score</div><div><b>${Apne.time(s.secs)}</b>Time</div><div><b>${s.moves}</b>Moves</div></div>`, [['Play again', () => begin(deal(s.draw))], ['Close', null]]), 900);
  }

  function ask(html, buttons) {
    el.dlg.innerHTML = html; if (el.dlg.open) el.dlg.close();
    buttons.forEach(([t, fn], i) => { const b = document.createElement('button'); b.className = 'btn' + (i === buttons.length - 1 ? ' alt' : ''); b.textContent = t; b.onclick = () => { el.dlg.close(); fn?.(); }; el.dlg.append(b); });
    (el.root.classList.contains('full') ? el.root : document.body).append(el.dlg); el.dlg.showModal();
  }
  const soundIcon = () => { el.sound.innerHTML = ico(Apne.sound ? I.on : I.off); el.sound.setAttribute('aria-label', Apne.sound ? 'Turn sound off' : 'Turn sound on'); };

  const act = {
    undo() { if (auto || !past.length || won(s)) return; const secs = s.secs, moves = s.moves + 1; s = { ...JSON.parse(past.pop()), secs, moves }; clearHint(); after('move'); },
    hint() {
      if (auto || won(s)) return; clearHint(); const h = hint(s);
      if (!h) return Apne.toast('No moves left. Try Undo, or start a new game.');
      if (h.c === null) { (s.stock.length ? cards[last(s.stock)] : el.stock).classList.add('hint'); return Apne.toast(s.stock.length ? 'Draw from the stock.' : 'Turn the waste pile over.'); }
      find(s, h.c).cards.forEach(c => cards[c].classList.add('hint'));
      const t = h.to === 'f' ? null : last(s.t[h.to].up);
      (h.to === 'f' ? (s.f[suit(h.c)] ? cards[suit(h.c) * 13 + s.f[suit(h.c)] - 1] : el.slots[suit(h.c)]) : t === undefined ? el.cols[h.to] : cards[t]).classList.add('hint');
    },
    auto() {
      if (auto || won(s)) return; const finishing = canFinish(s); let n = 0, guard = 0; auto = true;
      const step = () => {
        if (!auto || paused || !running) { auto = false; return; }
        const c = [last(s.waste), ...s.t.map(x => last(x.up))].filter(x => x !== undefined && fitsF(s, x)).sort((a, b) => rank(a) - rank(b))[0];
        if (c !== undefined) { n++; tryMove(c, 'f'); if (!won(s)) setTimeout(step, 110); }
        else if (finishing && guard++ < 200) { drawOne(); setTimeout(step, 70); }
        else { auto = false; if (!n) Apne.toast('Auto finishes the game once every card is face up.'); }
      };
      step();
    },
    restart() { ask('<h2>Restart this deal?</h2><p>The same cards are dealt again from the beginning.</p>', [['Restart', () => begin(fromDeck(s.deck, s.draw))], ['Keep playing', null]]); },
    new() { ask('<h2>New game</h2><p>Draw 1 is relaxed. Draw 3 is the classic challenge.</p>', [['Draw 1', () => begin(deal(1))], ['Draw 3', () => begin(deal(3))], ['Keep playing', null]]); },
    pause() { paused = !paused; el.cover.hidden = !paused; if (paused) { auto = false; store(); el.cover.querySelector('button').focus(); } },
    sound() { Apne.sound = !Apne.sound; soundIcon(); Apne.play('move'); },
    full() {
      const on = el.root.classList.toggle('full');
      if (on) el.root.requestFullscreen?.()?.catch?.(() => {}); else if (document.fullscreenElement) document.exitFullscreen();
    }
  };

  function pointer() {
    let d = null;
    const usable = () => !paused && !auto && !won(s);
    el.felt.addEventListener('pointerdown', e => {
      if (!usable() || e.button || d) return; const n = e.target.closest('.pc'); if (!n) return;
      const c = +n.dataset.c, p = n.classList.contains('down') ? null : find(s, c);
      if (!p) return;
      d = { c, cards: p.cards, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    });
    window.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 7) return;
      if (!d.moved) { d.moved = true; clearHint(); }
      d.cards.forEach((c, i) => { const q = pos[c]; cards[c].classList.add('drag'); cards[c].style.zIndex = 1000 + i; cards[c].style.transform = `translate(${q.x + dx}px,${q.y + dy}px)`; });
      d.dx = dx; d.dy = dy;
    });
    const end = e => {
      if (!d || e.pointerId !== d.id) return; const q = d; d = null; if (!q.moved) return;
      swallow = true; setTimeout(() => swallow = false, 0);
      q.cards.forEach(c => cards[c].classList.remove('drag'));
      if (e.type === 'pointercancel') return layout();
      const cx = pos[q.c].x + q.dx + W / 2, y = pos[q.c].y + q.dy;
      const near = [0,1,2,3,4,5,6].sort((a, b) => Math.abs(X[a] + W / 2 - cx) - Math.abs(X[b] + W / 2 - cx));
      if (y < 10 + H * .7 && cx < X[4] && tryMove(q.c, 'f')) return;
      for (const i of near.slice(0, 2)) if (Math.abs(X[i] + W / 2 - cx) < W && tryMove(q.c, i)) return;
      layout();
    };
    let swallow = false;
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    /* click covers tap, mouse and Enter/Space on a focused card */
    el.felt.addEventListener('click', e => {
      if (swallow || !usable()) return; const n = e.target.closest('.pc,.slot'); if (!n) return;
      if (n.dataset.slot) { if (n.dataset.slot === 'stock') drawOne(); return; }
      const c = +n.dataset.c; if (s.stock.includes(c)) return drawOne(); if (!n.classList.contains('down') && find(s, c)) tap(c);
    });
  }
  function keys(e) {
    if (!running || el.dlg.open || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase(), a = { u: 'undo', h: 'hint', a: 'auto', n: 'new', r: 'restart', p: 'pause', m: 'sound', f: 'full' }[k];
    if (a) { if (!paused || a === 'pause') act[a](); } else if (k === 'd' && !paused && !auto && !won(s)) drawOne();
    else if (k === 'escape' && el.root.classList.contains('full')) act.full();
  }

  window.ApneSolitaire = {
    open(root) {
      if (!el.root) mount(root); running = true;
      if (!s) { const saved = Apne.load(ID); saved ? begin(saved, false) : begin(deal(1)); } else layout();
    },
    leave() { if (running) { running = false; auto = false; store(); el.root.classList.remove('full'); } }
  };
})();
