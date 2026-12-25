/* Around the board, on every game page: tabs, today's puzzle, your record with a graph, and badges for this game. */
(() => {
  'use strict';
  const P = window.APNE || {}, $ = id => document.getElementById(id), all = (s, e = document) => [...e.querySelectorAll(s)];
  const read = () => { try { return JSON.parse(localStorage.getItem('apne.hist')) || {}; } catch { return {}; } }, write = h => { try { localStorage.setItem('apne.hist', JSON.stringify(h)); } catch {} };

  /* ---------- tabs: the text is always in the page, the tabs only show one part at a time ---------- */
  const list = document.querySelector('.tabs[role=tablist]');
  if (list) {
    const T = all('[role=tab]', list), show = (t, focus) => { T.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $(x.getAttribute('aria-controls')).classList.toggle('on', on); }); if (focus) t.focus(); };
    list.onclick = e => { const t = e.target.closest('[role=tab]'); if (t) show(t); };
    list.onkeydown = e => { const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (m) { e.preventDefault(); show(T[(T.indexOf(document.activeElement) + m + T.length) % T.length], true); } };
    const jump = () => { const t = T.find(x => '#' + x.getAttribute('aria-controls') === location.hash); if (t) show(t); }; addEventListener('hashchange', jump); jump();
    all('a[href="#howto"]').forEach(a => a.addEventListener('click', () => show(T[0])));
  }

  /* ---------- today's puzzle ---------- */
  const today = $('today');
  const day = () => {
    if (!today || !P.now) return; const s = Apne.streak(P.now), done = k => !!Apne.daily(k)[P.now], own = P.dailies.find(k => k[0] === P.game), k = own && !done(own[0]) ? own : P.dailies.find(k => !done(k[0])), solved = Apne.days();
    const a = today.querySelector('a'), show = k || own || P.dailies[0]; a.href = show[2]; a.querySelector('b').textContent = k ? show[1] : 'All solved for today'; a.querySelector('span').textContent = k ? done(show[0]) ? '' : 'New today, the same for everyone' : 'New puzzles arrive at midnight';
    today.querySelector('.wk').innerHTML = [6, 5, 4, 3, 2, 1, 0].map(n => { const d = s.back(P.now, n), on = !!solved[d]; return `<i class="${on ? 'on' : ''}${n ? '' : ' now'}"><small>${'SMTWTFS'[new Date(d + 'T12:00:00Z').getUTCDay()]}</small>${on ? Apne.ico?.('check') || '✓' : ''}</i>`; }).join('');
    today.querySelector('.stk').textContent = s.now ? `${s.now}-day streak` : 'Solve one to start a streak';
  };

  /* ---------- record: one kind of game at a time, with a graph of the latest rounds ---------- */
  const WINS = ['ludo', 'chess', 'carrom', 'checkers', 'four-in-a-row', 'rummy', 'snakes-ladders'], SCORES = ['2048', 'block-puzzle'], table = Apne.record.bind(Apne); let chosen = null;
  const nf = v => Math.round(v).toLocaleString('en-IN'), nice = d => new Date(d + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const graph = (rows, score) => {
    const v = rows.map(r => score ? r[2] : r[1]), W = 300, H = 118, L = 40, B = 18, top = Math.max(...v), low = Math.min(...v), pad = Math.max(1, (top - low) * .15), hi = top + pad, lo = Math.max(0, low - pad), X = i => L + (W - L - 10) * (v.length === 1 ? .5 : i / (v.length - 1)), Y = x => 8 + (H - B - 8) * (1 - (x - lo) / (hi - lo)), f = score ? nf : s => Apne.time(Math.round(s)), best = v.indexOf(score ? top : low);
    const mid = (hi + lo) / 2, el = document.createElement('figure'); el.className = 'graph';
    el.innerHTML = `<figcaption><b>${score ? 'Score' : 'Time'}</b> in your last ${v.length} ${score ? 'games' : 'wins'}<span class="tip"></span></figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${score ? 'Scores' : 'Times'} from oldest to newest: ${v.map(f).join(', ')}">${[hi - pad * .3, mid, lo + pad * .3].filter((t, i, a) => a.findIndex(x => f(x) === f(t)) === i).map(t => `<path class="gl" d="M${L} ${Y(t)}H${W - 6}"/><text x="${L - 6}" y="${Y(t) + 3.5}" text-anchor="end">${f(t)}</text>`).join('')}<path class="ln" d="M${v.map((x, i) => X(i).toFixed(1) + ' ' + Y(x).toFixed(1)).join('L')}"/>${v.map((x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x).toFixed(1)}" r="${i === best ? 5 : 3.5}" class="${i === best ? 'best' : ''}"/>`).join('')}<path class="hair" d="M0 0"/><text x="${L}" y="${H - 3}">Older</text><text x="${W - 6}" y="${H - 3}" text-anchor="end">Newer</text></svg>`;
    const tip = el.querySelector('.tip'), svg = el.querySelector('svg'), hair = el.querySelector('.hair'), rest = () => { tip.textContent = `Best ${f(v[best])}`; hair.setAttribute('d', 'M0 0'); }; rest();
    svg.onpointermove = e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, i = v.reduce((a, _, k) => Math.abs(X(k) - x) < Math.abs(X(a) - x) ? k : a, 0); tip.textContent = `${nice(rows[i][4])}: ${f(v[i])}`; hair.setAttribute('d', `M${X(i)} 6V${H - B}`); }; svg.onpointerleave = rest; return el;
  };
  const strip = rows => { const w = rows.filter(r => r[3]).length, el = document.createElement('figure'); el.className = 'graph'; el.innerHTML = `<figcaption><b>Won ${w}</b> of your last ${rows.length} games</figcaption><div class="wl" role="img" aria-label="From oldest to newest: ${rows.map(r => r[3] ? 'won' : 'lost').join(', ')}">${rows.map(r => `<i class="${r[3] ? 'w' : ''}">${r[3] ? '✓' : ''}</i>`).join('')}</div><p class="ends"><span>Older</span><span>Newer</span></p>`; return el; };
  Apne.record = (el, game, only) => {
    if (!el) return; const st = Apne.stats(game), lab = Apne.LABELS[game] || { '': '' }, ks = Object.keys(lab).filter(k => st[k] && (!only || k === only)); if (!ks.length) { table(el, game, only); return; }
    const H = (read()[game]?.r || []), last = [...H].reverse().find(r => ks.includes(r[0]))?.[0]; if (!ks.includes(chosen)) chosen = last ?? ks[0]; const s = st[chosen], wins = WINS.includes(game), score = SCORES.includes(game), up = game === 'block-puzzle' || lab[''] === '' && !SCORES.includes(game);
    const tiles = wins ? [[nf(s.won), 'Won'], [nf(s.played), 'Played'], [s.bestTime ? Apne.time(s.bestTime) : 'None', 'Fastest win']] : up ? [[nf(s.bestScore), 'Best score'], [nf(s.played), 'Played'], [Apne.time(s.time), 'Total time']] : score ? [[nf(s.bestScore), 'Best score'], [nf(s.won), 'Won'], [nf(s.played), 'Played']] : [[s.bestTime ? Apne.time(s.bestTime) : 'None', 'Best time'], [nf(s.bestScore), 'Best score'], [nf(s.won), 'Won']];
    el.innerHTML = `${ks.length > 1 ? `<div class="kinds" role="group" aria-label="Kind of game">${ks.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === chosen}">${lab[k]}</button>`).join('')}</div>` : ''}<div class="tiles">${tiles.map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join('')}</div><div class="gbox"></div><details class="nums"><summary>All numbers</summary><div></div></details>`;
    const rows = H.filter(r => r[0] === chosen && (wins || score || up || r[3])).slice(-20), box = el.querySelector('.gbox'); if (rows.length > 1) box.append(wins ? strip(rows) : graph(rows, score || up)); else box.remove();
    table(el.querySelector('.nums div'), game, only); all('[data-k]', el).forEach(b => b.onclick = () => { chosen = b.dataset.k; Apne.record(el, game, only); el.querySelector(`[data-k="${chosen}"]`).focus({ preventScroll: true }); });
  };

  /* ---------- badges for one game ---------- */
  const g = P.game, S = v => Apne.stats(g)[v] || { played: 0, won: 0, bestScore: 0, bestTime: 0, time: 0 }, sum = k => Object.values(Apne.stats(g)).reduce((a, s) => a + s[k], 0), top = () => Math.max(0, ...Object.values(Apne.stats(g)).map(s => s.bestScore)), clean = () => read()[g]?.c || 0, fast = (v, t) => +(S(v).bestTime > 0 && S(v).bestTime <= t), mine = () => Apne.peek('nonogram')?.data?.s || {}, sol = () => Apne.peek('solitaire')?.data?.s?.prog || {}, lud = () => Apne.peek('ludo')?.data?.prog || {};
  const versus = first => [[first, 'Win a game', () => sum('won'), 1], ['One step up', 'Win on Medium', () => S('medium').won, 1], ['Hard to beat', 'Win on Hard', () => S('hard').won, 1], ['Ten times over', 'Win 10 games', () => sum('won'), 10]];
  const LIST = {
    solitaire: [['All home', 'Win a game', () => sum('won'), 1], ['On my own', 'Win 5 games without a hint', clean, 5], ['Three at a time', 'Win a Draw 3 game', () => S('draw3').won, 1], ['Tidy table', 'Win 20 games', () => sum('won'), 20], ['No way back', 'Win a game without Undo', () => sol().st?.all?.pure || 0, 1], ['Hot hand', 'Win 5 games in a row', () => sol().st?.all?.top || 0, 5], ['Quick hands', 'Win in 3 minutes', () => Object.values(Apne.stats(g)).filter(x => x.bestTime && x.bestTime <= 180).length, 1], ['Spider tamer', 'Win a game of Spider', () => S('spider1').won + S('spider2').won + S('spider4').won, 1], ['Five of five', 'Win all five kinds of solitaire', () => ['draw1|draw3|limit|level|daily', 'spider1|spider2|spider4', 'freecell', 'pyramid', 'tripeaks'].filter(x => x.split('|').some(v => S(v).won)).length, 5], ['Star climber', 'Collect 60 level stars', () => Object.values(sol().stars || {}).join('').split('').reduce((a, c) => a + +c, 0), 60]],
    ludo: [['First one home', 'Beat the computer', () => S('cpu').won, 1], ['Lucky dice', 'Beat the computer 10 times', () => S('cpu').won, 10], ['Family table', 'Play 5 games with friends', () => S('friends').played, 5], ['Always up for one', 'Play 30 games', () => sum('played'), 30], ['Untouched', 'Beat the computer without losing a token', () => lud().st?.all?.pure || 0, 1], ['Big hunter', 'Capture 5 tokens in one match', () => lud().st?.all?.best || 0, 5], ['Good partner', 'Win a match two against two', () => lud().st?.team?.w || S('team').won, 1], ['Cup winner', 'Win a cup', () => lud().cups || 0, 1], ['Tough table', 'Beat the computer on Hard', () => lud().st?.hard?.w || 0, 1], ['Sharp eye', 'Collect 90 puzzle stars', () => Object.values(lud().stars || {}).join('').split('').reduce((a, c) => a + +c, 0), 90]],
    sudoku: [['Every box full', 'Solve a grid', () => sum('won'), 1], ['On my own', 'Solve 10 grids without a hint', clean, 10], ['Sharp pencil', 'Solve Easy in 5 minutes', () => fast('easy', 300), 1], ['Expert mind', 'Solve an Expert grid', () => S('expert').won, 1]],
    2048: [['Warming up', 'Score 5,000', top, 5000], ['The big tile', 'Reach 2048', () => sum('won'), 1], ['Doubled again', 'Score 40,000', top, 40000], ['One more try', 'Play 30 games', () => sum('played'), 30]],
    chess: versus('First mate'), carrom: versus('Board winner'), checkers: versus('Clean sweep'), 'four-in-a-row': versus('Four it is'), rummy: versus('First show'),
    nonogram: [['First picture', 'Solve a puzzle', () => sum('won'), 1], ['Pure logic', 'Solve 10 without a hint', clean, 10], ['Star collector', 'Collect 45 stars', () => { const s = mine(); return Object.values(s.stars || {}).join('').split('').reduce((a, c) => a + +c, 0) + Object.values(s.album || {}).reduce((a, b) => a + b, 0); }, 45], ['Full album', 'Solve all 24 pictures', () => Object.keys(mine().album || {}).length, 24], ['Painter', 'Solve 10 colour levels', () => S('color').won, 10], ['Big canvas', 'Solve a 20×20 puzzle', () => S('20').won, 1]],
    minesweeper: [['Field cleared', 'Win a game', () => sum('won'), 1], ['Quick step', 'Clear Easy in 60 seconds', () => fast('easy', 60), 1], ['Steady hand', 'Win on Medium', () => S('medium').won, 1], ['Nerves of steel', 'Win on Hard', () => S('hard').won, 1]],
    'memory-match': [['All in pairs', 'Finish a game', () => sum('won'), 1], ['Quick eyes', 'Finish Easy in 40 seconds', () => fast('easy', 40), 1], ['Long memory', 'Finish on Hard', () => S('hard').won, 1], ['Regular', 'Finish 20 games', () => sum('won'), 20]],
    'word-search': [['Every word', 'Finish a list', () => sum('won'), 1], ['Fast reader', 'Finish Easy in 2 minutes', () => fast('easy', 120), 1], ['Backwards too', 'Finish on Hard', () => S('hard').won, 1], ['Bookworm', 'Finish 20 lists', () => sum('won'), 20]],
    'water-sort': [['Clear water', 'Solve a puzzle', () => sum('won'), 1], ['Steady pour', 'Solve 15 puzzles', () => sum('won'), 15], ['Many colours', 'Solve one on Hard', () => S('hard').won, 1], ['Quick pour', 'Solve Easy in 60 seconds', () => fast('easy', 60), 1]],
    'block-puzzle': [['Good fit', 'Score 1,000', top, 1000], ['Neat stack', 'Score 5,000', top, 5000], ['Master builder', 'Score 20,000', top, 20000], ['One more try', 'Play 25 games', () => sum('played'), 25]],
    'snakes-ladders': [['Top of the board', 'Beat the computer', () => S('cpu').won, 1], ['Ladder luck', 'Beat the computer 10 times', () => S('cpu').won, 10], ['Everyone plays', 'Play 5 games with friends', () => S('friends').played, 5], ['Up and down', 'Play 30 games', () => sum('played'), 30]]
  }[g] || [];
  const LOOK = ['#ffb52e', '#1fa79a', '#ff7f6e', '#8fb7ff', '#c9a5ff', '#9ed36a'], got = () => LIST.filter(b => b[2]() >= b[3]).map(b => b[0]);
  const badges = () => {
    const box = $('gbadges'); if (!box || !LIST.length) return; const have = got().length; $('badsec').hidden = false; $('badn').textContent = `${have} of ${LIST.length}`;
    box.innerHTML = LIST.map(([n, d, f, need], i) => { const v = Math.min(need, f()), ok = v >= need, k = v / need; return `<li class="${ok ? 'got' : ''}" style="--c:${LOOK[i % LOOK.length]}"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="t" cx="32" cy="32" r="28"/><circle class="p" cx="32" cy="32" r="28" pathLength="100" stroke-dasharray="${k * 100} 100"/><path d="M32 15l5.2 10.9 12 1.5-8.8 8.2 2.3 11.900L32 41.700l-10.7 5.8 2.3-11.9-8.8-8.2 12-1.500Z"/></svg><div><b>${n}</b><span>${d}</span><small>${ok ? 'Earned' : `${nf(v)} of ${nf(need)}`}</small></div></li>`; }).join('');
  };
  /* called by the game frame when a round ends; returns the names of new badges */
  Apne.log = (game, variant, r) => {
    if (variant === 'own' || !P.dailies && !P.today) return []; const h = read(), x = h[game] ||= { r: [], c: 0, b: null }, d = new Date(); x.r.push([variant, r.secs, Math.round(r.score), r.won ? 1 : 0, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`]); if (x.r.length > 160) x.r.shift(); if (r.won && r.hints === 0) x.c = (x.c || 0) + 1; write(h);
    if (game !== g) return []; const now = got(), old = h[game].b || []; h[game].b = now; write(h); badges(); return now.filter(n => !old.includes(n));
  };
  Apne.ready.then(() => { if (LIST.length) { const h = read(), x = h[g] ||= { r: [], c: 0, b: null }; if (!x.b) { x.b = got(); write(h); } } badges(); day(); });
})();
