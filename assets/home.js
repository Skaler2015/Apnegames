/* Search, Continue playing and the weekly streak strip. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), P = window.APNE, q = $('q');
  if (q) {
    const all = [...document.querySelectorAll('.game')];
    const run = () => {
      const w = q.value.trim(), ok = n => Apne.find(w, n.dataset.find);
      let n = 0; for (const c of all) { c.hidden = !ok(c); n += !c.hidden; } $('none').hidden = n > 0;
    };
    q.addEventListener('input', run); q.form.addEventListener('submit', e => { e.preventDefault(); run(); q.blur(); }); if (q.value) run();
  }
  const draw = () => {
    if ($('cont')) {
      const list = P.games.map(g => ({ g, s: Apne.peek(g.slug) })).filter(x => x.s?.data?.s && !x.s.data.over);
      for (const [k, name, href] of P.kinds || []) { const d = Apne.peek(k === 'sudoku' ? 'daily' : 'daily-' + k), g = P.games.find(x => x.slug === k); if (g && d?.data?.s && !d.data.over && d.data.day === P.today) list.push({ g: { ...g, name, href }, s: d }); }
      list.sort((a, b) => b.s.at - a.s.at);
      $('contsec').hidden = !list.length;
      $('cont').innerHTML = list.slice(0, 3).map(({ g, s }) => `<a class="slim" href="${g.href || '/games/' + g.slug}"><img src="${Apne.esc(g.thumb)}" alt="" width="92" height="92"><div><h3>${Apne.esc(g.name)}</h3><span>${Apne.esc(s.data.label || 'Saved game')}</span>${Number.isFinite(s.data.pct) ? `<div class="bar"><i style="width:${Math.max(4, Math.min(100, s.data.pct))}%"></i></div>` : ''}</div><b class="play"><svg viewBox="0 0 20 22" aria-hidden="true"><path d="M2 2.5v17a1.5 1.5 0 0 0 2.3 1.3l13-8.5a1.5 1.5 0 0 0 0-2.6l-13-8.5A1.5 1.5 0 0 0 2 2.5Z"/></svg></b></a>`).join('');
    }
    if ($('week') && P.today) {
      const s = Apne.streak(P.today), done = Apne.days();
      $('week').innerHTML = [6, 5, 4, 3, 2, 1, 0].map(i => { const k = s.back(P.today, i), d = new Date(k + 'T12:00:00Z'); return `<b class="${done[k] ? 'on' : i ? '' : 'now'}">${d.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' })}<i>${d.getUTCDate()}</i>${done[k] ? '<svg viewBox="0 0 24 24" aria-label="Solved"><path d="M4 12l5 5L20 6"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"></svg>'}</b>`; }).join('');
      const days = n => n + (n === 1 ? ' day' : ' days');
      if ($('stitle') && s.total) $('stitle').textContent = s.now ? `Your streak: ${days(s.now)}` : 'Start a new streak today';
      if (s.total && $('dtext')) $('dtext').textContent = s.done ? `Today is marked. Your best streak is ${days(s.best)}. New puzzles arrive at midnight.` : s.now ? `${days(s.now)} in a row so far. Solve one of today's puzzles to keep it going.` : `Your best streak is ${days(s.best)}.`;
      if ($('dstreak')) $('dstreak').textContent = days(s.now);
      const tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>';
      for (const n of document.querySelectorAll('[data-daily]')) {
        const r = Apne.daily(n.dataset.daily)[P.today], t = n.querySelector('.state'); n.classList.toggle('done', !!r);
        if (t) { t.innerHTML = r ? tick : ''; t.append(r ? `Solved in ${Apne.time(r.s)}` : 'Not solved yet'); } else if (r && !n.querySelector('svg')) n.insertAdjacentHTML('beforeend', tick + '<span class="sr">, solved</span>');
      }
    }
  };
  /* time left until midnight in India (UTC+5:30, no summer time) */
  const cd = $('dcount'); if (cd) { const tick = () => { const s = 86400 - Math.floor((Date.now() / 1000 + 19800) % 86400), z = n => String(n).padStart(2, '0'); cd.textContent = `${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`; }; tick(); setInterval(tick, 1000); }
  draw(); Apne.ready.then(draw); Apne.redraw = draw;
})();
