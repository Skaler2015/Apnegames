/* Search, Continue playing and the weekly streak strip. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), P = window.APNE, q = $('q');
  if (q) {
    const all = [...document.querySelectorAll('.game')], uniq = new Map(all.map(n => [n.href, n]));
    const run = () => {
      const w = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), ok = n => w.every(x => n.dataset.find.includes(x));
      if ($('all')) { let n = 0; for (const c of all) { c.hidden = !ok(c); n += !c.hidden; } $('none').hidden = n > 0; return; }
      const hit = [...uniq.values()].filter(ok); $('found').hidden = !w.length; $('rest').hidden = !!w.length;
      $('foundh').textContent = hit.length ? hit.length + (hit.length === 1 ? ' game found' : ' games found') : 'No games found'; $('foundg').replaceChildren(...hit.map(n => { const c = n.cloneNode(true); c.querySelector('img').loading = 'eager'; return c; }));
    };
    q.addEventListener('input', run); q.form.addEventListener('submit', e => { e.preventDefault(); run(); q.blur(); }); if (q.value) run();
  }
  const draw = () => {
    if ($('cont')) {
      const list = P.games.map(g => ({ g, s: Apne.peek(g.slug) })).filter(x => x.s?.data?.s && !x.s.data.over);
      const d = Apne.peek('daily'); if (d?.data?.s && !d.data.over && d.data.day === P.today) { const g = P.games.find(x => x.slug === 'sudoku'); if (g) list.push({ g: { ...g, name: 'Daily Sudoku', href: '/daily' }, s: d }); }
      list.sort((a, b) => b.s.at - a.s.at);
      $('contsec').hidden = !list.length;
      $('cont').innerHTML = list.slice(0, 3).map(({ g, s }) => `<a class="slim" href="${g.href || '/games/' + g.slug}"><img src="${Apne.esc(g.thumb)}" alt="" width="92" height="92"><div><h3>${Apne.esc(g.name)}</h3><span>${Apne.esc(s.data.label || 'Saved game')}</span>${Number.isFinite(s.data.pct) ? `<div class="bar"><i style="width:${Math.max(4, Math.min(100, s.data.pct))}%"></i></div>` : ''}</div><b class="play"><svg viewBox="0 0 20 22" aria-hidden="true"><path d="M2 2.5v17a1.5 1.5 0 0 0 2.3 1.3l13-8.5a1.5 1.5 0 0 0 0-2.6l-13-8.5A1.5 1.5 0 0 0 2 2.5Z"/></svg></b></a>`).join('');
    }
    if ($('week') && P.today) {
      const s = Apne.streak(P.today), done = Apne.daily();
      $('week').innerHTML = [6, 5, 4, 3, 2, 1, 0].map(i => { const k = s.back(P.today, i), d = new Date(k + 'T12:00:00Z'); return `<b class="${done[k] ? 'on' : i ? '' : 'now'}">${d.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' })}<i>${d.getUTCDate()}</i>${done[k] ? '<svg viewBox="0 0 24 24" aria-label="Solved"><path d="M4 12l5 5L20 6"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"></svg>'}</b>`; }).join('');
      const days = n => n + (n === 1 ? ' day' : ' days');
      if ($('stitle') && s.total) $('stitle').textContent = s.now ? `Your streak: ${days(s.now)}` : 'Start a new streak today';
      if (s.total) $('dtext').textContent = s.done ? `Solved today in ${Apne.time(done[P.today].s)}. Your best streak is ${days(s.best)}. A new puzzle arrives at midnight.` : s.now ? `${days(s.now)} in a row so far. Solve today's puzzle to keep it going.` : `Your best streak is ${days(s.best)}.`;
      if ($('dbtn') && s.done) $('dbtn').textContent = 'See today\'s puzzle';
    }
  };
  draw(); Apne.ready.then(draw); Apne.redraw = draw;
})();
