/* Solitaire (Klondike) for Apne Games. Card = 0..51, rank = c % 13 (0 = ace), suit = c / 13 | 0 (0 spade, 1 heart, 2 club, 3 diamond). */
(() => {
  'use strict';
  const P = window.APNE, DAILY = P.game === 'daily-solitaire', ID = DAILY ? P.game : 'solitaire', CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'], NAMES = ['spades','hearts','clubs','diamonds'];
  const SUIT = [
    'M50 2C60 24 97 42 97 66 97 87 68 91 56 75 58 86 64 93 71 97H29C36 93 42 86 44 75 32 91 3 87 3 66 3 42 40 24 50 2Z',
    'M50 94C-12 52-2 8 24 8 40 8 50 19 50 30 50 19 60 8 76 8 102 8 112 52 50 94Z',
    'M43 70C30 90 2 80 4 58 6 40 24 34 34 42 20 24 30 2 50 2S80 24 66 42C76 34 94 40 96 58 98 80 70 90 57 70 58 84 64 92 71 97H29C36 92 42 84 43 70Z',
    'M50 2C60 22 72 38 87 50 72 62 60 78 50 98 40 78 28 62 13 50 28 38 40 22 50 2Z'];
  const svg = d => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}"/></svg>`;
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
    return { deck: [...deck], draw, stock: d, waste: [], f: [0, 0, 0, 0], t, score: 0, moves: 0, hints: 0, log: '' };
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
  let s, past = [], cards = [], pos = [], W = 0, H = 0, X = [], auto = false, ui, slots, stock, cols;
  const variant = () => DAILY ? 'daily' : 'draw' + s.draw, done = () => s.f.reduce((a, b) => a + b, 0);
  const store = () => s && Apne.save(ID, won(s) ? null : { ...s, past: past.slice(-40), m: ui.pack() }, { ...(DAILY ? { day: P.today } : {}), label: `${DAILY ? "Today's deal" : 'Draw ' + s.draw}, ${s.moves} moves, ${Apne.time(ui.secs)}`, pct: done() / 52 * 100 });
  const begin = state => { s = state; past = []; auto = false; ui.fresh(variant()); ui.clock = true; store(); layout(); };

  function build() {
    const slot = (i, name, inner) => { const b = document.createElement('button'); b.className = 'slot'; b.dataset.slot = i; b.setAttribute('aria-label', name); b.innerHTML = inner; ui.board.append(b); return b; };
    slots = [0,1,2,3].map(i => slot('f' + i, 'Foundation, ' + NAMES[i], svg(SUIT[i])));
    stock = slot('stock', 'Stock pile', Apne.ico('restart'));
    cols = [0,1,2,3,4,5,6].map(i => slot('t' + i, 'Empty column ' + (i + 1), ''));
    for (const n of [...slots, ...cols]) n.tabIndex = -1;
    cards = [...Array(52).keys()].map(c => {
      const b = document.createElement('button'); b.dataset.c = c; b.className = 'pc' + (red(c) ? ' red' : '');
      b.innerHTML = `<span class="r">${RANKS[rank(c)]}</span><span class="s">${svg(SUIT[suit(c)])}</span><span class="m">${svg(SUIT[suit(c)])}</span>`;
      ui.board.append(b); return b;
    });
    pointer(); new ResizeObserver(() => s && layout()).observe(ui.board);
  }
  function layout() {
    const bw = ui.board.clientWidth, w = Math.min(860, bw), h = ui.board.clientHeight; if (!w || !h) return;
    const gap = Math.max(3, w * .012), pad = Math.max(5, w * .012);
    W = Math.min((w - pad * 2 - gap * 6) / 7, h * .17); H = Math.round(W * 1.42); W = Math.floor(W);
    const left = (bw - W * 7 - gap * 6) / 2; X = [0,1,2,3,4,5,6].map(i => Math.round(left + i * (W + gap)));
    ui.board.style.setProperty('--w', W + 'px'); ui.board.style.setProperty('--h', H + 'px');
    const top = 10, t2 = top + H + Math.max(12, H * .16), put = (n, x, y, z) => { n.style.transform = `translate(${x}px,${y}px)`; n.style.zIndex = z; };
    slots.forEach((n, i) => put(n, X[i], top, 0)); put(stock, X[6], top, 0); cols.forEach((n, i) => put(n, X[i], t2, 0));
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
    stock.setAttribute('aria-label', s.stock.length ? `Draw from stock, ${s.stock.length} left` : 'Turn the waste pile over');
    ui.set('score', s.score); ui.set('moves', s.moves); ui.tool('undo').disabled = !past.length || won(s); ui.tool('auto').classList.toggle('ready', canFinish(s));
  }

  function after(sfx) { ui.touch(); Apne.play(sfx); store(); layout(); if (won(s)) finish(); }
  function tryMove(c, to) {
    const before = JSON.stringify(s); if (!move(s, c, to)) return false; if (DAILY) s.log += CODE[c] + to;
    keep(before); clearHint(); after(to === 'f' ? 'good' : 'move'); return true;
  }
  function drawOne() { const before = JSON.stringify(s); if (drawCards(s)) { if (DAILY) s.log += '.'; keep(before); clearHint(); after('draw'); } }
  function tap(c) { const to = best(s, c); if (to === null || !tryMove(c, to)) { Apne.play('bad'); cards[c].animate([{ translate: '0' }, { translate: '-5px' }, { translate: '5px' }, { translate: '0' }], 180); } }
  const keep = b => { past.push(b); if (past.length > 300) past.shift(); };
  const clearHint = () => ui.root.querySelectorAll('.hint').forEach(n => n.classList.remove('hint'));

  function finish() {
    auto = false; const bonus = Math.max(0, 600 - ui.secs); s.score += bonus; past = []; layout();
    const r = ui.end({ won: true, score: s.score, hints: s.hints || 0 }), d = DAILY && Apne.dailyDone(P.today, ui.secs, s.log, 'solitaire', s.hints); Apne.save(ID, null); Apne.play('win');
    cards.forEach((n, i) => n.animate([{ translate: '0 0' }, { translate: `0 ${-20 - (i % 13) * 3}px` }, { translate: '0 0' }], { duration: 500, delay: (i % 13) * 45 }));
    ui.result('You won!', DAILY ? d.text : `${r.record ? 'A new personal best.' : 'All four suits are home.'} Time bonus: ${bonus}`, [[s.score, 'Score'], [Apne.time(ui.secs), 'Time'], [s.moves, 'Moves']], DAILY ? d.next : [['Play again', () => begin(deal(s.draw))]]);
  }
  const act = {
    undo() { if (auto || !past.length || won(s)) return; const moves = s.moves + 1, hints = s.hints; s = { ...JSON.parse(past.pop()), moves, hints }; clearHint(); after('move'); },
    hint() {
      if (auto || won(s)) return; clearHint(); const h = hint(s);
      if (!h) return Apne.toast('No moves left. Try Undo, or start a new game.');
      s.hints = (s.hints || 0) + 1; if (h.c === null) { (s.stock.length ? cards[last(s.stock)] : stock).classList.add('hint'); return Apne.toast(s.stock.length ? 'Draw from the stock.' : 'Turn the waste pile over.'); }
      find(s, h.c).cards.forEach(c => cards[c].classList.add('hint'));
      const t = h.to === 'f' ? null : last(s.t[h.to].up);
      (h.to === 'f' ? (s.f[suit(h.c)] ? cards[suit(h.c) * 13 + s.f[suit(h.c)] - 1] : slots[suit(h.c)]) : t === undefined ? cols[h.to] : cards[t]).classList.add('hint');
    },
    auto() {
      if (auto || won(s)) return; const finishing = canFinish(s), game = s.deck; let n = 0, guard = 0; auto = true;
      const step = () => {
        if (!auto || ui.busy || s.deck !== game) { auto = false; return; }
        const c = [last(s.waste), ...s.t.map(x => last(x.up))].filter(x => x !== undefined && fitsF(s, x)).sort((a, b) => rank(a) - rank(b))[0];
        if (c !== undefined) { n++; tryMove(c, 'f'); if (!won(s)) setTimeout(step, 110); }
        else if (finishing && guard++ < 200) { drawOne(); setTimeout(step, 70); }
        else { auto = false; if (!n) Apne.toast('Auto finishes the game once every card is face up.'); }
      };
      step();
    }
  };

  function pointer() {
    let d = null;
    const usable = () => !ui.busy && !auto && !won(s);
    ui.board.addEventListener('pointerdown', e => {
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
    ui.board.addEventListener('click', e => {
      if (swallow || !usable()) return; const n = e.target.closest('.pc,.slot'); if (!n) return;
      if (n.dataset.slot) { if (n.dataset.slot === 'stock') drawOne(); return; }
      const c = +n.dataset.c; if (s.stock.includes(c)) return drawOne(); if (!n.classList.contains('down') && find(s, c)) tap(c);
    });
  }
  ui = Apne.shell({
    id: 'solitaire', only: DAILY ? 'daily' : undefined, cls: 'sol', color: ['#0d7a5c', '#075040'], info: [['time', 'Time'], ['score', 'Score'], ['moves', 'Moves']], store,
    tools: [{ id: 'undo', icon: 'undo', label: 'Undo', key: 'u', run: act.undo }, { id: 'hint', icon: 'hint', label: 'Hint', key: 'h', run: act.hint }, { id: 'auto', icon: 'auto', label: 'Auto', key: 'a', run: act.auto }],
    keys: [['D', 'Draw']], onPause: on => { if (on) auto = false; },
    onKey(e, k) { if (k === 'd' && !auto && !won(s)) { drawOne(); return true; } },
    puzzle: () => s.deck.map(c => CODE[c]).join(''),
    deal(c, v) { const d = [...c].map(x => CODE.indexOf(x)); if (!/^draw[13]$/.test(v) || d.length !== 52 || new Set(d).size !== 52 || d.includes(-1)) return false; begin(fromDeck(d, +v[4])); return true; },
    restart() { if (DAILY && won(s)) return Apne.toast('You have solved today\'s deal. A new one arrives at midnight.'); ui.ask(`<h2>Restart this deal?</h2><p>The same cards are dealt again from the beginning.${DAILY ? ' The clock keeps running, so the daily result stays fair.' : ''}</p>`, [['Restart', () => { if (DAILY) { s = { ...fromDeck(s.deck, 1), hints: s.hints || 0 }; past = []; clearHint(); store(); layout(); } else begin(fromDeck(s.deck, s.draw)); }], ['Keep playing']]); },
    create: DAILY ? null : () => { ui.ask('<h2>New game</h2><p>Draw 1 is relaxed. Draw 3 is the classic challenge.</p>', [['Draw 1', () => begin(deal(1)), ''], ['Draw 3', () => begin(deal(3)), ''], ['Keep playing', null, 'alt']]); }
  });
  Apne.ready.then(() => {
    build(); const v = Apne.load(ID);
    if (v && v.t && v.f && (!DAILY || Apne.peek(ID)?.data?.day === P.today)) { const { past: p = [], m = {}, ...rest } = v; s = rest; past = p; ui.unpack(m); ui.clock = true; layout(); } else if (DAILY && Apne.daily('solitaire')[P.today]) { s = { ...fromDeck([...Array(52).keys()], 1), stock: [], f: [13, 13, 13, 13], t: Array.from({ length: 7 }, () => ({ down: [], up: [] })) }; ui.meta = { variant: 'daily', started: true, ended: true }; layout(); }
    else if (DAILY) begin(fromDeck([...P.deck].map(c => CODE.indexOf(c)), 1)); else begin(deal(1));
    ui.record(); ui.invited();
  });
})();
