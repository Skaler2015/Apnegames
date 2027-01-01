/* The page side of Sand Rangoli: opens the game, keeps its progress with Apne.save, and sends daily games to be checked. */
(() => {
  'use strict';
  const P = window.APNE, G = 'sand-rangoli', box = document.getElementById('stage'), $ = s => box.querySelector(s), cover = $('.sandcover');
  const phone = matchMedia('(max-width:899px),(max-height:560px)'), win = () => frame?.contentWindow?.SR, rec = () => { Apne.record(document.getElementById('rec'), G); };
  let frame = null, rev = 0, pushed = false, full = false, ready = false, csrf = null, asked = (/^#play-[\w-]+$/.exec(location.hash) || [''])[0];
  const kind = (id, mode) => id[0] === 'p' ? 'own' : mode ? 'mode' : { c: 'level', d: 'daily', w: 'weekly', a: 'ten' }[id[0]] || 'gallery';

  /* ---------- full window ---------- */
  const size = on => { full = on; box.classList.toggle('full', on); document.documentElement.classList.toggle('sandfull', on); document.body.style.overflow = on ? 'hidden' : ''; for (const n of document.querySelectorAll('header,.skip,.gtop,.gside,.stagewrap~*,body>footer,body>nav,main~*')) if (!n.contains(box)) n.inert = on; dress(); };
  const dress = () => frame?.contentDocument?.documentElement?.classList.toggle('full', full);
  const bigger = () => { if (!pushed) { history.pushState({ sand: 1 }, ''); pushed = true; } size(true); if (phone.matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => {}); frame?.focus(); };
  const leave = () => pushed ? history.back() : closeGame();
  const closeGame = () => { size(false); if (!frame) return; try { win()?.ui?.checkpoint(); } catch {} frame.remove(); frame = null; cover.hidden = false; bar.hidden = true; paint(); cover.querySelector('button').focus({ preventScroll: true }); rec(); };
  addEventListener('popstate', () => { if (!pushed) return; pushed = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (phone.matches) closeGame(); else size(false); });

  /* ---------- what the game may ask for ---------- */
  window.SandHost = {
    url: location.origin + '/games/' + G,
    get user() { return P.uid && Apne.owner !== 'guest'; },
    load() { const s = Apne.load(G); rev = s?.rev || 0; return s; },
    save(sv) { rev = sv.rev; return Apne.save(G, sv, { label: 'Level ' + sv.lv }, 45000); },
    invite() { const a = asked; asked = ''; if (a) history.replaceState(history.state, '', location.pathname); return a; },
    started(id, mode) { Apne.started(G, kind(id, mode)); },
    finished(id, mode, score, secs, stars, used) { const v = kind(id, mode), r = { won: true, score, secs: Math.round(secs) }; Apne.finished(G, v, { ...r, seconds: secs }); (Apne.log?.(G, v, { ...r, hints: used }) || []).forEach((n, i) => setTimeout(() => toast('New badge: ' + n), 2600 + i * 2600)); rec(); },
    rank: (day, log, secs) => send({ day, log, secs }),
    open(k) { location.href = { login: '/login', signup: '/signup', profile: '/profile', board: '/leaderboard?game=' + G }[k] || '/'; },
    leave
  };
  const toast = m => { const e = win()?.ui && frame.contentDocument.getElementById('toast'); if (!e) return Apne.toast(m); e.textContent = m; e.hidden = false; setTimeout(() => { e.hidden = true; }, 2400); };

  /* ---------- a finished daily challenge is kept until the server has checked it ---------- */
  const post = async body => { csrf ??= (await (await fetch('/api/me', { credentials: 'same-origin', cache: 'no-store' })).json()).csrf; const r = await fetch('/api/sand', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Apne': '1', 'X-CSRF': csrf || '' }, body: JSON.stringify(body) }), j = await r.json(); if (j.code === 'csrf') csrf = null; return j; };
  const send = async x => {
    if (!SandHost.user) return {}; Apne.setPref('sand', { ...x, u: P.uid });
    try { const j = await post({ day: x.day, log: x.log }); if (j.ok || j.code === 'bad') Apne.setPref('sand', null); return j.ok ? { score: j.score } : { bad: j.code === 'bad' }; } catch { return {}; }
  };
  const retry = async () => { const x = Apne.pref('sand', null); if (!x || !SandHost.user) return; if (x.u !== P.uid) return Apne.setPref('sand', null); const r = await send(x); if (r.score) toast('Your daily score is on the leaderboard.'); };
  addEventListener('online', retry);

  /* ---------- cover and opening ---------- */
  const go = cover.querySelector('button'), bar = document.querySelector('.sandbar');
  const paint = () => { const s = Apne.peek(G)?.data?.s, m = /^#play-.*-(\d+)$/.exec(asked); go.querySelector('b').textContent = m ? 'Accept the challenge' : s ? 'Continue' : 'Play'; go.querySelector('span').textContent = m ? `Your friend scored ${(+m[1]).toLocaleString('en-IN')}` : s ? 'Level ' + (+s.lv || 1) : 'Level 1'; };
  const open = () => {
    if (!ready || frame) return; frame = document.createElement('iframe'); frame.title = 'Sand Rangoli'; frame.allow = 'autoplay; fullscreen; web-share; clipboard-write'; frame.src = P.frame;
    frame.onload = () => { dress(); if (!win()?.ui) { Apne.toast('The game could not be loaded. Please check your connection.'); leave(); } else { cover.hidden = true; frame.focus(); } };
    box.append(frame); bar.hidden = phone.matches; if (phone.matches) bigger();
  };
  go.onclick = open; document.getElementById('sfull').onclick = bigger;
  addEventListener('hashchange', () => { const h = /^#play-[\w-]+$/.exec(location.hash); if (!h) return; asked = h[0]; win()?.route ? win().route() : paint(); });
  addEventListener('storage', e => { if (e.key !== 'apne.save.' + G || !frame) return; let n = 0; try { n = JSON.parse(e.newValue)?.data?.s?.rev || 0; } catch {} if (n > rev) win()?.reload?.(); });
  addEventListener('pagehide', () => { try { win()?.ui?.checkpoint(); } catch {} });
  rec(); Apne.ready.then(() => { ready = true; go.disabled = false; paint(); rec(); retry(); });
})();
