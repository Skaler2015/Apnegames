/* Chess screen for Apne Games. Rules and the computer player are in engine.js. */
(() => {
  'use strict';
  const ID = 'chess', { fromMoves, think, LEVEL, name } = ApneChess, P = window.APNE, DIR = '/gamefiles/chess/', NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }, PC = ' pnbrqk', FULL = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], WORTH = [0, 1, 3, 3, 5, 9, 0];
  let s = null, g = null, sans = [], ui, cb, sqs, area, up, down, log, sel = -1, legal = [], worker = null, job = 0, thinking = false, cur = 116, hintM = null, drag = null, swallow = false;
  const src = v => (P.files || []).find(f => f.includes(`/${v > 0 ? 'w' : 'b'}${PC[Math.abs(v)]}.svg`)) || `${DIR}${v > 0 ? 'w' : 'b'}${PC[Math.abs(v)]}.svg`;
  const mine = () => s && !s.over && !thinking && g.t === s.me;
  const store = () => s && Apne.save(ID, { ...s, m: ui.pack() }, { label: `${NAME[s.level]}, move ${Math.floor(s.moves.length / 2) + 1}`, over: s.over });
  const begin = (level, me) => { job++; thinking = false; s = { level, me, moves: [], over: false }; g = fromMoves([]); sans = []; sel = -1; hintM = null; ui.fresh(level); ui.clock = true; build(); store(); draw(); reply(); };
  const board = i => s.me > 0 ? (i >> 3 << 4) + (i & 7) : (7 - (i >> 3) << 4) + 7 - (i & 7); /* screen cell to square */
  function build() { sqs = {}; cb.innerHTML = ''; for (let i = 0; i < 64; i++) { const q = board(i), b = document.createElement('button'); b.dataset.q = q; b.className = (q >> 4) + q & 1 ? 'dk' : ''; b.innerHTML = (i % 8 === 0 ? `<small class="rk">${8 - (q >> 4)}</small>` : '') + (i > 55 ? `<small class="fl">${'abcdefgh'[q & 7]}</small>` : ''); cb.append(b); sqs[q] = b; } cur = board(60); }
  function draw() {
    legal = mine() ? g.legal() : []; const lastM = g.u.length ? g.u[g.u.length - 1][0] : null, chk = g.check() ? g.k[g.t > 0 ? 0 : 1] : -1, dest = new Map(legal.filter(m => m.f === sel).map(m => [m.t, m]));
    for (const [k, b] of Object.entries(sqs)) {
      const q = +k, v = g.b[q], im = b.querySelector('img'), u = v ? src(v) : ''; if (im?.getAttribute('src') !== (u || undefined)) { im?.remove(); if (v) { const n = new Image(); n.src = u; n.alt = ''; n.draggable = false; b.append(n); } } else if (im) im.style.transform = '';
      b.classList.toggle('last', !!lastM && (q === lastM.f || q === lastM.t)); b.classList.toggle('sel', q === sel); b.classList.toggle('chk', q === chk); b.classList.toggle('to', dest.has(q)); b.classList.toggle('cap', dest.has(q) && (!!v || dest.get(q).s === 2)); b.classList.toggle('hintsq', !!hintM && (q === hintM.f || q === hintM.t));
      b.tabIndex = q === cur ? 0 : -1; b.setAttribute('aria-label', `${name(q)}, ${v ? (v > 0 ? 'white ' : 'black ') + FULL[Math.abs(v)] : 'empty'}${dest.has(q) ? ', legal move' : ''}`);
    }
    const lost = side => { const n = [0, 8, 2, 2, 2, 1, 0]; for (let q = 0; q < 120; q++) if (!(q & 136) && g.b[q] * side > 0) n[g.b[q] * side]--; return n; }, w = lost(1), b = lost(-1), sum = n => n.reduce((a, x, i) => a + x * WORTH[i], 0), diff = sum(b) - sum(w);
    const row = (taken, side, lead) => taken.flatMap((n, i) => Array(Math.max(0, n)).fill(`<img src="${src(i * side)}" alt="">`)).join('') + (lead > 0 ? `<em>+${lead}</em>` : '');
    const comp = s.me > 0 ? [w, 1, -diff] : [b, -1, diff], me = s.me > 0 ? [b, -1, diff] : [w, 1, -diff];
    up.innerHTML = `<b>Computer</b><i>${row(...comp)}</i><span>${thinking && !s.over ? 'Thinking...' : ''}</span>`; down.innerHTML = `<b>You</b><i>${row(...me)}</i><span role="status">${s.over ? 'Game over' : chk >= 0 && g.t === s.me ? 'Check!' : mine() ? 'Your turn' : ''}</span>`;
    log.innerHTML = sans.map((x, i) => (i % 2 ? '' : `<b>${i / 2 + 1}.</b>`) + `<span>${x}</span>`).join('') || 'Moves appear here.'; log.scrollLeft = 1e6;
    ui.set('level', NAME[s.level]); ui.set('move', Math.floor(g.u.length / 2) + 1); ui.tool('undo').disabled = s.over || !s.moves.some((_, i) => (i % 2 === 0) === (s.me > 0));
  }
  function play(m, slide = true) {
    const cap = m.x || m.s === 2, from = sqs[m.f].getBoundingClientRect(); sans.push(g.san(m)); s.moves.push(g.code(m)); g.play(m); sel = -1; hintM = null; const r = g.result(); if (r) s.over = true; draw();
    if (slide) { const im = sqs[m.t].querySelector('img'), to = sqs[m.t].getBoundingClientRect(); im?.animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px)`, zIndex: 9 }, { transform: 'none', zIndex: 9 }], { duration: 190, easing: 'ease-out' }); }
    Apne.play(r ? 'good' : cap ? 'take' : g.check() ? 'good' : 'move'); store(); if (r) finish(r); else reply();
  }
  function finish(r) {
    const win = r === 'mate' && g.t !== s.me, mate = r === 'mate'; const x = ui.end({ won: win }); store(); Apne.play(win ? 'win' : mate ? 'lose' : 'good'); draw();
    const why = { mate: win ? (x.record ? 'Checkmate, and your fastest win at this level.' : 'Checkmate. Well played.') : 'Checkmate. The computer wins this one.', stalemate: 'Stalemate: there is no legal move and no check.', material: 'Neither side has enough pieces left to give mate.', fifty: 'Fifty moves passed without a capture or a pawn move.', repeat: 'The same position came up three times.' }[r];
    ui.result(win ? 'You won!' : mate ? 'Checkmate' : 'It is a draw', why, [[Math.ceil(s.moves.length / 2), 'Moves'], [Apne.time(ui.secs), 'Time'], [NAME[s.level], 'Level']], [['Play again', () => begin(s.level, s.me)], ['Change level', create, 'alt']]);
  }
  /* the computer thinks in a worker, so the page never freezes */
  function ask(level) {
    return new Promise(ok => {
      const id = ++job, slow = () => setTimeout(() => { const r = think(fromMoves(s.moves), { ...LEVEL[level], ms: 700 }); ok(id === job ? r && g.code(r.m) : null); }, 60);
      if (worker === null) try { worker = new Worker((P.files || []).find(f => f.includes('/engine.js')) || DIR + 'engine.js'); worker.onerror = () => { worker = false; }; } catch { worker = false; }
      if (!worker) return slow(); const stop = setTimeout(() => { worker && worker.terminate(); worker = false; slow(); }, 8000); worker.onmessage = e => { if (e.data.id !== id) return; clearTimeout(stop); ok(id === job ? e.data.move : null); }; worker.onerror = () => { clearTimeout(stop); worker = false; slow(); }; worker.postMessage({ id, level, moves: s.moves });
    });
  }
  async function reply() {
    if (s.over || g.t === s.me) return; thinking = true; draw(); const id = job + 1, t0 = Date.now(), code = await ask(s.level); if (!code || id !== job) return;
    await new Promise(r => setTimeout(r, Math.max(0, 450 - (Date.now() - t0)))); while (ui.busy && id === job) await new Promise(r => setTimeout(r, 200)); if (id !== job) return;
    thinking = false; const m = g.legal().find(x => g.code(x) === code); if (m) play(m);
  }
  function go(to, slide = true) { /* try the selected piece on this square */
    const list = legal.filter(m => m.f === sel && m.t === to); if (!list.length) return false; ui.touch(); if (list.length === 1) { play(list[0], slide); return true; }
    const d = ui.ask('<h2>Promote your pawn</h2><div class="promo"></div>', [['Cancel', () => { sel = -1; draw(); }, 'alt']]); d.querySelector('.promo').append(...list.map(m => { const b = document.createElement('button'); b.innerHTML = `<img src="${src(m.q)}" alt="${FULL[Math.abs(m.q)]}">`; b.onclick = () => { d.close(); play(m, slide); }; return b; })); d.insertBefore(d.querySelector('.promo'), d.querySelector('.btn')); return true;
  }
  function pick(q) { if (!mine() || ui.busy) return; cur = q; if (sel >= 0 && q !== sel && go(q)) return; const own = g.b[q] * s.me > 0; sel = own && q !== sel ? q : -1; if (sel < 0 && !own) Apne.play('bad'); draw(); }
  function create() {
    let level = s?.level || 'easy', col = 'w'; const d = ui.ask('<h2>New chess game</h2><h3>Level</h3><div class="pick" data-g="l"><button data-v="easy">Easy</button><button data-v="medium">Medium</button><button data-v="hard">Hard</button></div><h3>You play</h3><div class="pick" data-g="c"><button data-v="w">White</button><button data-v="b">Black</button><button data-v="r">Random</button></div>', [['Start', () => begin(level, col === 'w' || col === 'r' && Math.random() < .5 ? 1 : -1)], ['Close', null, 'alt']]);
    const paint = () => d.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === (b.parentNode.dataset.g === 'l' ? level : col))); d.querySelectorAll('.pick button').forEach(b => b.onclick = () => { b.parentNode.dataset.g === 'l' ? level = b.dataset.v : col = b.dataset.v; paint(); }); paint();
  }
  const act = {
    undo() { if (s.over || !s.moves.some((_, i) => (i % 2 === 0) === (s.me > 0))) return; job++; thinking = false; do { g.back(); s.moves.pop(); sans.pop(); } while (g.t !== s.me); sel = -1; hintM = null; Apne.play('draw'); store(); draw(); },
    async hint() { if (!mine()) return; Apne.toast('Looking for a good move...'); const code = await ask('hint'); if (!code || !mine()) return; hintM = g.legal().find(m => g.code(m) === code); sel = -1; draw(); if (hintM) Apne.toast(`Try ${g.san(hintM)}.`); }
  };
  ui = Apne.shell({ id: ID, cls: 'chs', color: ['#0f7a5e', '#05503c'], info: [['time', 'Time'], ['level', 'Level'], ['move', 'Move']], store, tools: [{ id: 'undo', icon: 'undo', label: 'Undo', key: 'u', run: act.undo }, { id: 'hint', icon: 'hint', label: 'Hint', key: 'h', run: act.hint }], keys: [['Arrows', 'Move around'], ['Enter', 'Choose']],
    onKey(e, k) { const d = { arrowleft: -1, arrowright: 1, arrowup: -16, arrowdown: 16 }[k]; if (!d || !s) return; const q = cur + d * s.me; if (!(q & 136)) { cur = q; for (const [x, b] of Object.entries(sqs)) b.tabIndex = +x === cur ? 0 : -1; sqs[cur].focus(); } return true; },
    restart() { ui.ask('<h2>Restart this game?</h2><p>The pieces go back to the start. Level and colour stay the same.</p>', [['Restart', () => begin(s.level, s.me)], ['Keep playing']]); }, create });
  ui.board.innerHTML = '<div class="side"></div><div class="area"><div class="cb" role="group" aria-label="Chess board"></div></div><div class="side"></div><div class="log" aria-label="Moves"></div>';
  [up, down] = ui.board.querySelectorAll('.side'); area = ui.board.querySelector('.area'); cb = area.firstElementChild; log = ui.board.querySelector('.log');
  cb.addEventListener('click', e => { if (swallow) return; const b = e.target.closest('button'); if (b) pick(+b.dataset.q); });
  cb.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || !mine() || ui.busy || e.button) return; const q = +b.dataset.q; if (g.b[q] * s.me > 0) drag = { q, x: e.clientX, y: e.clientY, id: e.pointerId, im: b.querySelector('img'), on: false }; });
  addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on) { if (Math.hypot(dx, dy) < 8) return; drag.on = true; sel = drag.q; hintM = null; draw(); drag.im = sqs[drag.q].querySelector('img'); drag.im.classList.add('lift'); sqs[drag.q].style.zIndex = 40; } drag.im.style.transform = `translate(${dx}px,${dy}px) scale(1.15)`; });
  const drop = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.on) return; swallow = true; setTimeout(() => swallow = false, 0); d.im.classList.remove('lift'); d.im.style.transform = ''; sqs[d.q].style.zIndex = ''; const r = cb.getBoundingClientRect(), u = r.width / 8, x = Math.floor((e.clientX - r.left) / u), y = Math.floor((e.clientY - r.top) / u); if (e.type === 'pointerup' && x >= 0 && x < 8 && y >= 0 && y < 8 && go(board(y * 8 + x), false)) return; sel = -1; draw(); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  const size = () => ui.board.style.setProperty('--s', Math.floor(Math.min(area.clientWidth - 8, area.clientHeight - 8, 700) / 8) * 8 + 'px'); new ResizeObserver(size).observe(area); size();
  Apne.ready.then(() => {
    const v = Apne.load(ID); let ok = false; if (v && v.moves && !v.over) try { g = fromMoves([]); sans = []; for (const c of v.moves) { const m = g.legal().find(x => g.code(x) === c); sans.push(g.san(m)); g.play(m); } const { m = {}, ...rest } = v; s = rest; ui.unpack(m); ui.clock = true; build(); draw(); ok = true; reply(); } catch { ok = false; }
    if (!ok) { begin(v?.level || 'easy', v?.me || 1); if (!v) create(); } ui.record(); ui.invited();
  });
})();
