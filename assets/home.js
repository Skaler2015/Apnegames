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
      if ($('dring')) { const k = P.kinds.map(x => x[0]), n = k.filter(x => Apne.daily(x)[P.today]).length; $('dcnt').textContent = n; $('dring').style.setProperty('--p', n / k.length); }
      const tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>';
      for (const n of document.querySelectorAll('[data-daily]')) {
        const r = Apne.daily(n.dataset.daily)[P.today], t = n.querySelector('.state'); n.classList.toggle('done', !!r);
        if (t) { t.innerHTML = r ? tick : ''; t.append(r ? `Solved in ${Apne.time(r.s)}` : 'Not solved yet'); } else if (r && !n.querySelector('svg')) n.insertAdjacentHTML('beforeend', tick + '<span class="sr">, solved</span>');
      }
    }
  };
  /* time left until midnight in India (UTC+5:30, no summer time) */
  const cd = $('dcount'); if (cd) { const tick = () => { const s = 86400 - Math.floor((Date.now() / 1000 + 19800) % 86400), z = n => String(n).padStart(2, '0'); cd.textContent = `${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`; }; tick(); setInterval(tick, 1000); }
  /* the die picks one game: the light runs along the shelf and stops */
  const roll = $('roll'), shelf = $('shelf');
  if (roll) {
    let busy = false, last = -1; const all = [...shelf.children], label = roll.querySelector('b');
    const show = i => { for (const a of all) a.classList.toggle('lit', a === all[i]); const a = all[i]; if (shelf.scrollWidth > shelf.clientWidth) shelf.scrollLeft = a.offsetLeft - shelf.offsetLeft - (shelf.clientWidth - a.offsetWidth) / 2; };
    roll.onclick = () => {
      if (busy || !all.length) return; busy = true; roll.parentNode.querySelector('a')?.remove(); label.textContent = 'Rolling';
      let to; do to = Math.floor(Math.random() * all.length); while (to === last && all.length > 1); last = to;
      const end = () => { show(to); const a = document.createElement('a'), name = all[to].textContent; a.className = 'btn'; a.href = all[to].href; a.textContent = 'Play ' + name; roll.after(a); label.textContent = 'Roll again'; $('rolled').textContent = 'The die picked ' + name; Apne.play('good'); busy = false; };
      if (Apne.still()) return end();
      roll.classList.add('go'); Apne.play('move'); let n = 0; const hop = () => { if (++n > 9) { roll.classList.remove('go'); return end(); } show((to + 27 - n * 3 + all.length * 9) % all.length); setTimeout(hop, 45 + n * 9); }; hop();
    };
  }
  /* pieces lean a little with the mouse */
  const sc = $('scene'); if (sc && matchMedia('(hover:hover) and (pointer:fine)').matches && !Apne.still()) { const box = sc.closest('.hero'); let f = 0; box.addEventListener('pointermove', e => { if (f) return; f = requestAnimationFrame(() => { f = 0; const r = box.getBoundingClientRect(); sc.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3)); sc.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3)); }); }); }
  /* the featured game plays its small animation once when it comes into view */
  const art = document.querySelector('.lead1 .game [data-play]');
  if (art && 'IntersectionObserver' in window && !Apne.still() && !navigator.connection?.saveData) { const io = new IntersectionObserver(l => { if (!l[0].isIntersecting) return; io.disconnect(); const i = new Image(); i.className = 'live'; i.alt = ''; i.onload = () => { if (art.querySelector('.live')) return; art.append(i); setTimeout(() => i.remove(), 4600); }; i.src = art.dataset.play; }, { threshold: .6 }); io.observe(art); }
  draw(); Apne.ready.then(draw); Apne.redraw = draw;
})();
