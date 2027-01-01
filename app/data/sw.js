/* Apne Games offline support. Pages: network first. Versioned files: saved copy first. */
const CACHE = 'apne-1', PRIVATE = /^\/(admin|api|login|logout|signup|verify|forgot|reset|settings|profile|leaderboard|contact|install|sw\.js|apnecolor)(\/|$)/;
const clean = async cache => { /* drop old versions of a file once a newer one is saved */
  const seen = {}; for (const r of (await cache.keys()).reverse()) { const p = new URL(r.url).pathname; if (seen[p]) await cache.delete(r); seen[p] = 1; }
};
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(CACHE); await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))); await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== CACHE && k.startsWith('apne-')) await caches.delete(k); /* ApneColor keeps its own pictures (ac-...) */ await clean(await caches.open(CACHE)); await self.clients.claim(); })()));
const keep = async (req, res) => { if (res.ok && res.type === 'basic' && !res.redirected) await (await caches.open(CACHE)).put(req, res.clone()); return res; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method === 'GET' && r.mode === 'navigate' && u.origin === location.origin && /^\/(leaderboard|profile|contact)$/.test(u.pathname)) return e.respondWith(fetch(r).catch(() => caches.match('/offline')));
  if (r.method !== 'GET' || u.origin !== location.origin || PRIVATE.test(u.pathname)) return;
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      const saved = () => caches.match(u.pathname, { ignoreSearch: true });
      const net = fetch(r).then(res => keep(u.pathname, res));
      const slow = new Promise(ok => setTimeout(async () => { const s = await saved(); if (s) ok(s); }, 4000));
      try { return await Promise.race([net, slow]); } catch { return await saved() || await caches.match('/offline'); }
    })());
  } else if (u.pathname.startsWith('/assets/') || u.pathname.startsWith('/gamefiles/')) {
    e.respondWith((async () => {
      const hit = await caches.match(r); if (hit) return hit;
      try { return await keep(r, await fetch(r)); } catch (x) { const old = await caches.match(r, { ignoreSearch: true }); if (old) return old; throw x; }
    })());
  }
});
