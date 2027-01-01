/* On a phone or tablet every game is played over the whole screen. The page shows the board behind a Play button; the phone's Back button, or the cross in the game, returns to the page. */
(() => {
  'use strict';
  const mq = matchMedia('(pointer:coarse) and (max-width:1099px)'), html = document.documentElement;
  Apne.wide = o => {
    const { root } = o, door = document.createElement('div'); let on = false, off = [];
    door.className = 'door'; door.innerHTML = `<img src="${(window.APNE || {}).thumb}" alt="" width="128" height="128"><button type="button" class="btn">Play</button><span>Opens in full screen</span>`; root.append(door);
    const go = door.querySelector('button'), away = () => mq.matches && !on;
    const sync = () => { root.classList.toggle('away', away()); for (const n of root.children) if (n !== door && n.tagName !== 'DIALOG' && !n.classList.contains('win')) n.inert = away(); };
    const paint = () => { const t = o.going?.() ? 'Continue' : 'Play'; if (go.textContent !== t) go.textContent = t; };
    /* everything behind the game: not reachable while the game covers it */
    const behind = () => { const l = []; for (let n = root; n !== document.body; n = n.parentNode) for (const x of n.parentNode.children) if (x !== n && !x.inert && x.id !== 'toast' && x.tagName !== 'SCRIPT') l.push(x); return l; };
    const show = () => {
      if (!away()) return; on = true; root.classList.add('full', 'wide'); html.classList.add('noscroll'); off = behind(); off.forEach(n => n.inert = true); sync();
      if (!history.state?.wide) history.pushState({ wide: 1 }, '');
      if (navigator.userActivation?.isActive !== false && !document.fullscreenElement) html.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => {});
      o.show?.();
    };
    const hide = () => { if (!on) return; on = false; root.classList.remove('full', 'wide'); html.classList.remove('noscroll'); off.forEach(n => n.inert = false); off = []; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); o.hide?.(); paint(); sync(); go.focus({ preventScroll: true }); };
    const leave = () => history.state?.wide ? history.back() : hide();
    addEventListener('popstate', () => { if (!history.state?.wide) hide(); else show(); });
    mq.addEventListener('change', sync); go.onclick = show; paint(); sync();
    if (history.state?.wide) show(); /* the page was loaded again in the middle of a game */
    return { show, leave, paint, get on() { return on; }, get away() { return away(); }, get phone() { return mq.matches; } };
  };
})();
