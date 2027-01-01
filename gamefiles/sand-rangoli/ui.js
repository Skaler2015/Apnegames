/* Screens, input, the single game loop, boosters and rewards. */
(function (SR) {
  const $ = i => document.getElementById(i), t = SR.t, N = SR.num, V = SR.view, WEB = document.documentElement.dataset.build === 'web';
  const mq = matchMedia('(prefers-reduced-motion:reduce)'); SR.calm = () => mq.matches || !!SR.sv.set.motion;
  const P = { home: 'M3 11l9-8 9 8M6 9.500V20h12V9.500M10 20v-6h4v6', levels: 'M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7', gallery: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8.500h.01', awards: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 14v4M8 20h8', shop: 'M5 8h14l1 12H4zM9 11V7a3 3 0 0 1 6 0v4', gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100', pause: 'M8 5v14M16 5v14', back: 'M15 5l-7 7 7 7', lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', gift: 'M4 10h16v10H4zM3 6h18v4H3zM12 6v14M12 6c-6 0-5-5-2-4 1 0 2 2 2 4zM12 6c6 0 5-5 2-4-1 0-2 2-2 4z', modes: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.500 13v7M13 16.500h7', heart: 'M12 20C4 14 3 10 4.500 7.500 6.500 4.500 10.500 5 12 8c1.500-3 5.500-3.500 7.500-.5C21 10 20 14 12 20z',
    brush: 'M20 4L9 15M9 15c-3-1-5 1-5 5 4 0 6-2 5-5z', more: 'M12 3l2.500 6.500L21 12l-6.500 2.500L12 21l-2.500-6.500L3 12l6.500-2.500z', clear: 'M14 3l-3 9M6 12h11l2 9H4zM9 21v-4M14 21v-4', filter: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 1v4M12 19v4M1 12h4M19 12h4', shuffle: 'M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3', magnet: 'M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0zM5 8h4M15 8h4', box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', cap: 'M7 8h10a4 4 0 0 1 0 8H7a4 4 0 0 1 0-8zM12 10v4M10 12h4', hammer: 'M13 7L5 15l3 3 8-8M11 5l4-2 6 6-2 4z', undo: 'M4 9h10a5 5 0 0 1 0 10H9M4 9l4-4M4 9l4 4', hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V16h7v-2.100A6 6 0 0 0 12 3z', slow: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 8v4l3 2', star: 'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z', time: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6', leaf: 'M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8', fire: 'M12 21c-4 0-6-3-6-6 0-4 4-6 4-11 4 2 8 6 8 11 0 3-2 6-6 6z' };
  const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const STAR = c => `<svg viewBox="0 0 24 24" class="${c}"><path d="${P.star}"/></svg>`, stars = n => '★'.repeat(n || 0);
  Object.assign(P, { bomb: 'M11 21a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15 8l2-3 3 1M8 12a4 4 0 0 1 3-2', instant: 'M13 3L5 13h6l-1 8 8-11h-6z', rainbow: 'M3 18a9 9 0 0 1 18 0M6.500 18a5.500 5.500 0 0 1 11 0M10 18a2 2 0 0 1 4 0', zen: 'M12 20c-5 0-8-2-8-4 3-1 6 0 8 4zM12 20c5 0 8-2 8-4-3-1-6 0-8 4zM12 18c-3-4-3-9 0-14 3 5 3 10 0 14z', loose: 'M12 4v10M8 10l4 4 4-4M5 20h14M8 17h8' });
  let X = null, scr = 'home', run = null, raf = 0, sheetOpen = false, toastT = 0, page = -1, gal = { f: 'mine', n: 24 }, thumbs = [], hist = [];

  /* ---- thumbnails are drawn a few at a time so scrolling stays smooth ---- */
  const cache = new Map();
  function thumb(c) { const id = c.dataset.art; let s = cache.get(id); if (!s) { const a = SR.artOf(id); if (!a) return; s = SR.artCanvas(a, 2); cache.set(id, s); if (cache.size > 160) cache.delete(cache.keys().next().value); } c.width = c.height = s.width; c.getContext('2d').drawImage(s, 0, 0); }
  function drain() { const t0 = performance.now(); while (thumbs.length && performance.now() - t0 < 12) { const c = thumbs.shift(); if (c.isConnected) thumb(c); } if (thumbs.length) requestAnimationFrame(drain); }
  function paint(root) { const n = thumbs.length; thumbs.push(...root.querySelectorAll('canvas[data-art]')); if (!n) drain(); }
  const art = (id, cl = '') => `<canvas data-art="${id}" class="${cl}" role="img" aria-label="${esc(SR.nameOf(id))}"></canvas>`;

  /* ---- sheets and toast ---- */
  let back = null;
  function sheet(html, lock) { $('sheet').innerHTML = html; $('sheet').scrollTop = 0; $('ov').hidden = false; sheetOpen = true; $('ov').dataset.lock = lock ? 1 : ''; paint($('sheet')); const s = $('sheet'); s.style.animation = 'none'; s.offsetWidth; s.style.animation = ''; if (!back) back = document.activeElement; const b = s.querySelector('button'); b && b.focus({ preventScroll: true, focusVisible: false }); }
  function hide() { $('ov').hidden = true; sheetOpen = false; if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; }
  function toast(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 2600); }

  /* ---- screens ---- */
  const top = (h, sub = '') => `<div class="top"><button class="ic leave" data-a="leave" aria-label="${t('leave')}">${ic('back')}</button><button class="ic" data-a="settings" aria-label="${t('settings')}">${ic('gear')}</button><div>${h.trim() ? `<h1>${h}${sub ? `<small>${sub}</small>` : ''}</h1>` : ''}</div><button class="coin" data-a="nav:shop" aria-label="${N(SR.sv.coins)} ${t('coins')}">${N(SR.sv.coins)}</button></div>`;
  const key = (id, mode) => id + ({ hard: '!h', time: '!t', relax: '!r', zen: '!z', loose: '!s' }[mode] || '');
  const giftOpen = () => !SR.sv.tx['l:' + SR.day()];
  function claimable() { return ACH.some(a => a[1]() >= a[2] && !SR.sv.tx['ach:' + a[0]]) || TASKS().some(m => m.have >= m.goal && !SR.sv.tx[m.id]); }
  const bar = (a, b) => `<span class="bar"><b style="width:${Math.min(100, a / b * 100)}%"></b></span>`;
  const S = {
    home() {
      const sv = SR.sv, r = sv.run, id = r ? r.id : 'c' + sv.lv, no = SR.worldNo('c' + sv.lv), inW = (sv.lv - 1) % 5, days = SR.dailyIds(), dn = days.filter(d => sv.st[d]).length, dc = 'd' + SR.day(), wc = 'w' + SR.week();
      return top(' ') + `<div id="home" class="scr"><h1>${t('name')}</h1><button class="hero" data-a="play" aria-label="${t('play')}">${art(id)}</button>
      <div class="world"><div><span>${t('th')[no]}</span><span>${inW + 1}/5</span></div>${bar(inW + 1, 5)}</div>
      <button class="main" data-a="play">${t(r ? 'cont' : 'play')}<small>${lname(id, r && r.mode)} · ${SR.nameOf(id)}</small></button>
      <div class="tiles">
      <button class="tile" data-a="go:${dc}">${art(dc)}<span>${t('chal')}<small>${sv.st[dc] ? t('done') + ' ' + stars(sv.st[dc]) : t('open')}</small></span></button>
      <button class="tile" data-a="ten">${art(days[0])}<span>${t('ten')}<small>${dn}/10</small></span></button>
      <button class="tile" data-a="gift"><span class="sq">${ic('gift')}</span><span>${t('gift')}<small>${giftOpen() ? t('open') : t('claimed')}</small></span></button>
      <button class="tile" data-a="go:${wc}">${art(wc)}<span>${t('week')}<small>${sv.st[wc] ? t('done') + ' ' + stars(sv.st[wc]) : t('open')}</small></span></button>
      ${X.tiles()}<button class="tile" data-a="modes" style="grid-column:1/-1"><span class="sq">${ic('modes')}</span><span>${t('modes')}<small>${t('zen')} · ${t('loose')} · ${t('relax')} · ${t('time')} · ${t('hard')}</small></span></button></div></div>`;
    },
    levels() {
      const sv = SR.sv; if (page < 0) page = Math.floor((sv.lv - 1) / 20); let h = '';
      for (let n = page * 20 + 1; n <= page * 20 + 20; n++) { const id = 'c' + n; if ((n - 1) % 5 === 0) h += (n > page * 20 + 1 ? '</div>' : '') + `<h2>${t('th')[SR.worldNo(id)]}</h2><div class="grid">`; h += n <= sv.max ? `<button class="card${n === sv.lv ? ' now' : ''}${n % 10 ? '' : ' boss'}" data-a="go:${id}">${art(id)}${n % 10 ? n : n + ' · ' + t('boss')}<em>${stars(sv.st[id])}</em></button>` : `<button class="card" disabled aria-label="${n}"><span class="lk">${ic('lock')}</span>${n}<em></em></button>`; }
      return top(t('levels'), `${stars(1)} ${N(sv.stats.stars)}`) + `<div class="scr"><div class="panel" tabindex="0"><form class="row" data-f="jump"><input id="jump" type="number" min="1" max="${sv.max}" inputmode="numeric" placeholder="${t('search')}" aria-label="${t('search')}" style="flex:1"><button class="buy">${t('go')}</button><button type="button" class="buy" data-a="curpage">${t('cur')}</button></form>${h}</div><div class="two" style="margin-top:14px"><button class="alt" data-a="page:-1"${page ? '' : ' disabled'}>${t('prev')}</button><button class="alt" data-a="page:1"${(page + 1) * 20 >= sv.max + 20 ? ' disabled' : ''}>${t('nxt')}</button></div></div></div>`;
    },
    gallery() {
      const sv = SR.sv; let ids = [], more = false;
      if (gal.f === 'mine') ids = Object.keys(sv.done).filter(i => !i.includes('!')).sort((a, b) => sv.done[b] - sv.done[a]); else if (gal.f === 'fav') ids = Object.keys(sv.fav); else if (gal.f === 'made') ids = Object.keys(sv.mine).reverse(); else ids = Array.from({ length: gal.n }, (_, i) => 'k' + gal.f + '-' + (i + 1));
      if (gal.f === 'mine' || gal.f === 'fav' || gal.f === 'made') { ids = ids.filter(i => SR.artOf(i)); more = ids.length > gal.n; ids = ids.slice(0, gal.n); } else more = true;
      const ch = (f, n) => `<button class="${String(gal.f) === String(f) ? 'on' : ''}" data-a="gal:${f}">${n}</button>`;
      return top(t('gallery'), N(sv.stats.levels) + ' ' + t('done').toLowerCase()) + `<div class="scr"><div class="panel" tabindex="0"><div class="chips">${ch('mine', t('mine'))}${ch('fav', t('favs'))}${ch('made', t('madeF'))}${SR.KINDS.map((k, i) => ch(i, t('c_' + k))).join('')}</div>${ids.length ? `<div class="grid">${ids.map(i => `<button class="card" data-a="pic:${i}">${art(i)}${i[0] === 'k' ? i.split('-')[1] : i[0] === 'p' ? esc(SR.nameOf(i)) : lname(i)}<em>${stars(sv.st[i])}</em></button>`).join('')}</div>` : `<p>${t('empty')}</p>`}${more ? `<button class="alt" style="margin-top:14px" data-a="moregal">${t('loadmore')}</button>` : ''}</div></div>`;
    },
    awards() {
      const li = (id, icon, name, sub, a, b, coins) => { const got = SR.sv.tx[id], can = a >= b && !got; return `<div class="li"><span class="sq">${ic(icon)}</span><div><b>${name}</b><span>${sub}${N(Math.min(a, b))}/${N(b)}</span>${bar(a, b)}</div><button class="buy" data-a="claim:${id}"${can ? '' : ' disabled'}>${got ? t('claimed') : '+' + coins}</button></div>`; };
      const T = TASKS();
      return top(t('awards')) + `<div class="scr"><div class="panel" tabindex="0"><h2>${t('dm')}</h2>${T.filter(m => m.id[2] === 'd').map(m => li(m.id, 'fire', t('m_' + m.k, m.goal), '', m.have, m.goal, m.coins)).join('')}<h2>${t('wm')}</h2>${T.filter(m => m.id[2] === 'w').map(m => li(m.id, 'star', t('m_' + m.k, m.goal), '', m.have, m.goal, m.coins)).join('')}<h2>${t('ach')}</h2>${ACH.map(a => li('ach:' + a[0], a[4], t('a')[a[0]], t('s_' + a[5]) + ': ', a[1](), a[2], a[3])).join('')}</div></div>`;
    },
    shop() {
      const sv = SR.sv;
      return top(t('shop')) + `<div class="scr"><div class="panel" tabindex="0"><h2>${t('upT')}</h2>${SR.UPS.map((u, i) => { const l = sv.up[i], c = u[1] * (l + 1), f = l >= u[0]; return `<div class="li"><span class="sq">${ic(['cap', 'slow', 'star'][i])}</span><div><b>${t('up' + i)} ${l}/${u[0]}</b><span>${t('up' + i + 'D')}</span>${bar(l, u[0])}</div><button class="buy" data-a="up:${i}"${f || sv.coins < c ? ' disabled' : ''}>${f ? t('full') : N(c)}</button></div>`; }).join('')}${X.shop()}<h2>${t('boT')}</h2>${SR.BOOST.map(([k, c]) => `<div class="li"><span class="sq">${ic(k)}</span><div><b>${t(k)} · ${N(sv.b[k])}</b><span>${t(k + 'D')}</span></div><button class="buy" data-a="buy:${k}"${sv.coins < c ? ' disabled' : ''}>${c}</button></div>`).join('')}</div></div>`;
    }
  };
  const lname = (id, mode) => (id[0] === 'c' ? t('level') + ' ' + id.slice(1) : id[0] === 'd' ? t('chal') : id[0] === 'w' ? t('week') : id[0] === 'p' ? t('c_made') : id[0] === 'e' ? t('fest')[SR.FEST[+id.slice(1).split('-')[0]].k] + ' ' + (+id.split('-')[2] + 1) : id[0] === 'k' ? t('c_' + SR.KINDS[+id.slice(1).split('-')[0]]) + ' ' + id.split('-')[1] : t('ten').replace(/^\S+\s/, m => SR.sv.set.lang === 'hi' ? m : m)) + (mode ? ' · ' + t(mode) : '');
  function show(name) {
    if (scr === 'play' && name !== 'play') stopRun(); scr = name; const pl = name === 'play'; $('menu').hidden = pl; $('play').hidden = !pl; if (pl) return;
    $('body').innerHTML = S[name](); paint($('body')); const on = document.querySelector('.chips .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60; $('nav').innerHTML = ['home', 'levels', 'gallery', 'awards', 'shop'].map(k => `<button data-a="nav:${k}" class="${k === name ? 'on' : ''}"${k === name ? ' aria-current="page"' : ''}>${ic(k)}${t(k)}${(k === 'awards' && claimable()) || (k === 'home' && name !== 'home' && X.dot()) ? '<i></i>' : ''}</button>`).join('');
    backdrop(SR.worldNo('c' + SR.sv.lv));
  }
  let bgKey = ''; function backdrop(no, calm) { const k = no + '/' + (calm ? 1 : 0) + innerWidth + '/' + innerHeight; if (k === bgKey) return; bgKey = k; const w = SR.scene($('bg'), no); if (calm) { const c = $('bg'), q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); const g = q.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, SR.tint(w.b, 1.25)); g.addColorStop(1, SR.tint(w.b, .82)); q.globalAlpha = .84; q.fillStyle = g; q.fillRect(0, 0, c.width, c.height); q.globalAlpha = 1; } document.body.style.background = w.b; }
  const refresh = () => { document.documentElement.lang = SR.sv.set.lang; document.title = t('name'); document.body.classList.toggle('calm', SR.calm()); if (scr !== 'play') { const p = document.querySelector('.panel'), y = p ? p.scrollTop : 0; show(scr); const q = document.querySelector('.panel'); if (q) q.scrollTop = y; } else hud(); };

  /* ---- achievements and tasks ---- */
  const st = k => () => SR.sv.stats[k];
  const ACH = [['first', st('levels'), 1, 20, 'star', 'levels'], ['beg', st('sand'), 40000, 40, 'box', 'sand'], ['mas', st('sand'), 1000000, 250, 'box', 'sand'], ['col', st('boxes'), 500, 100, 'filter', 'boxes'], ['per', st('perfect'), 20, 100, 'star', 'perfect'], ['nob', st('noboost'), 25, 120, 'fire', 'noboost'], ['day', st('daily'), 7, 120, 'time', 'daily'], ['gol', st('gold'), 100, 80, 'star', 'gold'], ['ran', st('rangoli'), 10, 80, 'leaf', 'rangoli'], ['man', st('mandala'), 10, 80, 'more', 'mandala'], ['h1', st('levels'), 100, 300, 'awards', 'levels'], ['h5', st('levels'), 500, 1000, 'awards', 'levels'], ['h10', st('levels'), 1000, 2000, 'awards', 'levels'], ['s7', st('login'), 7, 100, 'gift', 'login'], ['s30', st('login'), 30, 400, 'gift', 'login'], ['gal', () => Object.keys(SR.sv.cats).length, 12, 150, 'gallery', 'cats'], ['com', st('combo5'), 10, 100, 'fire', 'combo5'], ['bel', st('lowbelt'), 25, 120, 'cap', 'lowbelt']];
  function TASKS() {
    const d = SR.day(), w = SR.week(), D = SR.sv.per['d' + d] || {}, W = SR.sv.per['w' + w] || {}, pool = [['levels', 3, 30], ['sand', 20000, 30], ['noboost', 2, 35], ['stars', 6, 30], ['boxes', 80, 30], ['daily', 1, 40], ['gold', 15, 30]];
    const mk = (p, k, o, tag, m) => ({ id: 't:' + tag + p + ':' + k[0], k: k[0], goal: k[1] * m, coins: k[2] * (m > 1 ? 3 : 1), have: o[k[0]] || 0 });
    return [0, 1, 2].map(i => mk(d, pool[(d * 3 + i) % 7], D, 'd', 1)).concat([0, 1, 2].map(i => mk(w, pool[(w * 2 + i * 2) % 7], W, 'w', 5)));
  }
  const GIFTS = [[30], [0, { hint: 2 }], [50], [0, { undo: 2 }], [70], [0, { clear: 1, filter: 1 }], [150, { magnet: 1 }]];
  const giftTxt = g => [g[0] ? g[0] + ' ' + t('coins') : '', ...Object.keys(g[1] || {}).map(k => t(k) + ' ×' + g[1][k])].filter(Boolean).join('<br>');

  /* ---- a run: one level being played ---- */
  function begin(id, mode, saved) {
    toast(t('making')); setTimeout(() => {
      let lv, s = null;
      if (saved) { if (saved.lv) SR.remember(id, saved.lv); if (saved.v === SR.VERSION) { lv = SR.levelOf(id, mode); s = SR.thaw(saved.s); } }
      lv = lv || SR.levelOf(id, mode); if (!lv) { SR.sv.run = null; toast(t('need')); return show('home'); }
      if (s && !SR.balanced(s, lv.pal.length)) s = null; const fair = /^d\d+$/.test(id);
      s = s || SR.create(lv, fair ? 0 : SR.sv.up[0] * 32, fair ? 0 : SR.sv.up[1], mode === 'relax' ? 1 : 0, mode === 'time' ? Math.floor(lv.sol.ticks * 1.25) + 2400 : 0);
      run = { id, mode: mode || '', lv, s, key: key(id, mode), freed: saved ? saved.freed : 0, rank: fair && !mode && (!saved || !s.tick || !!saved.log), log: saved && saved.log || [], world: SR.worldNo(id), acc: 0, last: 0, tick0: s.tick, down: null };
      hist = []; $('toast').hidden = true; show('play'); hud(); backdrop(SR.worldNo(id), 1); V.setGame(lv, s, SR.worldNo(id), i => (SR.sv.gold[id] || '')[i] === '1'); tip(); checkpoint(); if (s.over === 2) jam(); go(); if (!s.tick) SR.host.started(id, mode); const n = +(/^c(\d+)$/.exec(id) || [])[1], w = n && !mode ? X.chapter(n) : -1; if (w >= 0) X.showChapter(w, 'hide');
    }, 30);
  }
  function checkpoint() { if (!run) return; const o = run.s.over; SR.sv.run = o === 1 || o === 3 ? null : { v: SR.VERSION, id: run.id, mode: run.mode, freed: run.freed, log: run.rank ? run.log : undefined, s: SR.freeze(run.s), lv: run.id[0] === 's' ? Object.assign({}, run.lv, { sol: { ticks: run.lv.sol.ticks, acts: [] } }) : undefined }; SR.save(); }
  function stopRun() { checkpoint(); run = null; cancelAnimationFrame(raf); raf = 0; }
  function hud() {
    if (!run) return; $('pv').setAttribute('aria-label', t('pause')); $('pv').innerHTML = ic('pause'); $('lvn').innerHTML = lname(run.id, run.mode) + `<small id="sub"></small>`; subline(); $('pc').textContent = N(SR.sv.coins); $('pc').setAttribute('aria-label', N(SR.sv.coins) + ' ' + t('coins')); tray();
  }
  const clock = k => { const s = Math.max(0, Math.ceil(k / 60)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function subline() { const e = $('sub'); if (e) e.textContent = run.s.limit ? clock(run.s.limit - run.s.tick) : SR.nameOf(run.id) + (run.lv.zen ? '' : ' · ' + t(run.lv.boss ? 'boss' : 'e' + SR.grade(run.lv.score))); }
  const bbtn = (k, d) => { const n = SR.sv.b[k], c = SR.BOOST.find(b => b[0] === k)[1], s = run.s, left = k === 'filter' ? s.filt - s.tick : k === 'slow' ? s.slow - s.tick : 0; return `<button class="bo${left > 0 ? ' on' : ''}" data-a="boost:${k}">${ic(k)}<span>${left > 0 ? Math.ceil(left / 60) + 's' : t(k)}</span>${d ? `<small>${t(k + 'D')}</small>` : ''}<u class="${n ? '' : 'c'}" aria-label="${n ? n : c + ' ' + t('coins')}">${n || c}</u></button>`; };
  function tray() { $('tray').innerHTML = `<button class="bo" data-a="brush">${ic('brush')}<span>${t('brush' + SR.sv.set.brush)}</span></button>` + bbtn('undo') + bbtn('hint') + bbtn('clear') + `<button class="bo" data-a="tray">${ic('more')}<span>${t('more')}</span></button>`; }
  function tip() { const n = +(/^c(\d+)$/.exec(run.id) || [])[1], q = run.lv.q.flat(), sv = SR.sv; let k = ''; const w = [['t1', true], ['t2', run.lv.gold.length], ['t4', q.some(b => b.hid)], ['t7', q.some(b => b.lock)], ['t10', run.lv.hard.length], ['tbomb', run.lv.bombs.length], ['tice', run.lv.ice.length], ['tkey', run.lv.key >= 0], ['tlink', q.some(b => b.link)], ['tloose', run.lv.loose], ['tboss', run.lv.boss], ['tau', q.some(b => b.au)]]; for (const [a, b] of w) if (b && !sv.tips[a]) { k = a; break; } $('tip').hidden = !k || run.s.acts > 0; if (k) { $('tip').textContent = t(k); run.tip = k; } }
  const BR = [2.1, 3.8, 5.6];
  function scratchAt(px, py) {
    const c = V.cellAt(px, py), u = Math.round(c[0] * 4) / 4, v = Math.round(c[1] * 4) / 4, at = run.s.tick, out = SR.scratch(run.s, u, v, BR[SR.sv.set.brush]); if (!out.length) return; if (run.rank && out.some(o => o[2] < 2)) { if (run.log.length < 30000) run.log.push([at, u * 4, v * 4, SR.sv.set.brush]); else run.rank = false; } V.scratched(out);
    let hit = 0; for (const [k, , kind] of out) { if (kind === 0) { hit = 1; const g = run.lv.gold.indexOf(k); if (g >= 0) gold(g, k); } else if (kind === 1) SR.sound('crack'); else if (kind === 2 && performance.now() - (run.full || 0) > 1200) { run.full = performance.now(); SR.buzz(25); V.say(t('funnel'), cv.clientWidth / 2, cv.clientHeight * .45, '#ffe37c', 22); } }
    if (hit) SR.sound('scratch'); if (run.tip && run.s.acts > 14) { SR.sv.tips[run.tip] = 1; run.tip = ''; $('tip').hidden = true; }
  }
  /* A golden grain pays once per level, however often the level is restarted. */
  function gold(i, k) { if (run.lv.zen) return; const sv = SR.sv; let m = sv.gold[run.id] || '0000000000'; if (m[i] === '1') return; sv.gold[run.id] = m.slice(0, i) + '1' + m.slice(i + 1); const n = 1 + sv.up[2]; sv.coins += n; SR.bump('gold'); V.coin(k, n); SR.sound('coin'); $('pc').textContent = N(sv.coins); SR.save(); }
  function remember() { hist.push(SR.freeze(run.s)); if (hist.length > 6) hist.shift(); }

  /* ---- one loop, fixed 1/60 s steps, stops whenever the game is not on screen ---- */
  let fc = 0;
  function go() { if (!raf && run) { run.last = 0; raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0; if (!run || scr !== 'play' || document.hidden) return; const r = run, t0 = performance.now();
    const gap = r.last ? now - r.last : 0; r.acc += r.last ? Math.min(.1, (now - r.last) / 1000) : 0; r.last = now;
    while (r.acc >= 1 / 60) {
      r.acc -= 1 / 60; const pre = r.s.over;
      if (!sheetOpen && !pre) { const ev = SR.step(r.s); if (ev.length) { V.events(ev); for (const e of ev) { if (e[0] === 'box') { SR.bump('boxes'); if (e[3] === 5) SR.bump('combo5'); SR.sound('box', e[3]); SR.buzz(15); } if (e[0] === 'win') win(); if (e[0] === 'jam') { checkpoint(); jam(); } if (e[0] === 'time') { checkpoint(); timeUp(); } if (e[0] === 'sweep') V.sweepFx(); if (e[0] === 'take') { const b = r.s.q[e[1]][0]; if (b) SR.sound('fill', b.n / b.need); } } } if (r.s.tick % 300 === 0) checkpoint(); SR.musicTick(r.s.tick, r.world); }
      if (!sheetOpen || pre === 1) V.tick(1 / 60);
    }
    V.draw(); V.cost(performance.now() - t0, gap);
    if (++fc % 12 === 0) { let c = 0; for (const q of r.s.q) for (const b of q) c += b.need - b.got; $('prog').firstChild.style.width = (1 - c / SR.N) * 100 + '%'; if (r.s.limit) subline(); if (r.s.filt > r.s.tick || r.s.slow > r.s.tick || r.trayOn) { tray(); r.trayOn = r.s.filt > r.s.tick || r.s.slow > r.s.tick; } }
    raf = requestAnimationFrame(frame);
  }

  /* ---- finish ---- */
  function win() {
    const r = run, s = r.s, sv = SR.sv, k = r.key, n = s.peak < .7 ? 3 : s.peak < .92 ? 2 : 1, relax = r.mode === 'relax', was = sv.st[k] || 0, first = !sv.done[k], score = SR.scoreOf(s), oldBest = sv.best[k] || 0;
    let coins = 0; const zen = r.mode === 'zen', base = zen ? 0 : relax ? 10 : SR.WIN[n - 1] + (r.lv.boss && !r.mode ? 100 : 0), extra = s.au * 5 + Math.min(20, s.best > 1 ? s.best * 3 : 0);
    if (SR.pay('w:' + k, base + extra)) coins = base + extra; for (let i = was + 1; i <= n; i++) if (was && SR.pay('w:' + k + ':' + i, 10)) coins += 10; if (!was) for (let i = 1; i <= n; i++) sv.tx['w:' + k + ':' + i] = 1;
    if (first && r.id === 'd' + SR.day() && SR.pay('dc:' + SR.day(), 60, { magnet: 1 })) coins += 60; if (first && r.id === 'w' + SR.week() && SR.pay('wc:' + SR.week(), 150, { box: 1, cap: 1 })) coins += 150;
    if (n > was) { sv.st[k] = n; SR.bump('stars', n - was); } sv.best[k] = Math.max(oldBest, score); sv.done[k] = Date.now(); if (k !== r.id && !sv.done[r.id]) sv.done[r.id] = Date.now();
    if (first) { SR.bump('levels'); SR.bump('sand', SR.N); if (n === 3) SR.bump('perfect'); if (!s.used) SR.bump('noboost'); if (s.peak < .65) SR.bump('lowbelt'); if (/^[dw]/.test(r.id)) SR.bump('daily'); if (sv.stats[r.lv.cat] !== undefined) SR.bump(r.lv.cat); sv.cats[r.lv.cat] = 1; }
    const c = +(/^c(\d+)$/.exec(k) || [])[1]; if (c) { if (c === sv.max) sv.max = c + 1; if (c === sv.lv || c + 1 === sv.max) sv.lv = Math.min(c + 1, sv.max); }
    if (first && !zen) sv.chest++; r.final = SR.scoreOf(s); const duel = sv.friend[r.id], beat = duel && !r.mode && score > duel; if (beat) { delete sv.friend[r.id]; if (SR.pay('fr:' + r.id, 20)) coins += 20; }
    sv.run = null; SR.save(); SR.host.finished(r.id, r.mode, score, s.tick / 60, n, s.used); SR.sound('win'); SR.buzz([30, 40, 60]); V.win(); $('pc').textContent = N(sv.coins);
    setTimeout(() => { if (run !== r) return; if (zen) return sheet(`<h2>${t('w1')}</h2>${art(r.id, 'pic')}<button class="main" data-a="next">${t('next')}</button><div class="two"><button class="alt" data-a="again">${t('again')}</button><button class="alt" data-a="nav:home">${t('home')}</button></div>`, 1); sheet(`<h2>${t('w' + n)}</h2>${beat ? `<p><b>${t('beat')} +20</b></p>` : ''}<div class="stars">${[1, 2, 3].map(i => STAR(i <= n ? 'y' : '')).join('')}</div>${art(r.id, 'pic')}<b>${coins ? '+' + N(coins) + ' ' + t('coins') : t('old')}</b><div class="facts"><div>${t('score')}<b>${N(score)}</b></div><div>${t('best')}<b>${N(sv.best[k])}</b></div><div>${t('beltMax')}<b>${Math.round(s.peak * 100)}%</b></div>${s.limit ? `<div>${t('timeT')}<b>${clock(s.tick)}</b></div>` : `<div>${t('combo')}<b>×${Math.max(1, s.best)}</b></div>`}</div>${n < 3 ? `<p>${t('star3')}</p>` : ''}${SR.canRank(r) ? SR.rankLine(r) : ''}<button class="main" data-a="next">${t('next')}</button><div class="two"><button class="alt" data-a="again">${t('again')}</button><button class="alt" data-a="nav:home">${t('home')}</button></div>${WEB && /^[cdkwae]/.test(r.id) && !r.mode ? `<button class="alt" data-a="friend:${r.id}">${t('friend')}</button>` : ''}<button class="alt" data-a="pic:${r.id}">${t('view')}</button>`, 1); }, 1700);
    const nx = nextOf(r.id); if (nx && !r.mode) setTimeout(() => { try { SR.levelOf(nx); } catch (e) {} }, 600);
  }
  function nextOf(id) { let m; if ((m = /^c(\d+)$/.exec(id))) return 'c' + (+m[1] + 1); if ((m = /^k(\d+)-(\d+)$/.exec(id))) return 'k' + m[1] + '-' + (+m[2] + 1); if ((m = /^(e\d+-\d+)-(\d)$/.exec(id))) return +m[2] < 9 ? m[1] + '-' + (+m[2] + 1) : null; const d = SR.dailyIds(), i = d.indexOf(id); return i >= 0 && i < 9 ? d[i + 1] : null; }
  function jam() { SR.sound('lose'); SR.buzz(90); sheet(`<h2>${t('jam')}</h2><p>${t('jamD')}</p>${run.freed ? '' : `<button class="main" data-a="free">${t('free')}</button>`}<div class="trays">${['clear', 'shuffle', 'box', 'rainbow', 'cap', 'undo'].map(k => bbtn(k)).join('')}</div><div class="two"><button class="alt" data-a="again">${t('again')}</button><button class="alt" data-a="nav:home">${t('home')}</button></div>`, 1); }
  function timeUp() { SR.sound('lose'); sheet(`<h2>${t('timeUp')}</h2><p>${t('timeUpD')}</p><button class="main" data-a="again">${t('again')}</button><button class="alt" data-a="nav:home">${t('home')}</button>`, 1); }

  /* ---- boosters: apply first, charge only if it did something ---- */
  function boost(k) {
    const r = run, s = r && r.s; if (!s || s.over === 1 || s.over === 3 || s.zen) return; const sv = SR.sv, cost = SR.BOOST.find(b => b[0] === k)[1], nc = r.lv.pal.length;
    if (!sv.b[k] && sv.coins < cost) { SR.sound('no'); return toast(t('poor')); }
    const pre = SR.freeze(s), jammed = s.over === 2; if (jammed && ['hint', 'filter', 'slow', 'hammer', 'magnet', 'bomb', 'instant'].includes(k)) return; if (jammed) s.over = 0; let ok = false;
    if (k === 'clear') { ok = SR.sweep(s) > 0; if (ok) V.sweepFx(); }
    if (k === 'filter' && s.filt <= s.tick) { s.filt = s.tick + 600; ok = true; }
    if (k === 'slow' && s.slow <= s.tick) { s.slow = s.tick + 900; ok = true; }
    if (k === 'shuffle') ok = SR.reorder(s, nc) > 0;
    if (k === 'magnet') { const o = SR.magnet(s); ok = o.length > 0; if (ok) V.magnetFx(o); }
    if (k === 'box') ok = SR.extraBox(s, nc) > 0;
    if (k === 'cap') { s.cap += 240; ok = true; }
    if (k === 'hammer') { ok = SR.hammer(s) > 0; if (ok) V.rebuild(); }
    if (k === 'bomb') { const o = SR.colourBomb(s); ok = o.length > 0; if (ok) { V.scratched(o); for (const [c] of o) { const g = r.lv.gold.indexOf(c); if (g >= 0) gold(g, c); } SR.sound('boom'); } }
    if (k === 'instant') ok = SR.instantFill(s) > 0;
    if (k === 'rainbow') ok = SR.rainbow(s) > 0;
    if (k === 'hint') { const c = SR.choose(s, SR.rng(s.tick), 3.8, 60); ok = c >= 0; if (ok) V.hint(c); }
    if (k === 'undo') { let h = hist.pop(); while (h && h.acts === s.acts && hist.length) h = hist.pop(); if (h && h.acts !== s.acts) { const o = SR.thaw(h); o.used = s.used; if (o.limit) o.limit = Math.max(o.tick + 60, o.limit - (s.tick - o.tick)); o.over = 0; r.s = o; V.setState(o); ok = true; } }
    if (!ok) { if (jammed) s.over = 2; SR.sound('no'); return toast(t('nouse')); }
    if (k !== 'hint') { r.rank = false; r.log = []; }
    if (k !== 'undo' && k !== 'hint') { hist.push(pre); if (hist.length > 6) hist.shift(); r.s.used++; }
    if (sv.b[k]) sv.b[k]--; else SR.spend(cost); r.s.stuck = 0; SR.sound('boost'); if (sheetOpen) hide(); hud(); checkpoint(); go();
  }

  /* ---- actions ---- */
  const volume = k => `<label class="set"><span>${t({ master: 'vMaster', music: 'vMusic', sfx: 'vSfx', asmr: 'vAsmr' }[k])}</span><input type="range" min="0" max="1" step="0.05" data-s="${k}" value="${SR.sv.set[k]}"></label>`, check = (k, l) => `<label class="set"><span>${t(l)}</span><input type="checkbox" data-s="${k}"${SR.sv.set[k] ? ' checked' : ''}></label>`;
  const A = {
    nav(k) { hide(); page = -1; show(k); }, settings() {
      const s = SR.sv.set; sheet(`<h2>${t('settings')}</h2><label class="set"><span>${t('lang')}</span><select data-s="lang">${Object.keys(SR.LANGS).map(k => `<option value="${k}"${s.lang === k ? ' selected' : ''}>${SR.LANGS[k]}</option>`).join('')}</select></label>${['master', 'sfx', 'asmr', 'music'].map(volume).join('')}${check('vib', 'vib')}${check('sym', 'sym')}${check('motion', 'motion')}<label class="set"><span>${t('quality')}</span><select data-s="q">${['a', 0, 1, 2, 3].map(q => `<option value="${q}"${String(s.q) === String(q) ? ' selected' : ''}>${t('q' + q)}</option>`).join('')}</select></label><button class="main" data-a="hide">${t('close')}</button><button class="alt" data-a="how">${t('how')}</button><div class="two"><button class="alt" data-a="export">${t('exp')}</button><button class="alt" data-a="import">${t('imp')}</button></div><button class="alt" data-a="reset">${t('reset')}</button>`);
    }, hide() { hide(); if (run && run.s.over === 2) jam(); go(); }, how() { sheet(`<h2>${t('how')}</h2>${['t1', 't2', 't4', 't7', 't10', 'tau', 'tbomb', 'tice', 'tkey', 'tlink', 'tloose', 'tboss'].map(k => `<p style="margin:10px 0">${t(k).replace(/^(नया|New): /, '')}</p>`).join('')}<button class="main" data-a="hide">${t('close')}</button>`); },
    async export() { const s = SR.exportSave(); try { await navigator.clipboard.writeText(s); toast(t('copied')); } catch (e) { sheet(`<h2>${t('exp')}</h2><textarea rows="6" readonly>${s}</textarea><button class="main" data-a="hide">${t('close')}</button>`); } },
    import() { sheet(`<h2>${t('imp')}</h2><textarea id="impT" rows="5" placeholder="${t('impH')}" aria-label="${t('impH')}"></textarea><button class="main" data-a="doimport">${t('imp')}</button><button class="alt" data-a="hide">${t('close')}</button>`); },
    doimport() { if (SR.importSave($('impT').value)) { run = null; hide(); scr = 'home'; refresh(); show('home'); } else toast(t('impBad')); },
    reset() { sheet(`<h2>${t('reset')}</h2><p>${t('resetQ')}</p><button class="main" data-a="hide">${t('no')}</button><button class="alt" data-a="doreset">${t('yes')}</button>`); }, doreset() { run = null; SR.resetSave(); hide(); scr = 'home'; show('home'); },
    play() { const r = SR.sv.run; r ? begin(r.id, r.mode, r) : begin('c' + SR.sv.lv); },
    go(id) { const r = SR.sv.run, m = /^c(\d+)$/.exec(id); if (m && +m[1] > SR.sv.max) return toast(t('need')); if (r && r.id === id && !r.mode) return begin(id, '', r); if (m) SR.sv.lv = +m[1]; hide(); begin(id); },
    mode(a) { const [k, id] = a.split('/'); hide(); const r = SR.sv.run; begin(id, k, r && r.id === id && r.mode === k ? r : null); },
    ten() { const d = SR.dailyIds(); sheet(`<h2>${t('ten')}</h2><div class="grid">${d.map(i => `<button class="card" data-a="go:${i}">${art(i)}${SR.nameOf(i)}<em>${stars(SR.sv.st[i])}</em></button>`).join('')}</div><button class="main" data-a="hide">${t('close')}</button>`); },
    modes() { const id = 'c' + SR.sv.lv, m = (k, i) => `<div class="li"><span class="sq">${ic(i)}</span><div><b>${t(k)}</b><span>${t(k + 'D')}</span></div><button class="buy" data-a="mode:${k}/${id}">${t('play')}</button></div>`; sheet(`<h2>${t('modes')}</h2><p>${lname(id)}</p>${m('zen', 'zen')}${m('loose', 'loose')}${m('relax', 'leaf')}${m('time', 'time')}${m('hard', 'fire')}<div class="li"><span class="sq">${ic('gallery')}</span><div><b>${t('cats')}</b><span>${t('catsD')}</span></div><button class="buy" data-a="catsgo">${t('go')}</button></div><button class="main" data-a="hide">${t('close')}</button>`); },
    catsgo() { hide(); gal = { f: 0, n: 24 }; show('gallery'); },
    gift() { const c = SR.sv.stats.login % 7, o = giftOpen(); sheet(`<h2>${t('gift')}</h2><div class="days">${GIFTS.map((g, i) => `<div class="${i < c || (!o && c === 0) ? 'ok' : i === c && o ? 'now' : ''}">${t('day')} ${i + 1}<br><b>${giftTxt(g)}</b></div>`).join('')}</div><button class="main" data-a="${o ? 'dogift' : 'hide'}">${t(o ? 'claim' : 'close')}</button>`); },
    dogift() { const g = GIFTS[SR.sv.stats.login % 7]; if (SR.pay('l:' + SR.day(), g[0], g[1])) { SR.bump('login'); SR.save(); SR.sound('coin'); } hide(); refresh(); },
    claim(id) { const a = ACH.find(q => 'ach:' + q[0] === id), m = TASKS().find(q => q.id === id); if (a && a[1]() >= a[2]) SR.pay(id, a[3]) && SR.sound('coin'); else if (m && m.have >= m.goal) SR.pay(id, m.coins) && SR.sound('coin'); SR.save(); refresh(); },
    page(d) { page = Math.max(0, page + +d); show('levels'); }, curpage() { page = -1; show('levels'); }, gal(f) { gal = { f, n: 24 }; show('gallery'); }, moregal() { gal.n += 24; refresh(); },
    up(i) { const l = SR.sv.up[i]; if (l < SR.UPS[i][0] && SR.spend(SR.UPS[i][1] * (l + 1))) { SR.sv.up[i]++; SR.sound('boost'); SR.save(); refresh(); } }, buy(k) { if (SR.spend(SR.BOOST.find(b => b[0] === k)[1])) { SR.sv.b[k]++; SR.sound('coin'); SR.save(); refresh(); } },
    pic(id) { const f = SR.sv.fav[id], own = SR.sv.done[id]; sheet(`<h2>${SR.nameOf(id)}</h2><p>${id[0] === 'k' ? '' : lname(id)} ${stars(SR.sv.st[id])}${own > 1 ? ' · ' + new Date(own).toLocaleDateString(SR.sv.set.lang === 'hi' ? 'hi-IN' : 'en-IN') : ''}</p>${art(id, 'big')}<button class="main" data-a="go:${id}">${t(own ? 'again' : 'play')}</button>${id[0] === 'p' ? `<button class="alt" data-a="askdel:${id}">${t('del')}</button>` : ''}<div class="two"><button class="alt" data-a="fav:${id}" aria-pressed="${!!f}">${f ? '♥' : '♡'} ${t('fav')}</button>${WEB ? `<button class="alt" data-a="save:${id}">${t('save')}</button>` : `<button class="alt" data-a="after">${t('close')}</button>`}</div>${WEB ? `<div class="two">${navigator.share ? `<button class="alt" data-a="share:${id}">${t('share')}</button>` : ''}<button class="alt" data-a="after">${t('close')}</button></div>` : ''}`); const c = $('sheet').querySelector('.big'), b = SR.artCanvas(SR.artOf(id), 6); thumbs = thumbs.filter(q => q !== c); c.removeAttribute('data-art'); c.width = c.height = 528; c.getContext('2d').drawImage(b, 0, 0); },
    after() { hide(); if (run && run.s.over === 1) show('home'); },
    fav(id) { if (SR.sv.fav[id]) delete SR.sv.fav[id]; else SR.sv.fav[id] = 1; SR.save(); if (scr !== 'play') refresh(); A.pic(id); },
    save(id) { file(id).then(f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); }, share(id) { file(id).then(f => navigator.share(navigator.canShare && navigator.canShare({ files: [f] }) ? { files: [f], title: t('name') } : { title: t('name'), url: SR.host.url })).catch(() => {}); },
    pause() { if (run && !run.s.over) { checkpoint(); sheet(`<h2>${t('pause')}</h2><p>${lname(run.id, run.mode)} · ${SR.nameOf(run.id)}</p><button class="main" data-a="hide">${t('resume')}</button><button class="alt" data-a="settings">${t('settings')}</button><button class="alt" data-a="askre">${t('restart')}</button><button class="alt" data-a="nav:home">${t('home')}</button>`); } },
    askre() { sheet(`<h2>${t('restart')}</h2><p>${t('restartQ')}</p><button class="main" data-a="hide">${t('resume')}</button><button class="alt" data-a="again">${t('restart')}</button>`); },
    again() { const r = run; hide(); if (r) { run = null; SR.sv.run = null; begin(r.id, r.mode); } }, next() { const n = nextOf(run.id), m = run.mode; hide(); run = null; n ? begin(m && n[0] === 'c' ? 'c' + SR.sv.lv : n, m && n[0] === 'c' && +n.slice(1) > SR.sv.max ? '' : m) : show('home'); },
    free() { if (run && run.s.over === 2 && !run.freed) { run.freed = 1; run.rank = false; run.log = []; run.s.used++; run.s.over = 0; SR.sweepAll(run.s); V.sweepFx(); hide(); checkpoint(); go(); } },
    brush() { SR.sv.set.brush = (SR.sv.set.brush + 1) % 3; SR.save(); tray(); }, tray() { sheet(`<h2>${t('more')}</h2><p class="row" style="justify-content:center"><span class="coin">${N(SR.sv.coins)}</span></p><div class="trays">${['filter', 'shuffle', 'magnet', 'box', 'cap', 'hammer', 'slow', 'bomb', 'instant', 'rainbow'].map(k => bbtn(k, 1)).join('')}</div><button class="main" data-a="hide">${t('resume')}</button>`); }, boost,
    leave() { SR.host.leave(); }
  };
  const file = id => new Promise(ok => { const c = document.createElement('canvas'); c.width = c.height = 1080; const x = c.getContext('2d'); x.fillStyle = '#ffc02b'; x.fillRect(0, 0, 1080, 1080); x.drawImage(SR.artCanvas(SR.artOf(id), 8), 40, 40, 1000, 1000); c.toBlob(b => ok(new File([b], 'sand-rangoli-' + id + '.png', { type: 'image/png' })), 'image/png'); });
  const U = { $, t, N, ic, art, esc, sheet, hide, toast, show, refresh, begin, stars, V, WEB, lname, cache, run: () => run, gal: f => { gal = { f, n: 24 }; show('gallery'); } };
  X = SR.extra(U); Object.assign(A, X.A, SR.online(U));
  let busy = 0, busyB = null;
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); SR.wake(); if (!b || b.disabled) { if (e.target === $('ov') && !$('ov').dataset.lock) A.hide(); return; } const n = performance.now(); if (b === busyB && n - busy < 60) return; busy = n; busyB = b; const s = b.dataset.a, i = s.indexOf(':'); SR.sound('tap'); A[i < 0 ? s : s.slice(0, i)](i < 0 ? undefined : s.slice(i + 1)); });
  document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.f === 'jump') { const n = Math.floor(+$('jump').value); if (n >= 1 && n <= SR.sv.max) A.go('c' + n); else toast(t('need')); } });
  document.addEventListener('input', e => { const k = e.target.dataset.s; if (!k) return; const s = SR.sv.set; s[k] = e.target.type === 'checkbox' ? +e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value; SR.save(); if (k === 'lang') { refresh(); A.settings(); } if (k === 'motion') refresh(); if (k === 'q' && run) V.setGame(run.lv, run.s, SR.worldNo(run.id), i => (SR.sv.gold[run.id] || '')[i] === '1'); if (e.target.type === 'range') SR.sound(k === 'asmr' ? 'scratch' : 'coin'); });

  /* ---- pointer: one finger at a time, gaps filled in between samples ---- */
  const cv = $('cv'), xy = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.clientWidth / b.width, (e.clientY - b.top) * cv.clientHeight / b.height]; };
  cv.addEventListener('pointerdown', e => { if (!run || run.down !== null || run.s.over || sheetOpen || e.button > 0) return; e.preventDefault(); SR.wake(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} run.down = e.pointerId; remember(); run.p = xy(e); V.cursor(run.p[0], run.p[1], BR[SR.sv.set.brush]); scratchAt(...run.p); });
  cv.addEventListener('pointermove', e => { if (!run || run.down !== e.pointerId || run.s.over || sheetOpen) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const v of l.length ? l : [e]) { const p = xy(v), a = run.p, n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / (cv.clientWidth / 110))); for (let i = 1; i <= n; i++) scratchAt(a[0] + (p[0] - a[0]) * i / n, a[1] + (p[1] - a[1]) * i / n); run.p = p; } V.cursor(run.p[0], run.p[1], BR[SR.sv.set.brush]); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(k, e => { if (run && run.down === e.pointerId) { run.down = null; V.cursor(null); if (hist.length && hist[hist.length - 1].acts === run.s.acts) hist.pop(); checkpoint(); } });
  /* keyboard: arrows move, space scratches, B changes the brush, Escape pauses or closes */
  let kc = [44, 44];
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (sheetOpen) { if (!$('ov').dataset.lock) A.hide(); } else if (run) A.pause(); return; } if (sheetOpen && e.key === 'Tab') { const f = [...$('sheet').querySelectorAll('button:not(:disabled),input,select,textarea')], i = f.indexOf(document.activeElement); if (f.length && ((e.shiftKey && i <= 0) || (!e.shiftKey && i === f.length - 1))) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; } if (document.activeElement !== cv || !run || sheetOpen || run.s.over) return; const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]; if (d) kc = [Math.max(0, Math.min(87, kc[0] + d[0])), Math.max(0, Math.min(87, kc[1] + d[1]))]; else if (e.key === 'b' || e.key === 'B') return A.brush(); else if (e.key !== ' ') return; e.preventDefault(); const o = V.cellAt(0, 0), q = V.cellAt(1, 1), px = (kc[0] + .5 - o[0]) / (q[0] - o[0]), py = (kc[1] + .5 - o[1]) / (q[1] - o[1]); V.cursor(px, py, BR[SR.sv.set.brush]); if (e.key === ' ') { if (!e.repeat) remember(); scratchAt(px, py); } });

  /* ---- lifecycle ---- */
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (run) checkpoint(); else SR.save(); cancelAnimationFrame(raf); raf = 0; SR.hushAudio(); } else { if (scr === 'home') refresh(); go(); } });
  addEventListener('pagehide', () => { if (run) checkpoint(); });
  /* called by the page when another tab has saved newer progress */
  SR.reload = () => { run = null; cancelAnimationFrame(raf); raf = 0; SR.load(); hide(); scr = 'home'; refresh(); toast(t('other')); };
  let rz = 0; const resized = () => { clearTimeout(rz); rz = setTimeout(() => { if (run) V.layout(); backdrop(run ? SR.worldNo(run.id) : SR.worldNo('c' + SR.sv.lv), !!run); }, 90); }; new ResizeObserver(resized).observe($('stage')); addEventListener('resize', resized);
  SR.load(); V.init(cv); refresh();
  if (document.fonts && document.fonts.load) document.fonts.load('800 20px "Baloo 2"', 'रa').catch(() => {});
  X.route(); SR.route = () => { if (!run) X.route(); };
  SR.ui = { show, begin, A, X, boost, get run() { return run; }, get scr() { return scr; }, checkpoint };
})(globalThis.SR);
