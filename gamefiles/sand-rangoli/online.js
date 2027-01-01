/* Account and leaderboard. Both belong to Apne Games: the page around the game (game.js) does the talking. */
(function (SR) {
  SR.host = parent !== window && parent.SandHost; if (!SR.host) return location.replace('/games/sand-rangoli');
  SR.WIN = [20, 30, 40];
  SR.canRank = r => r.rank && !r.mode && /^d\d+$/.test(r.id) && +r.id.slice(1) === SR.day() && !r.s.used && r.log.length < 15000;
  SR.rankLine = r => { const go = SR.host.user; if (go) setTimeout(() => SR.sendRank(r), 0); return `<p id="rk" role="status">${SR.t(go ? 'checking' : 'rankin')}</p>`; };
  SR.sendRank = async r => {
    const x = await SR.host.rank(+r.id.slice(1), r.log, r.s.tick / 60), e = document.getElementById('rk'); if (!e) return;
    e.textContent = x.score ? SR.t('sent') + ': ' + SR.num(x.score) : SR.t(x.bad ? 'e_replay' : 'e_slow');
    if (x.score) { const b = document.createElement('button'); b.className = 'alt'; b.dataset.a = 'open:board'; b.textContent = SR.t('toboard'); e.after(b); }
  };
  SR.online = function (U) {
    const { t, sheet } = U;
    return {
      acc() { const me = SR.host.user; sheet(`<h2>${t('acc')}</h2><p>${t(me ? 'accY' : 'accD')}</p>${me ? `<button class="main" data-a="open:profile">${t('profile')}</button>` : `<button class="main" data-a="open:login">${t('login')}</button><button class="alt" data-a="open:signup">${t('reg')}</button>`}<button class="alt" data-a="hide">${t('close')}</button>`); },
      board() { const k = 'd' + SR.day(); sheet(`<h2>${t('board')}</h2><p>${t('boardD')}</p><p>${t('rulesD')} ${t('rankno')}</p>${SR.host.user ? '' : `<p><b>${t('rankin')}</b></p>`}<button class="main" data-a="go:${k}">${t('chal')}</button><button class="alt" data-a="open:board">${t('toboard')}</button><button class="alt" data-a="hide">${t('close')}</button>`); },
      open(where) { SR.host.open(where); }
    };
  };
})(globalThis.SR);
