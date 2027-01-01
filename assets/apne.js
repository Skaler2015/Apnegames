/* Apne Games shared API. Every game saves progress and results only through window.Apne.
   Guests: everything stays in this browser. Signed in: the same data is also kept in the account. */
(() => {
  'use strict';
  const page = window.APNE || {}, mem = {};
  const raw = {
    get(k) { try { return localStorage.getItem('apne.' + k); } catch { return mem[k] ?? null; } },
    set(k, v) { mem[k] = v; try { v === null ? localStorage.removeItem('apne.' + k) : localStorage.setItem('apne.' + k, v); return true; } catch { return false; } },
    keys() { try { return Object.keys(localStorage).filter(k => k.startsWith('apne.')).map(k => k.slice(5)); } catch { return Object.keys(mem).filter(k => mem[k] !== null); } }
  };
  const get = (k, d) => { try { return JSON.parse(raw.get(k)) ?? d; } catch { return d; } };
  const set = (k, v) => raw.set(k, v === null ? null : JSON.stringify(v));
  const newId = () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijklmnopqrstuvwxyz012345'[x & 31]).join(''); };
  const online = () => navigator.onLine !== false;

  /* ---------- account sync ---------- */
  let csrf = null, signedIn = false, timer = 0, pushing = false, opened = null;
  const api = async (what, body, keepalive = false) => {
    const r = await fetch('/api/' + what, body ? { method: 'POST', credentials: 'same-origin', keepalive, headers: { 'Content-Type': 'application/json', 'X-Apne': '1', 'X-CSRF': csrf || '' }, body: JSON.stringify(body) } : { credentials: 'same-origin', cache: 'no-store' });
    const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.error), { code: j.code, status: r.status }); return j;
  };
  const allSaves = () => Object.fromEntries(raw.keys().filter(k => k.startsWith('save.')).map(k => [k.slice(5), get(k, null)]).filter(x => x[1]));
  const wipe = (all = true) => { if (all) raw.set('hist', null); for (const k of raw.keys()) if (/^(save\.|stats$|daily$|dailies$|queue$|dirty$|mergeId$)/.test(k)) raw.set(k, null); };
  const adopt = d => { /* the account copy replaces the local one, except for things not sent yet */
    const dirty = get('dirty', []);
    set('stats', d.stats); set('daily', { ...d.daily });
    const more = {}, old = get('dailies', {}); for (const k of ['nonogram', 'solitaire']) more[k] = { ...Object.fromEntries(Object.entries(old[k] || {}).filter(x => x[1].g)), ...d.dailies?.[k] }; set('dailies', more);
    for (const k of raw.keys()) if (k.startsWith('save.') && !dirty.includes(k.slice(5)) && k.slice(5) !== opened && !d.saves[k.slice(5)]) raw.set(k, null);
    for (const [g, s] of Object.entries(d.saves)) { if (g === opened || dirty.includes(g)) continue; if (s.at >= (get('save.' + g, null)?.at || 0)) set('save.' + g, s); }
  };
  const push = async (keepalive = false) => {
    clearTimeout(timer); timer = 0; if (!signedIn) return; if (pushing) return later(1500);
    const events = get('queue', []).slice(0, 100), dirty = get('dirty', []), daily = Object.fromEntries(Object.entries(get('daily', {})).filter(x => x[1].g)), more = {}; for (const [k, v] of Object.entries(get('dailies', {}))) { const l = Object.entries(v).filter(x => x[1].g).slice(0, 40); if (l.length) more[k] = Object.fromEntries(l); }
    if (!events.length && !dirty.length && !Object.keys(daily).length && !Object.keys(more).length) return;
    const sent = {}; for (const g of dirty) sent[g] = get('save.' + g, { at: Date.now(), data: null });
    pushing = true;
    try {
      const body = { events, saves: sent, daily, dailies: more };
      const res = await api('push', body, keepalive && JSON.stringify(body).length < 60000);
      const ids = new Set(events.map(x => x.id)); set('queue', get('queue', []).filter(x => !ids.has(x.id)));
      set('dirty', get('dirty', []).filter(g => (get('save.' + g, null)?.at || 0) > (sent[g]?.at || 0)));
      const dd = get('daily', {}); for (const k of Object.keys(daily)) if (dd[k]) delete dd[k].g; set('daily', dd);
      if (res.more) { const dm = get('dailies', {}); for (const k in more) for (const d in more[k]) if (dm[k]?.[d]) delete dm[k][d].g; set('dailies', dm); }
    } catch (e) { if (e.code === 'login') signedIn = false; else if (e.code === 'csrf') { try { csrf = (await api('me')).csrf; } catch {} } }
    pushing = false;
  };
  let due = 0; const later = (ms = 5000) => { const at = Date.now() + ms; if (!signedIn || timer && at >= due) return; clearTimeout(timer); due = at; timer = setTimeout(() => push(), ms); }; /* the sooner of two requests wins */
  const boot = async () => {
    const owner = get('owner', 'guest');
    if (!page.uid && owner === 'guest') return;
    if (!online()) { signedIn = owner !== 'guest'; return; }
    let me; try { me = await api('me'); } catch { signedIn = owner !== 'guest'; return; }
    if (!me.uid) { if (owner !== 'guest') { wipe(); set('owner', 'guest'); } return; }
    csrf = me.csrf; signedIn = true;
    try {
      if (owner === me.uid) { await push(); adopt(await api('pull', {})); }
      else {
        if (owner !== 'guest') wipe();
        const stats = get('stats', {}), saves = allSaves(), daily = get('daily', {}), dailies = get('dailies', {}); let d;
        if (owner === 'guest' && (Object.keys(stats).length || Object.keys(saves).length || Object.keys(daily).length || Object.keys(dailies).length)) {
          let id = get('mergeId', null); if (!id) set('mergeId', id = newId());
          d = await api('merge', { id, stats, saves, daily, dailies }); if (!d.skipped) setTimeout(() => Apne.toast('Your progress is now saved in your account.'), 600);
        } else d = await api('pull', {});
        wipe(false); set('owner', me.uid); adopt(d);
      }
    } catch (e) { if (owner !== me.uid) signedIn = false; }
  };

  /* ---------- sound ---------- */
  let ctx, sound = get('sound', true);
  const NOTES = { move: [[420, 0, .06]], draw: [[300, 0, .05]], deal: [[250, 0, .03], [330, .05, .03]], good: [[620, 0, .07], [830, .06, .1]], bad: [[170, 0, .12]], roll: [[240, 0, .04], [310, .06, .04], [260, .12, .04], [380, .19, .07]], take: [[520, 0, .05], [260, .05, .14]], lose: [[392, 0, .16], [330, .15, .16], [262, .3, .3]], reveal: [[392, 0, .3], [494, .12, .3], [587, .24, .3], [784, .36, .34], [988, .5, .5]], star: [[880, 0, .07], [1320, .06, .14]], row: [[587, 0, .06], [784, .05, .1]], heart: [[240, 0, .1], [160, .09, .22]], win: [[523, 0, .14], [659, .13, .14], [784, .26, .14], [1047, .39, .32]] };

  /* vibration: short patterns for the same events as the sounds */
  let buzz = get('buzz', true); const BUZZ = { reveal: [30, 50, 30, 50, 80], good: 12, take: 25, bad: [30, 40, 30], roll: 18, win: [40, 60, 40, 60, 90], lose: 60, star: 10, heart: [50, 40, 90] };
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  const blank = () => ({ played: 0, won: 0, bestScore: 0, bestTime: 0, time: 0 });
  const Apne = window.Apne = {
    /* saved games */
    load(game) { opened = game; return get('save.' + game, null)?.data?.s ?? null; },
    peek: game => get('save.' + game, null),
    get owner() { return get('owner', 'guest'); },
    save(game, state, meta = {}, wait) { /* wait: how long a big save that changes all the time may stay here before it is sent */
      const kept = set('save.' + game, { at: Date.now(), data: state === null ? null : { ...meta, s: state } });
      if (get('owner', 'guest') !== 'guest') { const d = get('dirty', []); if (!d.includes(game)) set('dirty', [...d, game]); later(wait); }
      return kept; /* false: the browser has no room left */
    },
    /* results */
    stats: game => get('stats', {})[game] || {},
    allStats: () => get('stats', {}),
    started(game, variant = '') { if (variant !== 'own') this._event({ t: 'start', game, variant }); if (online()) fetch('/api/play', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'X-Apne': '1' }, body: JSON.stringify({ game }) }).catch(() => {}); },
    finished(game, variant = '', { won = false, score = 0, seconds = 0, keepScore = false, proof } = {}) {
      if (variant === 'own') return { record: false }; /* puzzles made by players are not counted */
      const before = this.stats(game)[variant] || blank(), sec = Math.min(86400, Math.round(seconds)), pts = Math.round(score);
      this._event({ t: 'end', game, variant, won: !!won, score: pts, seconds: sec, keepScore, ...(proof ? { proof } : {}) });
      return { record: (won || keepScore) && pts > before.bestScore || won && (!before.bestTime || sec < before.bestTime) };
    },
    _event(ev) {
      const all = get('stats', {}), s = { ...blank(), ...(all[ev.game] ||= {})[ev.variant] };
      if (ev.t === 'start') s.played++;
      else {
        s.time += ev.seconds; if (ev.won) { s.won++; s.bestTime = s.bestTime ? Math.min(s.bestTime, ev.seconds) : ev.seconds; }
        if (ev.won || ev.keepScore) s.bestScore = Math.max(s.bestScore, ev.score); s.played = Math.max(s.played, s.won, 1);
      }
      all[ev.game][ev.variant] = s; set('stats', all);
      if (get('owner', 'guest') !== 'guest') { const { keepScore, ...e } = ev; set('queue', [...get('queue', []), { id: newId(), ...e }].slice(-400)); later(1500); }
    },
    /* daily puzzles: solved days of one kind, or of any kind. A day counts for the streak when at least one puzzle is solved. */
    daily: (kind = 'sudoku') => kind === 'sudoku' ? get('daily', {}) : get('dailies', {})[kind] || {},
    days() { return Object.assign({}, this.daily(), ...['nonogram', 'solitaire'].map(k => this.daily(k))); },
    dailyDone(day, seconds, proof, kind = 'sudoku', hints = 0) {
      const all = kind === 'sudoku' ? null : get('dailies', {}), d = all ? all[kind] ||= {} : get('daily', {});
      if (!d[day]) { d[day] = { s: seconds, g: proof, h: hints }; all ? set('dailies', all) : set('daily', d); later(500); }
      const n = this.streak(day).now, pts = Math.max(20, 100 + Math.floor(50 * Math.max(0, 1 - seconds / (kind === 'sudoku' ? 1500 : 900))) - 10 * hints); this.redraw?.();
      return { pts, text: `${pts} daily points. Your streak is ${n} ${n === 1 ? 'day' : 'days'}.`, next: (page.kinds || []).filter(k => k[0] !== kind && !this.daily(k[0])[day]).slice(0, 1).map(k => [`Play ${k[1]}`, () => location.href = k[2]]) };
    },
    streak(today) {
      const d = this.days(), back = (s, n) => { const t = new Date(s + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() - n); return t.toISOString().slice(0, 10); };
      let i = d[today] ? 0 : 1, now = 0; while (d[back(today, i)]) { now++; i++; }
      let best = 0, run = 0, last = ''; for (const k of Object.keys(d).sort()) { run = last && back(k, 1) === last ? run + 1 : 1; best = Math.max(best, run); last = k; }
      return { now, best, done: !!d[today], total: Object.keys(d).length, back };
    },
    /* runs fn with a random source that gives the same numbers for the same seed */
    seeded(seed, fn) { const old = Math.random; let a = seed | 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { return fn(); } finally { Math.random = old; } },
    /* small preferences */
    pref: (k, d) => get('pref.' + k, d), setPref: (k, v) => set('pref.' + k, v),
    get sound() { return sound; }, set sound(v) { sound = !!v; set('sound', sound); },
    get buzz() { return buzz; }, set buzz(v) { buzz = !!v; set('buzz', buzz); }, canBuzz: 'vibrate' in navigator && matchMedia('(pointer:coarse)').matches, still,
    /* search: every word must match a name, category or related word; one or two wrong letters are fine */
    find(text, hay) {
      const near = (a, b) => { const m = a.length >= 7 ? 2 : 1; if (Math.abs(a.length - b.length) > m) return false; let p = [...Array(b.length + 1).keys()], pp; for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], pp[j - 2] + 1); } pp = p; p = r; } return p[b.length] <= m; };
      const words = hay.split(/[^\p{L}\p{N}]+/u); return text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w && !['game', 'games', 'play', 'free', 'online', 'the'].includes(w)).every(w => hay.includes(w) || w.length > 3 && words.some(x => near(w, x)));
    },
    play(name) {
      if (buzz && this.canBuzz && BUZZ[name] && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate(BUZZ[name]); } catch {}
      if (!sound) return;
      try {
        ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
        for (const [f, at, len] of NOTES[name] || []) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); }
      } catch {}
    },
    toast(msg) { const el = document.getElementById('toast'); (document.fullscreenElement && document.fullscreenElement !== document.documentElement ? document.fullscreenElement : document.body).append(el); el.textContent = msg; el.classList.add('on'); clearTimeout(this._t); this._t = setTimeout(() => el.classList.remove('on'), Math.max(2400, msg.length * 60)); },
    time: s => s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'),
    esc: s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'),
    LABELS: { 'sand-rangoli': { level: 'Levels', daily: 'Daily challenge', weekly: 'Weekly challenge', ten: "Today's 10", gallery: 'Gallery', mode: 'Other modes' }, solitaire: { draw1: 'Draw 1', draw3: 'Draw 3', daily: 'Daily', limit: 'Limited', level: 'Levels', spider1: 'Spider 1', spider2: 'Spider 2', spider4: 'Spider 4', freecell: 'FreeCell', pyramid: 'Pyramid', tripeaks: 'TriPeaks' }, ludo: { cpu: 'Computer', quick: 'Short', team: 'Teams', friends: 'Friends', online: 'Online' }, sudoku: { beginner: 'Beginner', easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert', master: 'Master', mini4: '4×4', mini6: '6×6', diag: 'Diagonal', killer: 'Killer', jig: 'Jigsaw', daily: 'Daily' }, nonogram: { 5: '5×5', 10: '10×10', 15: '15×15', 20: '20×20', 25: '25×25', 30: '30×30', color: 'Colour (earlier)', picture: 'Picture', daily: 'Daily' }, chess: { beginner: 'Beginner', easy: 'Easy', casual: 'Casual', medium: 'Medium', club: 'Club', hard: 'Hard', expert: 'Expert', master: 'Master', odds: 'Handicap', x960: 'Chess960', xhill: 'King of the Hill', xthree: 'Three checks', xmini: 'Small 5×5', cup: 'Cup', friend: '2 players', online: 'Online' }, minesweeper: { beginner: 'Beginner', easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert', master: 'Master', hearts: '3 hearts', hex: 'Honeycomb', wrap: 'Joined edges', shape: 'Shapes', double: 'Double mines', trip: 'Journey', daily: 'Daily', rush: 'Rush', friends: '2 players', online: 'Race', coop: 'Together' }, ...Object.fromEntries(['memory-match', 'word-search', 'water-sort', 'rummy'].map(g => [g, { easy: 'Easy', medium: 'Medium', hard: 'Hard' }])), carrom: { beginner: 'Beginner', easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert', master: 'Master', quick: 'Quick', point: 'Points', free: 'Freestyle', cup: 'Cup', team: 'Teams', friends: 'Friends', online: 'Online', five: 'Five shots', trip: 'Levels', shot: 'Shot of the day', rush: 'Rush', solo: 'Solo' }, ...Object.fromEntries(['checkers', 'four-in-a-row'].map(g => [g, { easy: 'Easy', medium: 'Medium', hard: 'Hard', friends: 'Friends' }])), 'snakes-ladders': { cpu: 'Computer', friends: 'Friends' } },
    record(el, game, only) {
      if (!el) return; const st = this.stats(game), lab = this.LABELS[game] || { '': 'All games' };
      const keys = Object.keys(lab).filter(k => st[k] && (!only || k === only)), score = !['ludo', 'chess', 'carrom', 'checkers', 'four-in-a-row', 'rummy', 'snakes-ladders'].includes(game), wins = game !== 'block-puzzle';
      el.innerHTML = keys.length ? `<div class="scroll"><table><thead><tr>${only || keys.length === 1 && keys[0] === '' ? '' : '<th>Mode</th>'}<th>Played</th>${wins ? '<th>Won</th>' : ''}${score ? '<th>Best score</th>' : ''}${wins ? '<th>Best time</th>' : ''}<th>Total time</th></tr></thead><tbody>${keys.map(k => { const s = st[k]; return `<tr>${only || k === '' ? '' : `<th>${lab[k]}</th>`}<td>${s.played}</td>${wins ? `<td>${s.won}</td>` : ''}${score ? `<td>${s.bestScore.toLocaleString('en-IN')}</td>` : ''}${wins ? `<td>${s.bestTime ? this.time(s.bestTime) : 'None yet'}</td>` : ''}<td>${s.time ? this.time(s.time) : '0:00'}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="soft">Finish a game to see your record here.</p>';
    },
    ready: null
  };
  Apne.ready = Promise.race([boot(), new Promise(r => setTimeout(r, 2500))]);
  document.addEventListener('visibilitychange', () => { if (document.hidden) setTimeout(() => push(true), 0); });
  addEventListener('online', () => signedIn && !csrf ? boot() : push());

  /* ---------- page helpers ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-eye]'); if (!b) return;
    const i = b.previousElementSibling, on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; b.setAttribute('aria-label', on ? 'Hide password' : 'Show password');
  });
  document.addEventListener('submit', e => { const b = e.submitter; if (b && !e.defaultPrevented) setTimeout(() => { b.disabled = true; setTimeout(() => b.disabled = false, 12000); }, 0); });
  for (const b of document.querySelectorAll('[data-wait]')) {
    let n = +b.dataset.wait; const t = b.textContent, tick = () => { b.disabled = n > 0; b.textContent = n > 0 ? `${t} in ${n}s` : t; if (n-- > 0) setTimeout(tick, 1000); }; tick();
  }
  /* light and dark */
  const paint = () => { const light = getComputedStyle(document.documentElement).colorScheme === 'light', m = document.querySelector('[name=theme-color]'), b = document.getElementById('theme'); if (m) m.content = light ? '#FFFFFF' : '#0E1916'; if (b) b.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme'); return light; };
  document.getElementById('theme')?.addEventListener('click', () => { const t = paint() ? 'dark' : 'light'; document.documentElement.dataset.theme = t; set('theme', t); paint(); });
  paint(); matchMedia('(prefers-color-scheme:light)').addEventListener?.('change', paint);
  /* search window */
  const fd = document.getElementById('finder'), os = document.getElementById('opensearch');
  if (fd?.showModal && os && page.all) {
    const inp = fd.querySelector('input'), out = fd.querySelector('.wide'), say = fd.querySelector('p');
    const show = () => { const q = inp.value.trim(), hit = page.all.filter(g => Apne.find(q, g.w)); say.textContent = !q ? 'All games' : hit.length ? hit.length + (hit.length === 1 ? ' game found' : ' games found') : 'No game matches that. Try a shorter word, or a category such as puzzle.'; out.innerHTML = hit.map(g => `<a class="slim" href="/games/${g.s}"><img src="${Apne.esc(g.t)}" alt="" width="64" height="64"><div><h3>${Apne.esc(g.n)}</h3><span>${Apne.esc(g.d)} · ${Apne.esc(g.c)}</span></div></a>`).join(''); };
    os.setAttribute('role', 'button'); os.addEventListener('click', e => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); inp.value = ''; show(); fd.showModal(); inp.focus(); });
    os.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); os.click(); } });
    inp.addEventListener('input', show); fd.querySelector('.round').onclick = () => fd.close(); fd.addEventListener('click', e => { if (e.target === fd) fd.close(); });
    inp.form.addEventListener('submit', e => { const a = out.querySelectorAll('a'); if (inp.value.trim() && a.length === 1) { e.preventDefault(); e.stopPropagation(); location.href = a[0].href; } });
  }
  /* a mouse resting on a card starts its small animation */
  if (matchMedia('(hover:hover)').matches) document.addEventListener('pointerover', e => {
    const c = e.pointerType === 'mouse' && e.target.closest?.('.game'), art = c && c.querySelector('[data-play]'); if (!art || art.querySelector('.live') || Apne.still()) return;
    const i = new Image(); i.className = 'live'; i.alt = ''; i.src = art.dataset.play + '#' + Date.now(); i.onload = () => { if (c.matches(':hover')) { art.append(i); c.addEventListener('pointerleave', () => i.remove(), { once: true }); } };
  });

  const offl = document.getElementById('offlist');
  if (offl && 'caches' in window) caches.open('apne-1').then(async c => { const seen = new Set((await c.keys()).map(r => new URL(r.url).pathname).filter(p => /^\/(games\/[a-z0-9-]+|daily(\/[a-z]+)?)$/.test(p))); offl.innerHTML = [...seen].map(p => { const n = p === '/daily' ? 'Daily Sudoku' : (p.startsWith('/daily') ? 'Daily ' + p.slice(7) : p.slice(7)).replace(/-/g, ' ').replace(/^./, x => x.toUpperCase()); return `<a class="btn alt" href="${p}">${n}</a>`; }).join('') || '<p class="soft">No games yet. Open one while you are online and it will work offline next time.</p>'; });

  /* install button */
  let prompt; const inst = document.getElementById('install'), card = document.getElementById('appcard'), ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; offer(true); });
  const offer = on => { for (const n of [inst, card]) if (n) n.hidden = !on; }; if (ios) offer(true); addEventListener('appinstalled', () => offer(false));
  for (const b of [inst, card?.querySelector('button')]) b?.addEventListener('click', async () => { if (prompt) { prompt.prompt(); await prompt.userChoice; prompt = null; offer(false); } else Apne.toast('In Safari, tap Share, then "Add to Home Screen".'); });

  /* offline: save this page and its files on the very first visit */
  if ('serviceWorker' in navigator && page.sw !== false) addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
      if (!/^\/(games\/[^/]+|daily(\/[a-z]+)?|games|category\/[a-z]+)?$/.test(location.pathname)) return;
      const c = await caches.open('apne-1'), files = new Set(page.files || []);
      document.querySelectorAll('link[rel=stylesheet],script[src],main img').forEach(n => { const u = new URL(n.href || n.src); if (u.origin === location.origin) files.add(u.pathname + u.search); });
      for (const f of files) if (!await c.match(f)) c.add(f).catch(() => {});
      if (!await c.match(location.pathname)) { const r = await fetch(location.pathname); if (r.ok) await c.put(location.pathname, r); }
    } catch {}
  });
})();
