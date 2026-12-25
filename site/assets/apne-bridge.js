/* Helper for games uploaded as a ZIP. The admin panel adds it to the game's index.html by itself.
   It gives the locked frame a working localStorage, saved by the page around it. Games may also use:
    const state = await Apne.load();  Apne.save(state, "Level 3");  Apne.started();  Apne.finished({ won: true, score: 120 }); */
(() => {
  const send = m => parent.postMessage({ apne: 1, ...m }, '*');
  let box = {}, timer; try { if (location.hash.startsWith('#apne=')) { box = JSON.parse(decodeURIComponent(location.hash.slice(6))) || {}; history.replaceState(null, '', location.pathname + location.search); } } catch {}
  const keep = () => { clearTimeout(timer); timer = setTimeout(() => send({ do: 'store', state: box }), 400); };
  const make = data => ({ getItem: k => Object.hasOwn(data.v, k) ? data.v[k] : null, setItem(k, v) { data.v[k] = String(v); data.on?.(); }, removeItem(k) { delete data.v[k]; data.on?.(); }, clear() { for (const k in data.v) delete data.v[k]; data.on?.(); }, key: i => Object.keys(data.v)[i] ?? null });
  const wrap = d => new Proxy(make(d), { get: (t, k) => k === 'length' ? Object.keys(d.v).length : k in t ? t[k] : d.v[k], set: (t, k, v) => { t.setItem(k, v); return true; }, deleteProperty: (t, k) => { t.removeItem(k); return true; } });
  try { Object.defineProperty(window, 'localStorage', { configurable: true, value: wrap({ v: box, on: keep }) }); Object.defineProperty(window, 'sessionStorage', { configurable: true, value: wrap({ v: {} }) }); } catch {}
  window.Apne = {
    load: () => new Promise(ok => { const h = e => { if (e.source === parent && e.data?.apne === 1 && e.data.do === 'loaded') { removeEventListener('message', h); ok(e.data.state); } }; addEventListener('message', h); send({ do: 'load' }); setTimeout(() => ok(null), 4000); }),
    save: (state, label) => send({ do: 'save', state, label }), started: () => send({ do: 'started' }), finished: ({ won = false, score = 0 } = {}) => send({ do: 'finished', won, score })
  };
})();
