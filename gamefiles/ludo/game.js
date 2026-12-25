/* Ludo for Apne Games. Colours 0 red, 1 green, 2 yellow, 3 blue. A token's place p: -1 yard, 0-50 lap, 51-55 own lane, 56 home. */
(() => {
  'use strict';
  const ID = 'ludo', NAME = ['Red', 'Green', 'Yellow', 'Blue'], START = [0, 13, 26, 39], SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  /* ---------- rules ---------- */
  const TRACK = []; const line = (r, c, dr, dc, k) => { for (let i = 0; i < k; i++) TRACK.push([r + dr * i, c + dc * i]); };
  line(6, 1, 0, 1, 5); line(5, 6, -1, 0, 6); line(0, 7, 0, 1, 1); line(0, 8, 1, 0, 6); line(6, 9, 0, 1, 6); line(7, 14, 0, 1, 1); line(8, 14, 0, -1, 6); line(9, 8, 1, 0, 6); line(14, 7, 0, 1, 1); line(14, 6, -1, 0, 6); line(8, 5, 0, -1, 6); line(7, 0, 0, 1, 1); line(6, 0, 0, 1, 1);
  const sq = (c, p) => p >= 0 && p <= 50 ? (START[c] + p) % 52 : -1;
  const target = (p, d) => p < 0 ? (d === 6 ? 0 : null) : p + d > 56 ? null : p + d;
  const setup = (mode, count) => ({ mode, count, pl: [0, 1, 2, 3].map(c => { const on = { 2: [3, 1], 3: [3, 0, 1], 4: [3, 0, 1, 2] }[count].includes(c); return { on, cpu: mode === 'cpu' && c !== 3, t: [-1, -1, -1, -1], rank: 0, cut: 0 }; }), turn: 3, die: 0, phase: 'roll', six: 0, rolls: 0, over: false });
  const moves = (s, c = s.turn, d = s.die) => s.pl[c].t.flatMap((p, i) => { const q = p === 56 ? null : target(p, d); return q === null ? [] : [i]; });
  const victims = (s, c, q) => { const k = sq(c, q); if (k < 0 || SAFE.has(k)) return []; const v = []; s.pl.forEach((o, oc) => { if (oc === c || !o.on) return; const at = o.t.flatMap((p, i) => sq(oc, p) === k ? [i] : []); if (at.length === 1) v.push([oc, at[0]]); }); return v; };
  const next = s => { s.six = 0; s.die = 0; s.phase = 'roll'; do s.turn = (s.turn + 1) % 4; while (!s.pl[s.turn].on || s.pl[s.turn].rank); };
  /* what: 'pass' three sixes or no move, 'move' choose a token */
  const rolled = (s, d) => { s.die = d; s.rolls++; s.six = d === 6 ? s.six + 1 : 0; if (s.six === 3) return 'three'; if (!moves(s).length) return 'none'; s.phase = 'move'; return 'move'; };
  const play = (s, i) => {
    const c = s.turn, me = s.pl[c], from = me.t[i], to = target(from, s.die), hit = victims(s, c, to), six = s.die === 6; me.t[i] = to; for (const [o, k] of hit) { s.pl[o].t[k] = -1; me.cut++; }
    const home = to === 56, done = me.t.every(p => p === 56); if (done) me.rank = 1 + s.pl.filter(p => p.rank).length;
    const left = s.pl.filter(p => p.on && !p.rank); if (left.length < 2 || done && s.mode === 'cpu' && !me.cpu) { s.over = true; }
    if (!s.over) { if ((six || hit.length || home) && !done) { s.phase = 'roll'; s.die = 0; } else next(s); }
    return { c, i, from, to, hit, home, done, again: (six || hit.length > 0 || home) && !done };
  };
  const danger = (s, c, p) => { const k = sq(c, p); if (k < 0 || SAFE.has(k) || s.pl[c].t.filter(x => x === p).length > 1) return 0; let n = 0; s.pl.forEach((o, oc) => { if (oc !== c && o.on) for (const q of o.t) if (q >= 0 && q <= 50) { const gap = (k - sq(oc, q) + 52) % 52; if (gap > 0 && gap < 7 && q + gap <= 50) n++; } }); return n; };
  const choose = s => { const c = s.turn; let best = null; for (const i of moves(s)) { const p = s.pl[c].t[i], q = target(p, s.die), v = victims(s, c, q); let w = q * .25 + Math.random() * 2; w += v.reduce((a, [o, k]) => a + 45 + s.pl[o].t[k], 0); if (q === 56) w += 40; if (p < 0) w += 32; if (p <= 50 && q > 50 && q < 56) w += 24; if (SAFE.has(sq(c, q))) w += 14; if (q <= 50 && s.pl[c].t.includes(q)) w += 10; w += danger(s, c, p) * (8 + p * .4); const after = { ...s, pl: s.pl.map((o, oc) => oc === c ? { ...o, t: o.t.map((x, j) => j === i ? q : x) } : o) }; w -= danger(after, c, q) * (7 + q * .4); if (!best || w > best.w) best = { i, w }; } return best.i; };
  const roll = () => { const a = new Uint8Array(1); do crypto.getRandomValues(a); while (a[0] > 251); return a[0] % 6 + 1; };
  window.ApneLudoRules = { TRACK, setup, moves, play, rolled, next, choose, roll, victims, sq, SAFE };

  /* ---------- screen ---------- */
  const COL = Apne.cb ? [['#d55e00', '#8f3c00'], ['#009e73', '#00664b'], ['#f0e442', '#a89d00'], ['#0072b2', '#004a75']] : [['#ff4d63', '#b81c3b'], ['#22b67c', '#0c7a50'], ['#ffc21a', '#c07d00'], ['#3d85ff', '#1a4fc0']], YARD = [[0, 0], [0, 9], [9, 9], [9, 0]];
  let s = null, ui, area, bd, toks, die, txt, U = 20, run = 0, anim = false;
  const sleep = ms => new Promise(r => setTimeout(r, ms)), human = () => !s.pl[s.turn].cpu, who = c => s.mode === 'cpu' ? c === 3 ? 'You' : NAME[c] : NAME[c];
  const store = () => s && Apne.save(ID, { ...s, m: ui.pack() }, { label: s.mode === 'cpu' ? `Against ${s.count - 1} computer ${s.count === 2 ? 'player' : 'players'}` : `${s.count} friends`, pct: Math.max(...s.pl.filter(p => p.on && (s.mode !== 'cpu' || !p.cpu)).map(p => p.t.reduce((a, b) => a + b + 1, 0))) / 228 * 100, over: s.over });
  const cell = (c, p, i) => { if (p < 0) { const [r, k] = YARD[c]; return [r + 1.55 + (i >> 1) * 1.9, k + 1.55 + (i & 1) * 1.9]; } if (p <= 50) return TRACK[sq(c, p)]; const n = p - 50; if (p === 56) { const o = [[-.45, -.2], [.45, -.2], [-.45, .35], [.45, .35]][i]; return [[7, 6.15], [6.1, 7], [7, 7.85], [7.9, 7]][c].map((x, k) => x + (k ? o[0] : o[1]) * (c % 2 ? k ? 1 : .5 : k ? .5 : 1)); } return [[7, n], [n, 7], [7, 14 - n], [14 - n, 7]][c]; };
  const board = () => {
    const R = (r, c, h, w, f, x = '') => `<rect x="${c}" y="${r}" width="${w}" height="${h}" fill="${f}" ${x}/>`; let h = R(0, 0, 15, 15, '#fff8e4');
    YARD.forEach(([r, c], i) => { h += R(r, c, 6, 6, COL[i][0]) + R(r + 1, c + 1, 4, 4, '#fff', 'rx=".7"'); for (let k = 0; k < 4; k++) h += `<circle cx="${c + 2.05 + (k & 1) * 1.9}" cy="${r + 2.05 + (k >> 1) * 1.9}" r=".68" fill="${COL[i][0]}" opacity=".3"/>`; });
    TRACK.forEach(([r, c], i) => { const st = START.indexOf(i); h += R(r + .04, c + .04, .92, .92, st >= 0 ? COL[st][0] : '#fff', 'rx=".12" stroke="#d8c48f" stroke-width=".05"'); if (SAFE.has(i)) h += `<path transform="translate(${c + .5} ${r + .5}) scale(.36)" d="M0-1 .29-.36 1-.31 .46.14 .62.83 0 .46-.62.83-.46.14-1-.31-.29-.36Z" fill="${st >= 0 ? '#fff' : '#b9a46a'}"/>`; });
    for (let c = 0; c < 4; c++) for (let p = 51; p < 56; p++) { const [r, k] = cell(c, p, 0); h += R(r + .04, k + .04, .92, .92, COL[c][0], 'rx=".12"'); }
    return `<svg viewBox="0 0 15 15" aria-hidden="true">${h}<path d="M6 6V9L7.5 7.5Z" fill="${COL[0][0]}"/><path d="M6 6H9L7.5 7.5Z" fill="${COL[1][0]}"/><path d="M9 6V9L7.5 7.5Z" fill="${COL[2][0]}"/><path d="M6 9H9L7.5 7.5Z" fill="${COL[3][0]}"/></svg>`;
  };
  const PAWN = c => `<svg viewBox="0 0 100 120"><ellipse cx="54" cy="106" rx="36" ry="10" opacity=".28"/><path d="M14 98C15 76 36 60 39 34H61C64 60 85 76 86 98 86 118 14 118 14 98Z" fill="${COL[c][0]}" stroke="#1b1450" stroke-width="3.500"/><path d="M56 34H61C64 60 85 76 86 98 86 108 68 112 52 112 72 90 62 60 56 34Z" fill="${COL[c][1]}"/><circle cx="50" cy="28" r="24" fill="${COL[c][0]}" stroke="#1b1450" stroke-width="3.500"/><ellipse cx="41" cy="20" rx="7" ry="5" fill="#fff" opacity=".85"/>${Apne.cb ? `<path d="${['M42 66h16v16H42Z', 'M50 62 60 82H40Z', 'M50 62 60 73 50 84 40 73Z', 'M50 63v20M40 73h20'][c]}" fill="${c === 3 ? 'none' : '#fff'}" stroke="${c === 3 ? '#fff' : '#1b1450'}" stroke-width="${c === 3 ? 7 : 2}"/>` : ''}</svg>`.replace(/3\.500/g, '3.5');
  const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
  const face = d => { die.innerHTML = `<svg viewBox="0 0 30 30" aria-hidden="true">${(PIPS[d] || []).map(([x, y]) => `<circle cx="${6 + x * 9}" cy="${6 + y * 9}" r="3.4" fill="${d === 1 ? '#e62e4d' : '#1b1450'}"/>`).join('') || '<path d="M15 5a10 10 0 1 1-8.500 4.700M6 4v6h6" fill="none" stroke="#1b1450" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'.replace(/00/g, '')}</svg>`; };
  let last = 0;
  function place(only) { /* tokens sharing a square are drawn smaller, side by side */
    const seen = {}; s.pl.forEach((pl, c) => pl.t.forEach((p, i) => { if (!pl.on) return; const k = p < 0 || p === 56 ? `y${c}${i}` : cell(c, p, i).join(); (seen[k] ||= []).push([c, i]); }));
    for (const list of Object.values(seen)) list.forEach(([c, i], n) => { if (only && !only.includes(c * 4 + i)) return; const p = s.pl[c].t[i], [r, k] = cell(c, p, i), m = list.length, sc = m > 1 ? .72 : p === 56 ? .6 : 1, off = m > 1 ? [(n % 2 - .5) * .42, (Math.floor(n / 2) - (m > 2 ? .5 : 0)) * .4] : [0, 0]; at(c * 4 + i, r + off[1], k + off[0], sc); });
  }
  const at = (n, r, c, sc = 1) => { toks[n].style.transform = `translate(${c * U}px,${r * U}px) scale(${sc})`; toks[n].style.zIndex = Math.round(r * 10) + 10; };
  function layout() { const w = Math.floor(Math.min(area.clientWidth - 12, area.clientHeight - 12, 720)); if (w < 60) return; U = w / 15; Object.assign(bd.style, { width: w + 'px', height: w + 'px', left: (area.clientWidth - w) / 2 + 'px', top: (area.clientHeight - w) / 2 + 'px' }); bd.style.setProperty('--u', U + 'px'); if (s) place(); }
  function show(msg) {
    const c = s.turn, me = human() && !s.over, name = who(c), poss = name === 'You' ? 'Your turn' : `${name}'s turn`; die.style.setProperty('--pc', COL[c][0]); if (s.phase === 'roll' && !anim) face(last);
    die.disabled = !(me && s.phase === 'roll' && !anim); die.classList.toggle('wait', !die.disabled); die.setAttribute('aria-label', s.phase === 'roll' ? 'Roll the die' : `Rolled ${s.die}`);
    txt.innerHTML = s.over ? 'Match over<small>Start a new game when you are ready.</small>' : `${poss}<small>${msg || (s.phase === 'roll' ? me ? 'Tap the die to roll.' : 'Rolling...' : me ? 'Choose a token to move.' : 'Thinking...')}</small>`;
    const can = me && s.phase === 'move' && !anim ? moves(s).map(i => c * 4 + i) : []; toks.forEach((t, n) => { const ok = can.includes(n); t.classList.toggle('can', ok); t.tabIndex = ok ? 0 : -1; if (ok) t.style.zIndex = 500 + n; });
    ui.set('turns', s.rolls); ui.set('home', s.pl[s.mode === 'cpu' ? 3 : c].t.filter(p => p === 56).length + ' of 4');
  }
  const idle = async id => { while ((ui.busy || document.hidden) && id === run) await sleep(200); return id === run; };
  async function doRoll() {
    if (anim || s.over || s.phase !== 'roll') return; const id = run; anim = true; ui.touch(); const d = roll(), what = rolled(s, d); if (what !== 'move') { var skip = s.turn; next(s); } store();
    const shown = what === 'move' ? s.turn : skip; die.disabled = true; die.classList.remove('wait'); die.classList.add('go'); Apne.play('roll'); for (let k = 0; k < 4; k++) { face(1 + Math.floor(Math.random() * 6)); await sleep(95); } if (id !== run) return; face(last = d); die.classList.remove('go'); die.style.setProperty('--pc', COL[shown][0]);
    if (what !== 'move') { txt.innerHTML = `${who(shown)} rolled ${d}<small>${what === 'three' ? 'Three 6s in a row. The turn ends.' : 'No token can move.'}</small>`; await sleep(700); }
    if (id !== run) return; anim = false; step();
  }
  async function doMove(i) {
    if (anim || s.over || s.phase !== 'move') return; const id = run, c = s.turn, r = play(s, i), n = c * 4 + i; anim = true; store(); toks.forEach(t => t.classList.remove('can')); toks[n].style.zIndex = 900;
    for (let p = r.from < 0 ? 0 : r.from + 1; p <= r.to; p++) { const [y, x] = cell(c, p, i); toks[n].style.transform = `translate(${x * U}px,${y * U}px)`; toks[n].style.zIndex = 900; Apne.play('move'); await sleep(135); if (id !== run) return; }
    if (r.hit.length) { Apne.play('take'); Apne.toast(`${who(c)} sent ${who(r.hit[0][0]) === 'You' ? 'your' : who(r.hit[0][0])} token back.`); } else if (r.home) Apne.play('good');
    place(); await sleep(250); if (id !== run) return; anim = false;
    if (r.done && !s.over) Apne.toast(`${who(c)} finished in place ${s.pl[c].rank}.`); if (s.over) return finish(); show(); step();
  }
  async function step() { /* moves the match along until a person has to act */
    show(); const id = run; if (s.over) return; if (human()) { if (s.phase === 'move') { const m = moves(s), one = new Set(m.map(i => s.pl[s.turn].t[i])).size === 1; if (one) { await sleep(280); if (await idle(id) && s.phase === 'move' && !anim) doMove(m[0]); } } return; }
    await sleep(s.phase === 'roll' ? 260 : 320); if (!await idle(id) || anim) return; s.phase === 'roll' ? doRoll() : doMove(choose(s));
  }
  function finish() {
    show(); const list = s.pl.map((p, c) => ({ c, p })).filter(x => x.p.on).sort((a, b) => (a.p.rank || 9) - (b.p.rank || 9) || b.p.t.reduce((x, y) => x + y, 0) - a.p.t.reduce((x, y) => x + y, 0)), first = list[0].c, win = s.mode === 'cpu' && first === 3;
    ui.end({ won: win }); store(); Apne.play(s.mode === 'cpu' && !win ? 'lose' : 'win');
    ui.result(s.mode === 'cpu' ? win ? 'You won!' : `${NAME[first]} won` : `${NAME[first]} wins!`, list.map((x, i) => `${i + 1}. ${who(x.c)}`).join(' &nbsp; '), [[Apne.time(ui.secs), 'Time'], [s.rolls, 'Rolls'], [s.pl[s.mode === 'cpu' ? 3 : first].cut, 'Captures']], [['Play again', () => begin(s.mode, s.count)]]);
  }
  const begin = (mode, count) => { run++; anim = false; last = 0; s = setup(mode, count); ui.fresh(mode); ui.clock = true; toks.forEach((t, n) => t.hidden = !s.pl[n >> 2].on); face(0); store(); place(); step(); };
  function create(first) {
    let mode = s?.mode || 'cpu', count = s?.count || 2; const d = ui.ask('<h2>New Ludo game</h2><h3>Play with</h3><div class="pick two" data-g="mode"><button data-v="cpu">Computer</button><button data-v="friends">Friends</button></div><h3>Players in total</h3><div class="pick" data-g="count"><button data-v="2">2</button><button data-v="3">3</button><button data-v="4">4</button></div>', [['Start', () => begin(mode, count)], ...(first ? [] : [['Keep playing', null, 'alt']])], !first);
    const paint = () => d.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === (b.parentNode.dataset.g === 'mode' ? mode : String(count)))); d.querySelectorAll('.pick button').forEach(b => b.onclick = () => { b.parentNode.dataset.g === 'mode' ? mode = b.dataset.v : count = +b.dataset.v; paint(); }); paint();
  }
  ui = Apne.shell({ id: ID, cls: 'ludo', redye: true, color: ['#5b2fae', '#3a1c7d'], info: [['time', 'Time'], ['turns', 'Rolls'], ['home', 'Home']], store, tools: [], keys: [['Space', 'Roll'], ['1 to 4', 'Move a token']],
    onKey(e, k) { if (!s || !human()) return; if (k === ' ' && s.phase === 'roll') { doRoll(); return true; } if (/^[1-4]$/.test(k) && s.phase === 'move' && moves(s).includes(k - 1)) { doMove(k - 1); return true; } },
    restart() { ui.ask('<h2>Restart the match?</h2><p>All tokens go back to their yards.</p>', [['Restart', () => begin(s.mode, s.count)], ['Keep playing']]); }, create: () => create(false) });
  ui.board.innerHTML = `<div class="area"><div class="bd">${board()}${[0, 1, 2, 3].flatMap(c => [0, 1, 2, 3].map(i => `<button class="tk" data-n="${c * 4 + i}" aria-label="${NAME[c]} token ${i + 1}" hidden>${PAWN(c)}</button>`)).join('')}</div></div><div class="turn"><button class="die"></button><p role="status"></p></div>`;
  area = ui.board.querySelector('.area'); bd = area.firstElementChild; toks = [...bd.querySelectorAll('.tk')]; die = ui.board.querySelector('.die'); txt = ui.board.querySelector('.turn p');
  die.onclick = () => { if (!ui.busy && human()) doRoll(); }; bd.addEventListener('click', e => { const t = e.target.closest('.can'); if (t && !ui.busy) doMove(t.dataset.n & 3); }); face(0);
  Apne.ready.then(() => {
    const v = Apne.load(ID); layout(); new ResizeObserver(layout).observe(area);
    if (v && v.pl && !v.over) { const { m = {}, ...rest } = v; s = rest; ui.unpack(m); ui.clock = true; toks.forEach((t, n) => t.hidden = !s.pl[n >> 2].on); last = s.die; face(s.die); place(); step(); } else { begin(v?.mode || 'cpu', v?.count || 2); if (!v) create(true); }
    ui.record(); ui.invited();
  });
})();
