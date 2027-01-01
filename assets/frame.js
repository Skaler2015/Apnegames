/* Page side of an uploaded game. The game runs in a locked frame and talks to us through /assets/apne-bridge.js. */
(() => {
  'use strict';
  const P = window.APNE, box = document.getElementById('stage'), rec = () => Apne.record(document.getElementById('rec'), P.game);
  let f = box.querySelector('iframe'), startedAt = 0, last = 0, state = null; const lim = s => { try { return JSON.stringify(s).length < 200000; } catch { return false; } };
  addEventListener('message', async e => {
    if (e.source !== f.contentWindow || !e.data || e.data.apne !== 1) return; const d = e.data;
    if (d.do === 'load') f.contentWindow.postMessage({ apne: 1, do: 'loaded', state: state?.s ?? null }, '*');
    else if ((d.do === 'save' || d.do === 'store') && lim(d.state)) { state = { ...state, [d.do === 'save' ? 's' : 'ls']: d.state ?? null }; if (lim(state)) Apne.save(P.game, state, { label: typeof d.label === 'string' ? d.label.slice(0, 60) : 'Saved game' }); }
    else if (d.do === 'started' && Date.now() - last > 1000) { last = startedAt = Date.now(); Apne.started(P.game); rec(); }
    else if (d.do === 'finished' && startedAt) { const s = Math.round((Date.now() - startedAt) / 1000), score = Number.isFinite(d.score) ? Math.max(0, Math.min(1e9, Math.round(d.score))) : 0; startedAt = 0; Apne.finished(P.game, '', { won: d.won === true, score, seconds: s, keepScore: true }); rec(); }
  });
  document.getElementById('ffull').onclick = () => { if (wide.phone) wide.show(); else if (f.requestFullscreen) f.requestFullscreen().catch(() => box.classList.add('full')); else { box.classList.add('full'); const b = document.createElement('button'); b.className = 'btn exit'; b.textContent = 'Close'; b.onclick = () => { box.classList.remove('full'); b.remove(); }; box.append(b); } };
  document.getElementById('fagain').onclick = () => { startedAt = 0; open(); };
  /* phones: over the whole window, with a button to close it */
  const shutter = document.createElement('button'); shutter.className = 'btn exit wexit'; shutter.textContent = 'Close'; box.append(shutter); const wide = Apne.wide({ root: box, going: () => !!state }); shutter.onclick = wide.leave;
  const open = () => { const n = f.cloneNode(); n.src = n.dataset.src + '#apne=' + encodeURIComponent(JSON.stringify(state?.ls || {})); f.replaceWith(n); f = n; }; /* a new frame each time, so the saved data is always read */
  rec(); Apne.ready.then(() => { state = Apne.load(P.game); open(); wide.paint(); rec(); });
  /* games that do not use the bridge still count as played once someone touches them */
  addEventListener('blur', () => { if (document.activeElement === f && !last) { last = startedAt = Date.now(); Apne.started(P.game); rec(); } });
})();
