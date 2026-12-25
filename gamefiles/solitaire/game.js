/* Solitaire for Apne Games: table, moves, levels, lesson, replay and settings for Klondike, Spider, FreeCell, Pyramid and TriPeaks.
   The rules and the solver are in engine.js, the card art is in art.js. */
(() => {
  'use strict';
  const P = window.APNE, DAILY = P.game === 'daily-solitaire', ID = DAILY ? P.game : 'solitaire', E = window.ApneSolitaire, A = window.ApneCards, { CODE, rank, suit, red } = E, K = E.klondike;
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], NAMES = ['spades', 'hearts', 'clubs', 'diamonds'], last = a => a[a.length - 1], N = n => [...Array(n).keys()];
  /* verified deals: numbers of shuffles that the solver has played to the end */
  const WINS = { spider1: /*S1*/[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,66,67,68,69,70,71,72,73,74,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153], spider2: /*S2*/[50000,50003,50004,50005,50007,50008,50009,50010,50011,50012,50014,50015,50016,50017,50018,50019,50020,50022,50024,50025,50026,50027,50028,50030,50031,50032,50034,50035,50036,50037,50040,50041,600000,600002,600003,600004,600005,600006,600007,600008,600010,600012,600013,600014,600015,600016,600018,600019,600020,600021,600022,600023,600024,600025,600026,600027,600028,600029,600030,600031,600032,600033,600034,600035,600036,600037,600038,600039,600040,600041,700000,700002,700003,700005,700006,700007,700009,700012,700013,700014,700015,700016,700017,700018,700019,700020,700021,700022,700024,700025,700026,700028,700029,700031,700032,700034,700035,700038,700039,700040,700041,700042,800002,800003,800004,800005,800006,800007,800008,800010,800011,800012,800013,800014,800015,800016,800017,800018,800019,800020,800021,800022,800024,800025,800026,800027,800028,800029,800030,800031,800032,800033,800034,800035,800036,800037,800038,800039,800040], spider4: /*S4*/[100001,100004,100005,100006,100008,100009,100012,100013,200000,200002,200005,300000,300003,300004,300005,300008,300009,300012,300013,300014,300017,300019,300020,300023,300025,300030,300032,300033,300036,300038,300041,300043,300046,300051,300055,300061,300062,300064,300065,400000,400001,400004,400005,400007,400009,400010,400011,400014,400015,400016,400022,400023,400024,400027,400030,400032,400034,400035,400036,400039,400040,400041,400042,400043,400044,400047,400051,400053,400054,500002,500008,500009,500011,500012,500013,500017,500020,500021,500023,500028,500031,500034,500037,500038,500041,500045,500046,500055,500057,500058,500060,500061,500062,500064] };
  const LEVELS = /*LV*/{"easy":[1122,1119,1047,1016,1089,1088,1004,1115,1044,1107,1062,1012,1034,1039,1028,1033,1066,1055,1023,1032,1025,1084,1110,1078,1102,1010,1094,1069,1113,1103,1003,1027,1051,1100,1053,1049,1008,1130,1075,1014],"medium":[1118,1128,1138,1011,1136,1147,1035,1052,1002,1097,1126,1127,1131,1143,1150,1029,1145,1046,1082,1140,1030,1063,1086,1017,1019,1056,1108,1040,1041,1116,1091,1141,1123,1148,1026,1151,1092,1104,1149,1060],"hard":[1469,1186,1332,1167,1488,1458,1462,1182,1020,1065,1114,1093,1154,1031,1293,1185,1412,1134,1339,1101,1346,1446,1067,1324,1175,1472,1054,1045,1155,1439,1491,1121,1144,1395,1242,1064,1163,1262,1001,1447]};
  const GROUPS = { easy: ['Easy', 300], medium: ['Medium', 420], hard: ['Hard', 540] };
  const FAMILY = {
    klondike: ['Klondike', 'Seven columns and four foundations. Go down by one and change the colour.', [['draw1', 'Draw 1'], ['draw3', 'Draw 3'], ['limit', 'Limited']]],
    spider: ['Spider', 'Two packs in ten columns. Build runs from king to ace in one suit.', [['spider1', '1 suit'], ['spider2', '2 suits'], ['spider4', '4 suits']]],
    freecell: ['FreeCell', 'Every card is face up. Four free cells help you to put them in order.', [['freecell', 'FreeCell']]],
    pyramid: ['Pyramid', 'Take away pairs that make 13. A jack is 11, a queen 12, and a king goes alone.', [['pyramid', 'Pyramid']]],
    tripeaks: ['TriPeaks', 'Clear three peaks. Take cards that are one higher or one lower than the open card.', [['tripeaks', 'TriPeaks']]]
  };
  const NOTE = { draw1: 'One card at a time, as often as you like.', draw3: 'Three cards at a time, and only the top one can be played.', limit: 'Three cards at a time, and only three times through the pile.', spider1: 'All spades. The best place to begin.', spider2: 'Spades and hearts. Only one suit moves together.', spider4: 'All four suits. For patient players.' };
  const FULL = { draw1: 'Klondike, Draw 1', draw3: 'Klondike, Draw 3', limit: 'Klondike, Limited', spider1: 'Spider, 1 suit', spider2: 'Spider, 2 suits', spider4: 'Spider, 4 suits', freecell: 'FreeCell', pyramid: 'Pyramid', tripeaks: 'TriPeaks' };
  const MODES = { classic: ['Classic', 'The clock counts up. Take the time you need.'], race: ['Race', 'Finish before the time runs out.'], few: ['Few moves', 'Finish within a set number of moves. Undo counts as a move too.'], calm: ['Relaxed', 'No clock to see and no time bonus.'] };
  const FEW = { draw1: 200, draw3: 200, limit: 170, level: 200, spider1: 170, spider2: 230, spider4: 260, freecell: 150, pyramid: 85, tripeaks: 60 };

  /* ---------- state ---------- */
  let kind = 'draw1', G = K, s, tl = [], at = 0, undos = 0, undone = false, hints = 0, play = 'classic', goal = 0, level = null, from = null, guide = null, film = null, plan = null, ui, area, note, cards = [], pos = [], slots = {}, count, W = 0, H = 0, auto = false, sel = null, over = false, dead = false, setup = '', family = 'klondike', page = null, view = 'easy';
  const prog = { stars: {}, st: {}, seen: false, last: 'draw1' }, pref = { win: true, up: true, big: false, four: false, low: false, back: 'classic', table: 'plain', party: 'mixed', ...Apne.pref('sol', {}) };
  const keepPref = () => Apne.setPref('sol', pref), LESSON = /*LS*/221, side = () => kind === 'own', variant = () => DAILY ? 'daily' : kind, moves = () => s.moves + undos, face = c => G === E.GAMES.spider ? G.suit(s, c) : suit(c), isRed = c => face(c) % 2 === 1;
  const word = c => ['ace', ...RANKS.slice(1, 10), 'jack', 'queen', 'king'][rank(c)] + ' of ' + NAMES[face(c)], cap = t => t[0].toUpperCase() + t.slice(1);
  const canDo = () => !ui.busy && !auto && !film && !over;
  const snap = () => JSON.stringify(s), clone = () => JSON.parse(snap());

  /* ---------- save ---------- */
  function store() {
    if (!s || film && film.solo) return;
    if (DAILY) return Apne.save(ID, over ? null : { ...s, hints, undos, past: tl.slice(Math.max(0, at - 40), at).map(x => x.s), m: ui.pack() }, { day: P.today, label: `Today's deal, ${moves()} moves, ${Apne.time(ui.secs)}`, pct: G.home(s) * 100 });
    const live = !over && !side(), run = live ? { kind, play, goal, level, from, at, undos, undone, hints, s, ops: tl.slice(1).map(x => x.m && [x.m, x.a ? 1 : 0]), ...(tl.some((x, i) => i && !x.m) ? { pre: tl.slice(Math.max(0, at - 40), at).map(x => x.s) } : {}), m: ui.pack() } : {};
    Apne.save(ID, { ...run, prog }, live ? { label: `${level ? `${GROUPS[level[0]][0]} level ${level[1]}` : FULL[kind]}, ${moves()} moves${play === 'calm' ? '' : ', ' + Apne.time(ui.secs)}`, pct: G.home(s) * 100 } : { over: true });
  }
  const start = (k, x) => k === 'own' ? K.make(K.deck(x.seed), 1) : x.deck ? { ...K.make(x.deck, k === 'draw1' || k === 'level' ? 1 : 3, k === 'limit' ? 3 : 0) } : E.KINDS[k][1](x.seed);
  function resume(v) {
    kind = v.kind; from = v.from; level = v.level || null; G = E.GAMES[E.KINDS[kind][0]]; play = MODES[v.play] ? v.play : 'classic'; goal = v.goal || 0; undos = v.undos || 0; undone = !!v.undone; hints = v.hints || 0;
    tl = []; try { if (!v.pre && from) { s = start(kind, from); tl = [{ s: snap() }]; for (const [m, a] of v.ops) { if (!apply(m)) throw 0; tl.push({ s: snap(), m, a }); } at = v.at; if (tl[at]?.s !== JSON.stringify(v.s)) throw 0; } else throw 0; }
    catch { tl = [...(v.pre || []).map(x => ({ s: x })), { s: JSON.stringify(v.s) }]; at = tl.length - 1; }
    s = JSON.parse(tl[at].s); over = G.won(s);
  }

  /* ---------- the table ---------- */
  function build() {
    const id = G === E.GAMES.spider ? 'spider' + s.suits : G === K || G === E.GAMES.freecell ? (G === K ? 'k' : 'f') : G === E.GAMES.pyramid ? 'p' : 't'; if (setup === id) return; setup = id; area.innerHTML = ''; slots = {}; pos = []; sel = null;
    const slot = (i, name, inner = '') => { const b = document.createElement('button'); b.className = 'slot'; b.dataset.slot = i; b.setAttribute('aria-label', name); b.innerHTML = inner; b.tabIndex = i === 'stock' ? 0 : -1; area.append(b); slots[i] = b; };
    const n = G === K ? 7 : G === E.GAMES.spider ? 10 : G === E.GAMES.freecell ? 8 : 0;
    if (G === K || G === E.GAMES.freecell) N(4).forEach(i => slot('f' + i, 'Foundation, ' + NAMES[i], A.svg(A.SUIT[i]))); if (G === E.GAMES.freecell) N(4).forEach(i => slot('c' + i, 'Free cell ' + (i + 1)));
    if (G === E.GAMES.spider) slot('done', 'Finished runs', A.svg(A.SUIT[0])); if (G === E.GAMES.pyramid || G === E.GAMES.tripeaks) slot('waste', 'Open card'); if (G !== E.GAMES.freecell) slot('stock', 'Stock pile', Apne.ico(G === K || G === E.GAMES.pyramid ? 'restart' : 'cross')); N(n).forEach(i => slot('t' + i, 'Empty column ' + (i + 1)));
    cards = N(G === E.GAMES.spider ? 104 : 52).map(c => { const b = document.createElement('button'), r = rank(c), u = face(c); b.dataset.c = c; b.className = `pc u${u}${u % 2 ? ' red' : ''}`; b.innerHTML = `<span class="r">${RANKS[r]}</span><span class="s">${A.svg(A.SUIT[u])}</span><span class="m">${r > 9 ? A.court(r, u) : A.svg(A.SUIT[u])}</span>`; area.append(b); return b; });
    count = document.createElement('span'); count.className = 'cnt'; count.setAttribute('aria-hidden', 'true'); area.append(count);
    ui.root.classList.toggle('s-mini', false); const can = G === K || G === E.GAMES.freecell; ui.tool('auto').hidden = !can; ui.root.querySelector('.tools').style.setProperty('--n', can ? 6 : 5);
  }
  function layout() {
    if (!s) return; ui.root.classList.toggle('s-short', ui.board.clientHeight < 440); const bw = area.clientWidth, h = area.clientHeight; if (!bw || !h) return; const flat = matchMedia('(orientation:landscape) and (max-height:520px)').matches; const FC = G === E.GAMES.freecell, SP = G === E.GAMES.spider, PY = G === E.GAMES.pyramid, TR = G === E.GAMES.tripeaks, n = SP || TR ? 10 : FC ? 8 : 7;
    const w = Math.min(n === 7 ? 900 : 1040, bw), gap = Math.max(SP || TR ? 2 : 3, w * (n > 7 ? .007 : .012)), pad = Math.max(4, w * .01);
    W = Math.floor(Math.min((w - pad * 2 - gap * (n - 1)) / n, PY ? (h - 34) / 5.150 / 1.42 : TR ? (h - 34) / 3.700 / 1.42 : h * .17)); H = Math.round(W * 1.42);
    const low = pref.low && !FC, left = (bw - W * n - gap * (n - 1)) / 2, mir = ui.root.classList.contains('left'), X = N(n).map(i => Math.round(left + (mir && !PY && !TR ? n - 1 - i : i) * (W + gap))), Y = N(n).map(i => Math.round(left + i * (W + gap)));
    area.style.setProperty('--w', W + 'px'); area.style.setProperty('--h', H + 'px'); ui.root.classList.toggle('s-mini', W < 44);
    const put = (e, x, y, z) => { e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; e.style.zIndex = z; }, base = h - H - 8, set = (c, x, y, z, up, on) => { const e = cards[c]; pos[c] = { x, y, z }; put(e, x, y, z); e.classList.toggle('down', !up); e.tabIndex = on ? 0 : -1; e.setAttribute('aria-label', up ? word(c) : 'Face-down card'); e.style.visibility = 'visible'; e.style.opacity = ''; };
    const slot = (i, x, y) => { const e = slots[i]; if (e) { put(e, x, y, 0); pos[i] = { x, y }; } };
    const column = (x, col, t2, room) => { let dn = H * .15, up = H * (pref.big ? .42 : .37); const need = col.down.length * dn + (col.up.length - 1) * up; if (need > room) { dn = Math.min(dn, need > room * 1.5 ? H * .05 : H * .1); up = Math.max(H * .11, (room - col.down.length * dn) / Math.max(1, col.up.length - 1)); } let y = t2, z = 1; for (const c of col.down) { set(c, x, y, z++, false, false); y += dn; } for (const c of col.up) { set(c, x, y, z++, true, !!G.find(s, c)); y += up; } };
    const top = 8, t2 = top + H + Math.max(12, H * .16); let sx = X[n - 1], sy = low ? base : top;
    if (G === K) {
      N(4).forEach(u => { slot('f' + u, X[u], top); for (let r = 0; r < s.f[u]; r++) set(u * 13 + r, X[u], top, r + 1, true, r === s.f[u] - 1); }); slot('stock', sx, sy); s.stock.forEach((c, i) => set(c, sx, sy, i + 1, false, false));
      const dir = mir ? 1 : -1; s.waste.forEach((c, i) => { const k = Math.min(2, s.waste.length - 1 - i); set(c, X[5] + dir * k * W * .5, sy, i + 1, true, i === s.waste.length - 1); });
      s.t.forEach((col, i) => { slot('t' + i, X[i], t2); column(X[i], col, t2, h - t2 - H - 8 - (low ? H + 10 : 0)); });
    } else if (SP) {
      slot('stock', sx, sy); s.stock.forEach((c, i) => set(c, sx + (mir ? 1 : -1) * Math.floor((s.stock.length - 1 - i) / 10) * W * .16, sy, i + 1, false, false)); slot('done', X[0], top);
      s.done.forEach((r, i) => r.forEach((c, k) => set(c, X[0] + (mir ? -1 : 1) * i * W * .42, top, i * 13 + k + 1, true, false))); s.t.forEach((col, i) => { slot('t' + i, X[i], t2); column(X[i], col, t2, h - t2 - H - 8 - (low ? H + 10 : 0)); });
    } else if (FC) {
      N(4).forEach(i => { slot('c' + i, X[i], top); if (s.cells[i] !== null) set(s.cells[i], X[i], top, 1, true, true); slot('f' + i, X[i + 4], top); for (let r = 0; r < s.f[i]; r++) set(i * 13 + r, X[i + 4], top, r + 1, true, false); }); s.t.forEach((col, i) => { slot('t' + i, X[i], t2); column(X[i], col, t2, h - t2 - H - 8); });
    } else {
      const step = PY ? .52 : .55, rows = PY ? 6 : 3, tall = H * (1 + step * rows), y0 = top + Math.max(0, (h - tall - H - 40) * .3); let ty = Math.min(base, y0 + tall + 18); if (low) ty = base; const cx = bw / 2, mid = flat ? mir ? W * 1.6 + 8 : bw - W * 1.6 - 8 : cx, bx = mir ? mid + W * .35 : mid - W * 1.35, ox = mir ? mid - W * 1.35 : mid + W * .35;
      G.pos.forEach(([r, i], k) => { const c = s.p[k], x = PY ? cx + (i - r / 2 - .5) * (W + gap) : left + i * (W + gap), y = y0 + r * step * H; if (c !== null) { const o = G.open(s, k); set(c, x, y, r * 12 + 10, PY || o, o); cards[c].classList.toggle('dim', PY && !o); } });
      slot('stock', bx, ty); slot('waste', ox, ty); s.stock.forEach((c, i) => set(c, bx, ty, i + 1, false, false)); s.waste.forEach((c, i) => { set(c, ox, ty, i + 1, true, i === s.waste.length - 1); cards[c].classList.remove('dim'); }); s.stock.forEach(c => cards[c].classList.remove('dim')); sx = bx; sy = ty;
      if (PY) s.out.forEach((c, i) => { set(c, mir ? -W * 1.6 : bw + W * .6, y0 + H, i + 1, true, false); cards[c].style.opacity = 0; cards[c].classList.remove('dim'); });
    }
    if (slots.stock) { const n = SP ? s.stock.length / 10 : s.stock.length; put(count, sx, sy, 900); count.textContent = n || ''; const turn = s.lim ? `, time ${s.turn + 1} of ${s.lim} through the pile` : ''; slots.stock.setAttribute('aria-label', n ? SP ? `Deal a new row, ${n} left` : `Draw from the stock, ${n} left${turn}` : G.left(s) ? 'Turn the open pile over' + turn : 'The stock is empty'); slots.stock.classList.toggle('none', !G.left(s)); }
    if (sel !== null) cards[sel]?.classList.add('sel'); info();
  }
  const info = () => { ui.set('score', s.score); ui.set('moves', goal ? `${moves()}/${goal}` : moves()); ui.tool('undo').disabled = !at || over || !!film; ui.tool('redo').disabled = at >= tl.length - 1 || over || !!film; const can = !over && G.canFinish(s); ui.tool('auto').classList.toggle('ready', can); const turn = ui.root.querySelector('.turns'); if (turn) { turn.hidden = !s.lim; if (s.lim) turn.textContent = `Time ${s.turn + 1} of ${s.lim} through the pile`; } };
  const dress = () => { const r = ui.root; r.classList.toggle('s-big', pref.big); r.classList.toggle('s-four', pref.four); for (const t of ['plain', 'cloth', 'wood', 'night', 'rangoli']) r.classList.toggle('t-' + t, pref.table === t); r.style.setProperty('--back', A.backUrl(A.BACKS[pref.back] ? pref.back : 'classic')); };

  /* cards fly from the stock to their places */
  function dealt() {
    if (Apne.still()) return; const all = [], o = pos.stock || { x: area.clientWidth / 2 - W / 2, y: area.clientHeight }; if (s.t) for (let r = 0; r < 14; r++) for (const c of s.t) { const x = [...c.down, ...c.up][r]; if (x !== undefined) all.push(x); } else all.push(...s.p.filter(c => c !== null));
    const gap = Math.min(28, 900 / all.length); all.forEach((c, i) => { const p = pos[c]; cards[c].animate([{ transform: `translate(${o.x}px,${o.y}px) rotate(${i % 2 ? 9 : -9}deg)`, zIndex: 800 - i }, { transform: `translate(${Math.round(p.x)}px,${Math.round(p.y)}px)`, zIndex: p.z }], { duration: 260, delay: i * gap, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); });
    for (let i = 0; i < 5; i++) setTimeout(() => Apne.play('deal'), i * all.length * gap / 5);
  }

  /* ---------- notes below the table ---------- */
  function say(html, buttons = [], cls = '') { note.className = 'coach ' + cls; note.hidden = !html; note.innerHTML = html ? `<p role="status">${html}</p><div></div>` : ''; for (const [t, fn, c = 'alt'] of buttons) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small ' + c; b.textContent = t; b.onclick = fn; note.lastChild.append(b); } layout(); }
  const clear = () => { area.querySelectorAll('.hint,.can,.sel').forEach(n => n.classList.remove('hint', 'can', 'sel')); sel = null; };
  const spot = to => { if (to === 'k') return null; if (G === E.GAMES.pyramid) return cards[+String(to).slice(1)]; if (to === 'w') return cards[last(s.waste)]; if (typeof to === 'number') return s.t[to].up.length ? cards[last(s.t[to].up)] : slots['t' + to]; return slots[to]; };
  const goalOf = (c, to) => to === 'f' ? s.f[suit(c)] ? cards[suit(c) * 13 + s.f[suit(c)] - 1] : slots['f' + suit(c)] : spot(to);
  const glow = c => G.targets(s, c).forEach(t => goalOf(c, t)?.classList.add('can'));

  /* ---------- moves ---------- */
  const apply = m => { if (m === '.') { if (!G.draw(s)) return false; if (DAILY) s.log += '.'; } else { if (!G.move(s, m[0], m[1])) return false; if (DAILY) s.log += CODE[m[0]] + m[1]; } return true; };
  function go(m, a = 0) {
    if (guide && !a && !guided(m)) return false; if (!apply(m)) return false; tl.length = ++at; tl.push({ s: snap(), m, a }); if (plan) follow(m, a); clear(); if (!guide && !note.hidden && !note.classList.contains('stay')) say(''); ui.touch(); Apne.play(m === '.' ? 'draw' : ['f', 'k', 'w'].includes(m[1]) || m[1][0] === 'p' ? 'good' : 'move'); store(); layout();
    if (G.won(s)) { finish(); return true; } if (goal && moves() >= goal) { lose('Out of moves', `This game had to be finished in ${goal} moves.`); return true; } if (guide) lesson(); else if (pref.up && !a) rise(); if (!auto) check(); return true;
  }
  /* hints keep to one way of winning for as long as it still works */
  const same = (a, b) => a === b || a[0] === b[0] && a[1] === b[1];
  function follow(m, a) { if (plan.length && same(plan[0], m)) plan.shift(); else if (a) { const i = plan.findIndex(x => same(x, m)); if (i >= 0) plan.splice(i, 1); } else plan = null; }
  function works() { if (!plan) return false; const real = s; s = clone(); const ok = plan.every(m => m === '.' ? G.draw(s) : G.move(s, m[0], m[1])) && G.won(s); s = real; if (!ok) plan = null; return ok; }
  /* cards that can no longer be needed on the table go up on their own */
  const next = () => (G === K || G === E.GAMES.freecell) && !side() ? G.tops(s).find(c => G.safe(s, c)) : undefined;
  function rise() { const c = next(); if (c === undefined) return; auto = true; const mine = tl; setTimeout(function up() { if (tl !== mine || over || !auto) { auto = false; return; } if (ui.busy) return setTimeout(up, 200); const c = next(); if (c === undefined) { auto = false; check(); return; } go([c, 'f'], 1); if (!over) setTimeout(up, 110); }, 170); }
  function check() { if (over || film || side()) return; const was = dead; dead = G.useful(s) === null; if (dead && !was) { Apne.play('bad'); say('<b>No useful moves left.</b> You can go back a few moves, or deal new cards.', [['Undo', () => { say(''); act.undo(); }, ''], ['Go back', () => history()], ['New cards', () => again(true)]], 'stay'); } }
  const drawOne = () => { if (go('.')) return; if (guide) return; if (G.blocked?.(s)) Apne.toast('Put a card in every empty column first.'); else { Apne.play('bad'); Apne.toast('The stock is empty.'); } };
  const shake = c => { Apne.play('bad'); cards[c].animate([{ translate: '0' }, { translate: '-5px' }, { translate: '5px' }, { translate: '0' }], 180); };
  function tap(c) {
    if (G === E.GAMES.pyramid) { if (!G.free(s, c)) return shake(c); if (rank(c) === 12) { sel = null; return go([c, 'k']); } if (sel === c) return clear(); if (sel !== null && G.ok(s, sel, 'p' + c)) return go([sel, 'p' + c]); clear(); sel = c; cards[c].classList.add('sel'); glow(c); Apne.play('move'); return; }
    const t = G.targets(s, c); if (!t.length) return shake(c); const m = guide?.want; if (m && m !== '.' && m[0] === c && t.includes(m[1])) return go(m); go([c, t[0]]);
  }
  const act = {
    undo() { if (!canDo() || !at) return; clear(); guide = null; while (tl[at].a && at > 1) at--; at--; back(1); },
    redo() { if (!canDo() || at >= tl.length - 1) return; clear(); at++; while (tl[at + 1]?.a) at++; back(1); if (G.won(s)) finish(); },
    async hint() {
      for (let i = 0; auto && i < 12 && !over; i++) await Apne.wait(100); /* a safe card may still be on its way */
      if (!canDo()) return; if (guide) return lesson(); clear(); const now = tl, i = at, k = side() || DAILY ? 'level' : kind, list = works() ? plan : G !== E.GAMES.spider || s.suits < 4 ? await Promise.race([brain({ do: 'solve', kind: k, g: E.KINDS[k][0], s: clone() }), Apne.wait(2500)]) : null;
      if (tl !== now || at !== i || !canDo()) return; plan = list ? [...list] : null; const m = list?.[0] || G.useful(s); if (!m) { hints++; dead = false; return check(); } hints++; store(); point(m); const text = why(m);
      say(`${text}${list ? ' <i>The game can still be won from here.</i>' : ''}`, [['Do it', () => { if (canDo()) { clear(); say(''); go(m); } }, ''], ['Close', () => { clear(); say(''); }]]);
    },
    auto() {
      if (!canDo() || guide) return; const finishing = G.canFinish(s), mine = tl; let n = 0, guard = 0; auto = true;
      const step = () => {
        if (!auto || ui.busy || tl !== mine || over) { auto = false; return; } const c = G.tops(s).filter(c => G.ok(s, c, 'f')).sort((a, b) => rank(a) - rank(b))[0];
        if (c !== undefined) { go([c, 'f'], n || !at ? 1 : 0); n++; if (!over) setTimeout(step, 90); } else if (finishing && G === K && guard++ < 200 && go('.', 1)) setTimeout(step, 60); else { auto = false; if (!n) Apne.toast('Auto finishes the game once every card is in order.'); else check(); }
      };
      step();
    }
  };
  /* going to another point in time is one more move for the counter */
  function back(n) { const shown = (n ? moves() : 0), m = JSON.parse(tl[at].s); if (n) { undos = shown + 1 - m.moves; undone = true; } plan = null; s = m; dead = false; if (!note.hidden) say(''); Apne.play('draw'); store(); layout(); if (goal && moves() >= goal && !G.won(s)) lose('Out of moves', `This game had to be finished in ${goal} moves.`); else check(); }
  const point = m => { if (m === '.') { slots.stock.classList.add('hint'); if (s.stock.length) cards[last(s.stock)].classList.add('hint'); return; } (G.find(s, m[0])?.cards || [m[0]]).forEach(c => cards[c].classList.add('hint')); goalOf(m[0], m[1])?.classList.add('hint'); };
  /* what a move does, in words */
  function why(m) {
    if (m === '.') return G === E.GAMES.spider ? 'Deal a new row from the stock.' : s.stock.length ? 'Draw from the stock. The next useful card is there.' : 'Turn the open pile over and go through it again.';
    const [c, to] = m, p = G.find(s, c), w = `the <b>${word(c)}</b>`;
    if (G === E.GAMES.pyramid) return to === 'k' ? `Take away ${w}. A king is 13 on its own.` : `Take away ${w} and the <b>${word(+to.slice(1))}</b>. Together they make 13.`; if (to === 'w') return `Take ${w}. It is next to the ${word(last(s.waste))}.`;
    const col = typeof p.from === 'number' ? s.t[p.from] : null, bare = col && p.cards.length === col.up.length, more = p.cards.length > 1 ? ' and the cards on it' : '', gain = bare && col.down.length ? ' That turns over a hidden card.' : bare && to !== 'f' || bare && col.up.length === 1 ? ' That empties a column.' : p.from === 'w' ? ' It comes off the open pile.' : '';
    if (to === 'f') return `Send ${w} up to its foundation.${gain}`; if (typeof to === 'string') return `Put ${w} in a free cell to reach the card below it.`; if (!s.t[to].up.length) return `Move ${w}${more} to the empty column.${gain}`;
    return `Move ${w}${more} onto the <b>${word(last(s.t[to].up))}</b>.${gain || (G === E.GAMES.spider && G.good(s, c, to) === 2 ? ' They are the same suit, so they will move together.' : '')}`;
  }

  /* ---------- end of a round ---------- */
  const stat = k => prog.st[k] ||= { p: 0, w: 0, run: 0, top: 0, few: 0, pure: 0, days: 0 };
  function tally(won) { if (DAILY || side()) return; const x = stat(kind), all = stat('all'); for (const y of [x, all]) { y.p++; if (won) { y.w++; y.run++; y.top = Math.max(y.top, y.run); if (!undone) y.pure++; if (!y.few || moves() < y.few) y.few = moves(); } else y.run = 0; } }
  const nextLevel = () => { const [g, n] = level; return n < LEVELS[g].length ? [g, n + 1] : g === 'easy' ? ['medium', 1] : g === 'medium' ? ['hard', 1] : null; };
  function finish() {
    auto = false; over = true; guide = null; clear(); say(''); const klon = G === K, bonus = play === 'calm' ? 0 : klon || G === E.GAMES.freecell ? Math.max(0, 600 - ui.secs) : G === E.GAMES.pyramid ? Math.max(0, 300 - ui.secs) : 0; s.score += bonus; layout();
    let top = '', st = 0; if (level) { const [g, n] = level, quick = play !== 'calm' && ui.secs <= GROUPS[g][1], a = [...(prog.stars[g] || '')]; st = 1 + !hints + quick; while (a.length < n) a.push('0'); a[n - 1] = String(Math.max(+a[n - 1], st)); prog.stars[g] = a.join(''); top = `<p class="starline"><span class="strs" role="img" aria-label="${st} of 3 stars">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < st ? 'on' : ''}"><path d="M12 2.500l2.900 6.200 6.800.8-5 4.700 1.300 6.700L12 17.600l-6 3.300 1.300-6.700-5-4.700 6.800-.8Z"/></svg>`).join('')}</span></p>`; if (st < 3) top += `<p class="why">${hints ? 'One star is for winning without a hint.' : `One star is for winning within ${Apne.time(GROUPS[g][1])}.`}</p>`; }
    ui.stars = st; tally(true); const own = side(), r = ui.end({ won: true, score: s.score, hints }); store(); map(); Apne.play('win'); party();
    if (own) return ui.result('You did it!', 'You know all the rules now. Next, deal your own cards.', [[moves(), 'Moves']], [['Play Klondike', () => deal('draw1')], ['Play level 1', () => begin('level', { seed: LEVELS.easy[0] }, ['easy', 1]), 'alt']]);
    const d = DAILY && Apne.dailyDone(P.today, ui.secs, s.log, 'solitaire', hints); if (DAILY) Apne.save(ID, null); const n = level && nextLevel();
    ui.result('You won!', DAILY ? d.text : `${r.record ? 'A new personal best.' : level ? `${GROUPS[level[0]][0]} level ${level[1]} is done.` : 'The table is clear.'}${bonus ? ` Time bonus: ${bonus}` : ''}`, [[s.score, 'Score'], play === 'calm' ? ['Off', 'Clock'] : [Apne.time(ui.secs), 'Time'], [moves(), 'Moves']], [...(DAILY ? d.next : n ? [['Next level', () => begin('level', { seed: LEVELS[n[0]][n[1] - 1] }, n)]] : [['Play again', () => deal(kind)]]), ['Watch it again', () => replay(), 'alt half'], ...(DAILY ? [] : [['My numbers', () => numbers(), 'alt half']])], top);
  }
  function lose(title, text) {
    auto = false; over = true; clear(); say(''); tally(false); ui.stars = 0; ui.end({ won: false, score: 0, hints }); store(); Apne.play('lose'); layout();
    ui.result(title, text, [[Math.round(G.home(s) * 100) + '%', 'Done'], [moves(), 'Moves']], [['Try again', () => begin(kind, from, level)], ...(solvable() ? [['Show a solution', () => solution(), 'alt']] : []), ['New cards', () => again(true), 'alt']]);
  }
  /* four ways to celebrate */
  function party() {
    if (Apne.still()) return; const list = cards.map((e, c) => [e, pos[c]]).filter(x => x[1] && x[0].style.opacity !== '0').slice(0, 104), w = area.clientWidth, h = area.clientHeight, pick = pref.party === 'mixed' ? ['fall', 'fountain', 'wave', 'spin'][Math.random() * 4 | 0] : pref.party;
    list.sort((a, b) => rank(+b[0].dataset.c) - rank(+a[0].dataset.c)).forEach(([e, p], i) => {
      const T = (x, y, r = 0) => `translate(${x | 0}px,${y | 0}px) rotate(${r | 0}deg)`, home = T(p.x, p.y), o = { duration: 1300, delay: i * 14, easing: 'linear' }; let f;
      if (pick === 'fall') { const vx = (Math.random() - .5) * w * .9, floor = h - H - 4, k = []; let y = p.y, vy = -h * .4 - Math.random() * h * .5; for (let t = 0; t <= 20; t++) { k.push({ transform: T(p.x + vx * t / 20, Math.min(y, floor)), offset: t / 26 }); vy += h * .24; y += vy / 9; if (y > floor) { y = floor; vy *= -.72; } } f = [...k, { transform: home, offset: 1 }]; o.duration = 1900; }
      else if (pick === 'fountain') { const a = (i / list.length - .5) * 2.4, x = w / 2 - W / 2; f = [{ transform: home }, { transform: T(x, h - H), offset: .22 }, { transform: T(x + Math.sin(a) * w * .42, h * .06 + Math.abs(a) * h * .1, a * 120), offset: .55, easing: 'ease-in' }, { transform: T(x + Math.sin(a) * w * .5, h, a * 260), offset: .85 }, { transform: home }]; o.duration = 1700; }
      else if (pick === 'wave') f = [{ transform: home }, { transform: T(p.x, p.y - H * .8, 6), easing: 'ease-in-out' }, { transform: T(p.x, p.y + H * .2, -4), easing: 'ease-in-out' }, { transform: home }], o.duration = 750, o.delay = p.x / w * 500 + rank(+e.dataset.c) * 12;
      else { const a = i / list.length * 6.283 * 2, r = Math.min(w, h) * .36, at2 = q => T(w / 2 - W / 2 + Math.cos(a + q) * r * (1 - i / list.length * .5), h / 2 - H / 2 + Math.sin(a + q) * r * (1 - i / list.length * .5), (a + q) * 57); f = [{ transform: home }, { transform: at2(0), offset: .25 }, { transform: at2(1.6), offset: .5 }, { transform: at2(3.1), offset: .75 }, { transform: home }]; o.delay = i * 4; o.duration = 1800; }
      e.animate(f, o);
    });
  }

  /* ---------- begin ---------- */
  const brain = Apne.brain(E); let ask = 0;
  function begin(k, x, lv = null) {
    if (ui.meta.started && !ui.meta.ended) tally(false); ask++; film = null; plan = null; guide = null; auto = false; over = false; dead = false; kind = k; from = x; level = lv; hints = 0; undos = 0; undone = false; sel = null; ui.stars = 0; G = k === 'own' ? K : E.GAMES[E.KINDS[k][0]]; s = start(k, x); tl = [{ s: snap() }]; at = 0;
    goal = play === 'few' && k !== 'own' ? x.len ? Math.ceil(x.len * 1.250) : FEW[k] : 0; if (!DAILY && k !== 'own') { prog.last = k; if (k !== 'level') family = E.KINDS[k][0]; } ui.fresh(variant()); ui.clock = true; ui.set('time', clock(0)); build(); clear(); say(''); store(); layout(); dealt(); map();
  }
  /* new cards of one kind; when the player wants it, only cards that are known to have a way to win */
  async function deal(k) {
    if (k === 'level') { const [g, n] = open(); return begin('level', { seed: LEVELS[g][n - 1] }, [g, n]); } const me = ++ask, list = WINS[k]; if (list?.length && pref.win) return begin(k, { seed: list[Math.random() * list.length | 0] });
    if (!pref.win || !E.LIMIT[k]) return begin(k, { seed: E.seed() }); const wait = setTimeout(() => Apne.toast('Looking for cards that can be won…'), 500), r = await brain({ do: 'deal', kind: k }); clearTimeout(wait); if (me !== ask) return; begin(k, r); if (!r.len) Apne.toast('No sure win was found in time, so this is an ordinary shuffle.');
  }
  const again = fresh => fresh && !level ? deal(kind) : begin(kind, from, level);
  const clock = t => play === 'calm' && !DAILY ? 'Off' : play === 'race' && !DAILY && !side() ? Apne.time(Math.max(0, E.KINDS[kind][2] - t)) : Apne.time(t);

  /* ---------- levels ---------- */
  const star = g => prog.stars[g] || '', done = g => { let n = 0; while (star(g)[n] > 0) n++; return n; }, total = () => Object.values(prog.stars).join('').split('').reduce((a, c) => a + +c, 0), open = () => { for (const g of ['easy', 'medium', 'hard']) if (done(g) < LEVELS[g].length) return [g, done(g) + 1]; return ['hard', 1]; };
  const grid = () => { const n = LEVELS[view].length, per = 20, d = done(view), pages = Math.ceil(n / per), p = Math.min(pages - 1, page ?? Math.floor(Math.min(d, n - 1) / per)), now = kind === 'level' && level?.[0] === view ? level[1] : 0; return `<div class="kinds" role="group" aria-label="Difficulty">${Object.entries(GROUPS).map(([k, [t]]) => `<button type="button" data-g="${k}" aria-pressed="${k === view}">${t}</button>`).join('')}</div><div class="pg"><button type="button" data-p="${p - 1}" aria-label="Earlier levels"${p ? '' : ' disabled'}>‹</button><span>${p * per + 1} to ${Math.min(n, (p + 1) * per)}</span><button type="button" data-p="${p + 1}" aria-label="Later levels"${p < pages - 1 ? '' : ' disabled'}>›</button></div><div class="lv">${N(per).map(i => p * per + i + 1).filter(i => i <= n).map(i => { const q = +star(view)[i - 1] || 0, locked = i > d + 1 && !q; return `<button type="button" data-lv="${i}" class="${i === d + 1 ? 'next' : q ? 'got' : ''}${i === now ? ' now' : ''}"${locked ? ' disabled' : ''} aria-label="Level ${i}${q ? `, ${q} of 3 stars` : locked ? ', locked' : ''}">${i}<small>${'★'.repeat(q)}</small></button>`; }).join('')}</div>`; };
  const wire = (box, draw, start) => { box.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { view = b.dataset.g; page = null; draw(); box.querySelector(`[data-g=${view}]`)?.focus({ preventScroll: true }); }); box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { page = +b.dataset.p; draw(); }); box.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { start?.(); const n = +b.dataset.lv; begin('level', { seed: LEVELS[view][n - 1] }, [view, n]); document.getElementById('stage').scrollIntoView({ block: 'nearest', behavior: Apne.still() ? 'auto' : 'smooth' }); }); };
  const panel = document.getElementById('extra');
  function map() { if (!panel || DAILY) return; const t = total(); panel.hidden = false; panel.innerHTML = `<div class="shead"><h2>Winnable levels</h2><span>${Apne.ico('star')}${t} ${t === 1 ? 'star' : 'stars'}</span></div><div class="lvbox">${grid()}</div>`; wire(panel.querySelector('.lvbox'), map); }

  /* ---------- the window for a new game ---------- */
  function chooser() {
    let fam = kind === 'level' ? 'levels' : family, k = E.KINDS[kind] && kind !== 'level' ? kind : prog.last === 'level' ? 'draw1' : prog.last; const was = play;
    const d = ui.ask(`<h2>New game</h2><div class="fams" role="group" aria-label="Kind of solitaire">${[...Object.entries(FAMILY), ['levels', ['Levels']]].map(([f, [t]]) => `<button type="button" data-f="${f}">${icon(f)}<span>${t}</span></button>`).join('')}</div><div class="fbox"></div><h3>How do you want to play?</h3><div class="pick two modes">${Object.entries(MODES).map(([m, [t]]) => `<button type="button" data-v="${m}">${t}</button>`).join('')}</div><p class="modetext" role="status"></p>`, [['Deal the cards', () => { if (fam === 'levels') { const [g, n] = open(); begin('level', { seed: LEVELS[g][n - 1] }, [g, n]); } else deal(k); }], ['Cards and table', () => looks(), 'alt half'], ['My numbers', () => numbers(), 'alt half'], ['Show me how', () => learn(), 'alt half'], ['Keep playing', () => { play = was; }, 'alt half']]); d.classList.add('big');
    const box = d.querySelector('.fbox'), draw = () => {
      d.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === fam)); d.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === play)); d.querySelector('.modetext').textContent = MODES[play][1]; const F = FAMILY[fam], go = d.querySelector(':scope > .btn'); go.textContent = fam === 'levels' ? `Play ${GROUPS[open()[0]][0].toLowerCase()} level ${open()[1]}` : 'Deal the cards';
      if (!F) { box.innerHTML = `<p>Every level is a Klondike deal that can be won. Three stars: win, use no hint, and be quick.</p><div class="lvbox">${grid()}</div>`; return wire(box, draw, () => ui.close()); }
      if (!F[2].some(x => x[0] === k)) k = F[2][0][0]; box.innerHTML = `<p>${F[1]}</p>${F[2].length > 1 ? `<div class="pick">${F[2].map(([x, t]) => `<button type="button" data-k="${x}" aria-pressed="${x === k}">${t}</button>`).join('')}</div><p class="soft">${NOTE[k]}</p>` : ''}<button type="button" class="switch" aria-pressed="${pref.win}">Only cards that can be won<b>${pref.win ? 'On' : 'Off'}</b></button>`;
      box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { k = b.dataset.k; draw(); box.querySelector(`[data-k=${k}]`).focus(); }); box.querySelector('.switch').onclick = () => { pref.win = !pref.win; keepPref(); draw(); box.querySelector('.switch').focus(); };
    };
    d.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { fam = b.dataset.f; draw(); }); d.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { play = b.dataset.v; draw(); }); d.addEventListener('cancel', () => { play = was; }, { once: true }); draw();
  }
  const card = (x, y, r = 0, f = '#fff') => `<rect x="${x}" y="${y}" width="13" height="18" rx="2.500" fill="${f}" stroke="#17231f" stroke-width="1.500" transform="rotate(${r} ${x + 6} ${y + 9})"/>`;
  const icon = f => `<svg viewBox="0 0 48 34" aria-hidden="true">${{ klondike: card(4, 4) + card(17, 8) + card(17, 13, 0, '#ffb52e') + card(30, 12), spider: card(3, 3) + card(3, 8) + card(3, 13) + card(17, 6, 0, '#ffb52e') + card(17, 11) + card(31, 3) + card(31, 9), freecell: card(3, 3, 0, '#ffb52e') + card(18, 3) + card(33, 3) + card(10, 14) + card(25, 14), pyramid: card(17.5, 1, 0, '#ffb52e') + card(10.500, 8) + card(24.500, 8) + card(3.500, 15) + card(17.500, 15) + card(31.500, 15), tripeaks: card(5, 3) + card(18, 3, 0, '#ffb52e') + card(31, 3) + card(11.500, 13) + card(24.500, 13), levels: '<path d="M24 3l4.300 8.900 9.700 1.200-7.200 6.700 1.900 9.600L24 24.600l-8.700 4.800 1.900-9.600L10 13.100l9.700-1.200Z" fill="#ffb52e" stroke="#17231f" stroke-width="1.500"/>' }[f]}</svg>`;

  /* ---------- cards, table, celebration ---------- */
  function looks() {
    const TABLE = { plain: 'Plain', cloth: 'Cloth', wood: 'Wood', night: 'Night sky', rangoli: 'Rangoli' }, PARTY = { mixed: 'Surprise', fall: 'Falling', fountain: 'Fountain', wave: 'Wave', spin: 'Spin' };
    const group = (id, title, list, cls, show) => `<h3 id="${id}h">${title}</h3><div class="${cls}" role="radiogroup" aria-labelledby="${id}h" data-id="${id}">${Object.entries(list).map(([k, t]) => `<button type="button" role="radio" data-o="${k}">${show ? show(k) : ''}<span>${Array.isArray(t) ? t[0] : t}</span></button>`).join('')}</div>`;
    const d = ui.ask(`<h2>Cards and table</h2>${group('back', 'Back of the cards', A.BACKS, 'backs', k => `<i style="background-image:${A.backUrl(k).replace(/"/g, '&quot;')}"></i>`)}${group('table', 'Table', TABLE, 'backs five', k => `<i class="tb t-${k}"></i>`)}${group('party', 'When you win', PARTY, 'pick')}<div class="opts"></div>`, [['Done']]); d.classList.add('big');
    d.querySelectorAll('[role=radiogroup]').forEach(g => { const id = g.dataset.id, b = [...g.children], mark = () => b.forEach(x => { const on = x.dataset.o === pref[id]; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; }); mark(); b.forEach((x, i) => { x.onclick = () => { pref[id] = x.dataset.o; keepPref(); dress(); mark(); }; x.onkeydown = e => { const m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (m) { e.preventDefault(); const y = b[(i + m + b.length) % b.length]; y.click(); y.focus(); } }; }); });
    for (const [t, get, flip] of toggles) { const b = document.createElement('button'), show = () => { b.setAttribute('aria-pressed', get()); b.innerHTML = `${t}<b>${get() ? 'On' : 'Off'}</b>`; }; b.type = 'button'; b.className = 'switch'; b.onclick = () => { flip(); show(); }; show(); d.querySelector('.opts').append(b); }
  }
  const flip = k => [() => !!pref[k], () => { pref[k] = !pref[k]; keepPref(); dress(); layout(); }], toggles = [['Large numbers', ...flip('big')], ['Four card colours', ...flip('four')], ['Safe cards go up', ...flip('up')], ['Stock at the bottom', ...flip('low')]];

  /* ---------- numbers ---------- */
  function numbers() {
    const row = (k, t) => { const x = prog.st[k]; return x && x.p ? `<tr><th>${t}</th><td>${Math.round(x.w / x.p * 100)}%</td><td>${x.w}/${x.p}</td><td>${x.top}</td><td>${x.few || '–'}</td></tr>` : ''; }, all = prog.st.all, rows = Object.entries({ ...FULL, level: 'Levels' }).map(([k, t]) => row(k, t)).join('');
    ui.ask(`<h2>My numbers</h2>${all ? `<div class="stats"><div><b>${Math.round(all.w / all.p * 100)}%</b>Won</div><div><b>${all.run}</b>Wins in a row</div><div><b>${all.top}</b>Best run</div></div><div class="scroll"><table class="tight"><thead><tr><th>Game</th><th>Rate</th><th>Won</th><th>Run</th><th>Moves</th></tr></thead><tbody>${rows}</tbody></table></div><p class="soft">Run is your most wins in a row, Moves your quickest win in moves. Won without Undo: ${all.pure}.</p>` : '<p>Finish a game and your win rate, your best run of wins and your fewest moves appear here.</p>'}`, [['Close', () => { if (over) setTimeout(chooser, 0); }]]).classList.add('big');
  }

  /* ---------- going back, replay and solutions: one film strip for all three ---------- */
  function show(list, title, o) {
    clear(); let i = o.at ?? 0, timer = 0, fast = 1; const mine = film = { solo: o.solo }; ui.clock = false;
    const stop = () => { clearInterval(timer); timer = 0; const b = note.querySelector('[data-run]'); if (b) b.textContent = 'Play'; }, set = n => { i = Math.max(0, Math.min(list.length - 1, n)); s = JSON.parse(list[i]); r.value = i; num.textContent = `Move ${i} of ${list.length - 1}`; layout(); if (i === list.length - 1) stop(); };
    const run = () => { if (timer) return stop(); if (i === list.length - 1) set(0); note.querySelector('[data-run]').textContent = 'Pause'; timer = setInterval(() => { if (film !== mine) return clearInterval(timer); if (!ui.busy) { set(i + 1); Apne.play(i % 2 ? 'draw' : 'move'); } }, fast ? 160 : 420); };
    const quit = fn => () => { stop(); film = null; say(''); fn(i); };
    say(`<b>${title}</b> <span></span><input type="range" min="0" max="${list.length - 1}" value="${i}" aria-label="Move">`, [['Play', run, ''], [fast ? 'Slower' : 'Faster', e => { fast = 1 - fast; e.currentTarget.textContent = fast ? 'Slower' : 'Faster'; if (timer) { stop(); run(); } }], ...o.end.map(([t, fn, c]) => [t, quit(fn), c])], 'stay film');
    const r = note.querySelector('input'), num = note.querySelector('span'); note.querySelector('.btn').dataset.run = ''; r.oninput = () => { stop(); set(+r.value); }; set(i); if (o.run) run();
  }
  const history = () => { if (over || auto) return; say(''); const keep = at; show(tl.slice(0, at + 1).map(x => x.s), 'Go back to a move.', { at, end: [['Play from here', i => { s = JSON.parse(tl[keep].s); at = i; ui.clock = true; back(i === keep ? 0 : 1); }, 'alt'], ['Close', () => { at = keep; ui.clock = true; s = JSON.parse(tl[at].s); layout(); check(); }]] }); };
  const replay = () => show(tl.slice(0, at + 1).map(x => x.s), 'Your game.', { solo: true, run: true, end: [['New game', () => DAILY ? location.assign('/games/solitaire') : chooser(), 'alt'], ['Close', () => { s = JSON.parse(tl[at].s); layout(); }]] });
  const solvable = () => !DAILY && !side() && kind !== 'spider4';
  async function solution() {
    if (!ui.meta.ended) { tally(false); ui.end({ won: false, score: 0, hints }); } over = true; store(); clear(); say('Working out a way to win…', [], 'stay'); const now = tl, first = start(kind, from), list = await brain({ do: 'solve', kind, g: E.KINDS[kind][0], s: first }); if (tl !== now) return;
    if (!list) return say('No way to win was found for these cards in the time allowed.', [['Try again', () => begin(kind, from, level), ''], ['New cards', () => again(true)]], 'stay');
    const old = s, st = [JSON.stringify(s = first)]; for (const m of list) { m === '.' ? G.draw(s) : G.move(s, ...m); st.push(snap()); } s = old; show(st, 'One way to win.', { solo: true, run: true, end: [['Play these cards', () => begin(kind, from, level), 'alt'], ['New cards', () => again(true)]] });
  }

  /* ---------- lesson: the first moves of a real game ---------- */
  function learn() { play = 'classic'; prog.seen = true; begin('own', { seed: LESSON }); const list = K.solve(clone(), 4000); guide = { list, i: 0, want: list[0] }; setTimeout(lesson, Apne.still() ? 0 : 900); }
  const TEACH = { f: 'The goal is up there: four foundations, one for each suit, from ace to king.', t: 'On the table, cards go down by one and change colour.', '.': 'Nothing on the table helps now, so ask the stock.', w: 'The open card of the stock can be played like any other.', k: 'Only a king may go to an empty column.' };
  function lesson() {
    if (!guide || over) return; clear(); if (guide.i >= 12) { guide = null; return say('<b>That is the whole game.</b> Play on by yourself. Hint is there when you need it.', [['Play on', () => say(''), ''], ['Deal new cards', () => deal('draw1')]], 'stay'); }
    const m = guide.want = guide.list[guide.i], p = m !== '.' && G.find(s, m[0]), t = m === '.' ? '.' : m[1] === 'f' ? 'f' : rank(m[0]) === 12 ? 'k' : p.from === 'w' ? 'w' : 't', first = !(guide.told ||= {})[t]; guide.told[t] = 1; point(m);
    say(`<small>Step ${guide.i + 1} of 12</small> ${first ? TEACH[t] + ' ' : ''}${m === '.' ? 'Tap the <b>stock</b>.' : why(m)}`, [['Do it for me', () => { if (canDo()) go(m); }, ''], ['Stop', () => { guide = null; clear(); say(''); }]], 'stay');
  }
  function guided(m) { const w = guide.want, ok = w === '.' ? m === '.' : m !== '.' && m[0] === w[0] && m[1] === w[1]; if (ok) { guide.i++; return true; } Apne.toast('Try the marked cards first.'); Apne.play('bad'); return false; }

  /* ---------- fingers, mouse and keys ---------- */
  function pointer() {
    let d = null, swallow = false;
    area.addEventListener('pointerdown', e => { if (!canDo() || e.button || d) return; const n = e.target.closest('.pc'); if (!n || n.classList.contains('down')) return; const c = +n.dataset.c, p = G.find(s, c); if (p && !G.find(s, c).fixed) d = { c, cards: p.cards, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; });
    addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && Math.hypot(dx, dy) < 7) return; if (!d.moved) { d.moved = true; clear(); glow(d.c); }
      d.cards.forEach((c, i) => { const q = pos[c]; cards[c].classList.add('drag'); cards[c].style.zIndex = 1000 + i; cards[c].style.transform = `translate(${q.x + dx}px,${q.y + dy}px)`; }); d.dx = dx; d.dy = dy;
    });
    const end = e => {
      if (!d || e.pointerId !== d.id) return; const q = d; d = null; if (!q.moved) return; swallow = true; setTimeout(() => swallow = false, 0); q.cards.forEach(c => cards[c].classList.remove('drag')); if (e.type === 'pointercancel' || !canDo()) { clear(); return layout(); }
      const x = pos[q.c].x + q.dx, y = pos[q.c].y + q.dy, places = G === K ? ['f', ...N(7)] : G === E.GAMES.freecell ? ['f', 'c0', 'c1', 'c2', 'c3', ...N(8)] : G === E.GAMES.spider ? N(10) : G === E.GAMES.pyramid ? G.targets(s, q.c) : ['w']; let best = null, near = 1e9;
      for (const t of places) { if (t !== 'k' && !G.ok(s, q.c, t)) continue; let far; if (t === 'k') far = 0; else if (t === 'f') far = Math.min(...N(4).map(i => Math.abs(pos['f' + i].x - x))) + (Math.abs(pos.f0.y - y) > H * .8 ? 1e6 : 0); else if (typeof t === 'number') far = Math.abs(pos['t' + t].x - x) + (y < pos['t' + t].y - H * .7 ? 1e6 : 0); else { const o = t === 'w' ? pos.waste : t[0] === 'p' ? pos[+t.slice(1)] : pos[t]; far = Math.abs(o.x - x) + (Math.abs(o.y - y) > H * .8 ? 1e6 : 0); } if (far < near) { near = far; best = t; } }
      clear(); if (best !== null && near < W * (best === 'f' ? .9 : 1) && go([q.c, best])) return; layout();
    };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    /* click covers tap, mouse and Enter or Space on a focused card */
    area.addEventListener('click', e => {
      if (swallow || !canDo()) return; const n = e.target.closest('.pc,.slot'); if (!n) return; if (n.dataset.slot) { if (n.dataset.slot === 'stock') drawOne(); return; }
      const c = +n.dataset.c; if (s.stock.includes(c)) return drawOne(); if (n.classList.contains('down')) return; if (G === E.GAMES.pyramid || G.find(s, c)) tap(c); else if (!(s.f && s.f[suit(c)] > rank(c)) && !(s.done || []).flat().includes(c) && !s.waste?.includes(c)) shake(c);
    });
  }

  /* ---------- start ---------- */
  ui = Apne.shell({
    id: 'solitaire', only: DAILY ? 'daily' : undefined, cls: 'sol', color: ['#0d7a5c', '#075040'], info: [['time', 'Time'], ['score', 'Score'], ['moves', 'Moves']], store, time: clock, resultDelay: () => Apne.still() || !G.won(s) ? 500 : 1900,
    tools: [{ id: 'undo', icon: 'undo', label: 'Undo', key: 'u', run: act.undo }, { id: 'redo', icon: 'redo', label: 'Redo', key: 'y', run: act.redo }, { id: 'hint', icon: 'hint', label: 'Hint', key: 'h', run: act.hint }, { id: 'auto', icon: 'auto', label: 'Auto', key: 'a', run: act.auto }],
    keys: [['D', 'Draw']], options: toggles, more: [['Cards and table', () => looks()]], onLook: () => { if (area) layout(); }, onPause: on => { if (on) auto = false; },
    tick: t => { if (play === 'race' && !DAILY && !side() && !over && t >= E.KINDS[kind][2]) lose('Time is up', `This race had ${Apne.time(E.KINDS[kind][2])} on the clock.`); },
    onKey(e, k) { if (k === 'd' && canDo()) { drawOne(); return true; } if (k === 'escape' && sel !== null) { clear(); return true; } },
    puzzle: () => level ? level.join('-') : from?.deck || G === K && !side() ? s.deck.map(c => CODE[c]).join('') : 's' + (from?.seed || 0),
    deal(c, v) {
      if (v === 'level') { const [g, n] = c.split('-'); if (!LEVELS[g]?.[n - 1]) return false; begin('level', { seed: LEVELS[g][n - 1] }, [g, +n]); return true; } if (!FULL[v]) return false;
      if (E.KINDS[v][0] !== 'klondike') { const m = c.match(/^s(\d{1,10})$/); if (!m) return false; play = 'classic'; begin(v, { seed: +m[1] }); return true; }
      const d = E.fromCode(c); if (d.length !== 52 || new Set(d).size !== 52 || d.includes(-1)) return false; play = 'classic'; begin(v, { deck: d }); return true;
    },
    restart() {
      if (DAILY && over) return Apne.toast('You have solved today\'s deal. A new one arrives at midnight.'); if (film) return; const more = !over && at > 0 ? [['Go back to a move', () => history(), 'alt']] : [];
      ui.ask(`<h2>Restart this deal?</h2><p>The same cards are dealt again from the beginning.${DAILY ? ' The clock keeps running, so the daily result stays fair.' : ''}</p>`, [['Restart', () => { if (DAILY) { s = K.make(s.deck, 1); tl = [{ s: snap() }]; at = 0; undos = 0; dead = false; clear(); say(''); store(); layout(); dealt(); } else begin(kind, from, level); }], ...more, ...(solvable() ? [['Show a solution', () => solution(), 'alt']] : []), ['Keep playing', null, 'alt']]);
    },
    create: DAILY ? null : () => chooser()
  });
  ui.board.innerHTML = '<div class="area"></div><p class="turns" hidden></p><div class="coach" hidden></div>'; area = ui.board.querySelector('.area'); note = ui.board.querySelector('.coach');
  Apne.ready.then(() => {
    dress(); pointer(); const v = Apne.load(ID), same = !DAILY || Apne.peek(ID)?.data?.day === P.today; if (v?.prog) { Object.assign(prog, v.prog); play = MODES[v.play] ? v.play : 'classic'; }
    if (DAILY) {
      kind = 'draw1'; G = K; if (v && v.t && v.f && same) { const { past = [], m = {}, undos: u = 0, hints: h = 0, ...rest } = v; s = { ...rest, hints: 0 }; undos = u; hints = h; tl = [...past.map(x => ({ s: x })), { s: snap() }]; at = tl.length - 1; ui.unpack(m); ui.clock = true; build(); layout(); }
      else if (Apne.daily('solitaire')[P.today]) { s = { ...K.make(N(52), 1), stock: [], f: [13, 13, 13, 13], t: N(7).map(() => ({ down: [], up: [] })) }; tl = [{ s: snap() }]; over = true; ui.meta = { variant: 'daily', started: true, ended: true }; build(); layout(); }
      else begin('draw1', { deck: E.fromCode(P.deck) });
    } else if (v && v.kind && v.s && E.KINDS[v.kind]) { resume(v); family = kind === 'level' ? 'klondike' : E.KINDS[kind][0]; ui.unpack(v.m || {}); ui.clock = !over; build(); layout(); if (level) view = level[0]; check(); }
    else if (v && v.t && v.f && v.deck) { /* a game saved by the first version */
      const { past = [], m = {}, ...rest } = v; kind = rest.draw === 3 ? 'draw3' : 'draw1'; G = K; s = { ...rest, hints: 0 }; hints = rest.hints || 0; from = { deck: s.deck }; prog.seen = true; tl = [...past.map(x => ({ s: x })), { s: snap() }]; at = tl.length - 1; ui.unpack(m); ui.clock = true; build(); layout();
    } else { const k = prog.last; if (k === 'level') deal('level'); else begin(k, WINS[k]?.length ? { seed: WINS[k][Math.random() * WINS[k].length | 0] } : E.LIMIT[k] && pref.win ? E.deal(k, 250) : { seed: E.seed() }); }
    new ResizeObserver(() => layout()).observe(area); map(); ui.record(); ui.invited();
    if (!DAILY && !prog.seen && !v && !Object.keys(Apne.stats('solitaire')).length && !ui.root.querySelector('dialog[open]')) say('New here? A short lesson shows you how it works.', [['Show me', () => learn(), ''], ['No, thanks', () => { prog.seen = true; say(''); store(); }]], 'stay');
  });
})();
