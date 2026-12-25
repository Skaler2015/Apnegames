/* Navigation and lists for the design sample. The full site renders these pages in PHP. */
{
  const $ = id => document.getElementById(id);
  const GAMES = [
    { id: 'solitaire', name: 'Solitaire', cat: ['card'], c: '#ec3f5c', d: '#a81a40', line: 'Classic Klondike, draw 1 or 3' },
    { id: 'ludo', name: 'Ludo', cat: ['board'], c: '#ffd257', d: '#94540a', line: 'Computer, or 2 to 4 players' },
    { id: 'sudoku', name: 'Sudoku', cat: ['puzzle', 'brain'], c: '#2473f5', d: '#0f42ab', line: 'Four levels, one solution' },
    { id: '2048', name: '2048', cat: ['puzzle'], c: '#f8691f', d: '#a8380a', line: 'Swipe, merge, double up' },
    { id: 'chess', name: 'Chess', cat: ['board', 'brain'], c: '#19b88c', d: '#09664c', line: 'Three computer levels' },
    { id: 'nonogram', name: 'Nonogram', cat: ['puzzle', 'brain'], c: '#b638d8', d: '#741592', line: 'Logic that draws a picture' }
  ];
  const G = Object.fromEntries(GAMES.map(g => [g.id, g]));
  const SPADE = 'M50 2C60 24 97 42 97 66 97 87 68 91 56 75 58 86 64 93 71 97H29C36 93 42 86 44 75 32 91 3 87 3 66 3 42 40 24 50 2Z';
  const CATS = [
    { id: 'card', name: 'Card', c: '#d92f50', d: '#a81a40', art: SPADE, text: 'Calm card games for a short break or a long evening.' },
    { id: 'puzzle', name: 'Puzzle', c: '#d9540f', d: '#a8380a', art: 'M10 34H34C24 8 62 8 54 34H84V58C108 48 108 88 84 78V98H10Z', text: 'Numbers and pictures to work out one step at a time.' },
    { id: 'board', name: 'Board', c: '#0b7f60', d: '#075942', art: 'M50 4A20 20 0 0 1 61 41C62 62 82 72 84 97H16C18 72 38 62 39 41A20 20 0 0 1 50 4Z', text: 'Family favourites against the computer or a friend beside you.' },
    { id: 'brain', name: 'Brain', c: '#8f22b3', d: '#6a1487', art: 'M50 4C22 4 8 26 14 46 18 58 30 62 32 74H68C70 62 82 58 86 46 92 26 78 4 50 4ZM34 80H66V88H34ZM40 92H60V99H40Z', text: 'Logic and planning games that reward careful thinking.' }
  ];
  const later = name => `data-later="${name}"`;
  const link = g => g.id === 'solitaire' ? 'href="#solitaire"' : `href="#home" ${later(g.name)}`;
  const PLAY = '<b class="play"><svg viewBox="0 0 20 22" aria-hidden="true"><path d="M2 2.500v17a1.500 1.500 0 0 0 2.300 1.300l13-8.500a1.500 1.500 0 0 0 0-2.600l-13-8.500A1.500 1.500 0 0 0 2 2.500Z"/></svg></b>'.replace(/\.(\d)00/g, '.$1');
  const card = g => `<a class="game" ${link(g)} style="--c:${g.c};--d:${g.d}"><img src="thumbs/${g.id}.svg" alt="" width="400" height="400"><div><h3>${g.name}</h3><span>${g.line}</span></div></a>`;
  const slim = (g, text, pct) => `<a class="slim" ${link(g)}><img src="thumbs/${g.id}.svg" alt="" width="92" height="92"><div><h3>${g.name}</h3><span>${text}</span>${pct === undefined ? '' : `<div class="bar"><i style="width:${pct}%"></i></div>`}</div>${PLAY}</a>`;
  const has = id => GAMES.filter(g => g.cat.includes(id));

  /* First visit: play the opening of a real deal so "Continue playing" has a true saved game to resume. */
  if (!Apne.load('solitaire') && !Apne.stats('solitaire').played) {
    const R = ApneSolitaireRules; let pick = null;
    for (let n = 0; n < 25; n++) {
      const s = R.deal(1);
      for (let i = 0; i < 26; i++) { const h = R.hint(s); if (!h) break; h.c === null ? R.drawCards(s) : R.move(s, h.c, h.to); }
      if (!pick || s.score > pick.score && !R.won(s)) pick = s;
    }
    pick.secs = 74; Apne.save('solitaire', pick);
  }

  const home = () => {
    const s = Apne.load('solitaire'), done = s ? s.f.reduce((a, b) => a + b, 0) : 0;
    $('cont').innerHTML = (s ? slim(G.solitaire, `Draw ${s.draw}, ${s.moves} moves, ${Apne.time(s.secs)}`, Math.max(4, done / 52 * 100)) : '')
      + slim(G.sudoku, 'Medium, 6:42', 58) + slim(G['2048'], 'Score 3,420', 36);
  };
  $('pop').innerHTML = GAMES.map(card).join('');
  $('new').innerHTML = slim(G.nonogram, '5×5, 10×10 and 15×15 pictures') + slim(G.chess, 'Easy, medium and hard') + slim(G.ludo, 'Share one phone with friends');
  $('cats').innerHTML = CATS.map(c => `<a href="#${c.id}" style="--c:${c.c};--d:${c.d}"><h3>${c.name}</h3><span>${has(c.id).length} ${has(c.id).length === 1 ? 'game' : 'games'}</span><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${c.art}"/></svg></a>`).join('');
  $('rel').innerHTML = ['sudoku', '2048', 'nonogram', 'ludo'].map(i => card(G[i])).join('');
  const now = new Date();
  $('week').innerHTML = [...Array(7).keys()].map(i => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i); return `<b class="${i === 6 ? 'now' : i > 1 ? 'on' : ''}">${d.toLocaleDateString('en', { weekday: 'short' })}<i>${d.getDate()}</i></b>`; }).join('');

  $('q').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase(), hit = GAMES.filter(g => (g.name + ' ' + g.cat.join(' ') + ' ' + g.line).toLowerCase().includes(q));
    $('found').hidden = !q; $('rest').hidden = !!q;
    $('foundh').textContent = hit.length ? (hit.length === 1 ? '1 game found' : hit.length + ' games found') : 'No games found';
    $('foundg').innerHTML = hit.map(card).join('');
  });

  const record = () => { const r = Apne.stats('solitaire'); $('rec').innerHTML = `<div><b>${r.played}</b>Played</div><div><b>${r.won}</b>Won</div><div><b>${r.bestTime ? Apne.time(r.bestTime) : '0'}</b>Best time</div>`; };
  const show = () => {
    const h = location.hash.slice(1) || 'home', cat = CATS.find(c => c.id === h);
    const view = h === 'solitaire' ? h : h === 'games' || cat ? 'games' : 'home';
    for (const v of ['home', 'games', 'solitaire']) $('v-' + v).hidden = v !== view;
    document.querySelectorAll('.menu a').forEach((a, i) => (view === 'home' ? i === 0 : i === 1) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (view === 'solitaire') { ApneSolitaire.open($('sol')); record(); } else ApneSolitaire.leave();
    document.querySelector('.note').hidden = view !== 'home';
    if (view === 'home') home();
    if (view === 'games') {
      $('gh').textContent = cat ? cat.name + ' games' : 'All games'; $('gd').textContent = cat ? cat.text : 'Pick a category or start with any game.';
      $('chips').innerHTML = [{ id: 'games', name: 'All' }, ...CATS].map(c => `<a href="#${c.id}" ${c.id === h ? 'aria-current="page"' : ''}>${c.name}</a>`).join('');
      $('all').innerHTML = (cat ? has(h) : GAMES).map(card).join('');
    }
    scrollTo({ top: 0, behavior: 'instant' });
  };
  document.addEventListener('click', e => { const n = e.target.closest('[data-later]'); if (n) { e.preventDefault(); Apne.toast(n.dataset.later + ' opens in the full site. Try Solitaire here.'); } });
  $('how').onclick = () => $('howto').scrollIntoView({ block: 'start' });
  addEventListener('hashchange', show);
  addEventListener('pagehide', () => ApneSolitaire.leave());
  show();
}
