/* Totals, badges and per-game statistics. Works for guests and accounts from the same data. */
(() => {
  'use strict';
  const P = window.APNE, $ = id => document.getElementById(id);
  const S = 'M32 6l7.5 16.5L57 24.5 44 37l3.5 18L32 46 16.5 55 20 37 7 24.5l17.5-2Z';
  const span = s => s >= 3600 ? Math.floor(s / 3600) + 'h ' + Math.floor(s / 60) % 60 + 'm' : Math.floor(s / 60) + 'm';
  const draw = () => {
    const st = Apne.allStats(), t = { played: 0, won: 0, time: 0 }, won = {}, daily = Apne.streak(P.today); let kinds = 0;
    for (const [g, vs] of Object.entries(st)) { let w = 0, p = 0; for (const s of Object.values(vs)) { t.played += s.played; t.won += s.won; t.time += s.time; w += s.won; p += s.played; } won[g] = w; if (p) kinds++; }
    $('totals').innerHTML = [[t.played, 'Games played'], [t.won, 'Games won'], [span(t.time), 'Time played'], [daily.best, 'Best streak']].map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join('');
    const v = (g, k) => st[g]?.[k]?.won || 0;
    const B = [['First win', 'Win any game', t.won, 1, '#ffc93c'], ['Regular', 'Play 25 games', t.played, 25, '#ff7a2f'], ['Champion', 'Win 50 games', t.won, 50, '#ff4d63'], ['Explorer', 'Play 6 different games', kinds, 6, '#3d85ff'], ['On a roll', '3-day daily streak', daily.best, 3, '#23c99b'], ['Full week', '7-day daily streak', daily.best, 7, '#b638d8'], ['Card master', 'Win 10 games of Solitaire', won.solitaire || 0, 10, '#ec3f5c'], ['Draw 3 winner', 'Win Solitaire with Draw 3', v('solitaire', 'draw3'), 1, '#d92f50'], ['Number expert', 'Solve an Expert Sudoku', v('sudoku', 'expert'), 1, '#2473f5'], ['Tile builder', 'Reach the 2048 tile', won['2048'] || 0, 1, '#f8691f'], ['Checkmate', 'Beat the computer on Hard', v('chess', 'hard'), 1, '#19b88c'], ['Big picture', 'Solve a 15×15 Nonogram', v('nonogram', '15'), 1, '#cf59ea'], ['Home first', 'Win 5 Ludo games against the computer', v('ludo', 'cpu'), 5, '#ffd257'], ['Ten hours', 'Play for 10 hours', Math.floor(t.time / 3600), 10, '#8f9bff']];
    $('badges').innerHTML = B.map(([n, d, have, need, c]) => { const ok = have >= need; return `<div class="badge${ok ? ' got' : ''}" style="--c:${c}"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="${S}"/></svg><b>${n}</b><span>${d}</span><small>${ok ? 'Earned' : `${Math.min(have, need)} of ${need}`}</small></div>`; }).join('');
    const box = $('gstats'); box.innerHTML = '';
    for (const g of P.games) { if (!st[g.slug]) continue; const s = document.createElement('div'); s.className = 'gstat'; s.innerHTML = `<h3><img src="${Apne.esc(g.thumb)}" alt="" width="44" height="44">${g.visible ? `<a href="/games/${g.slug}">${Apne.esc(g.name)}</a>` : Apne.esc(g.name)}</h3><div></div>`; Apne.record(s.lastElementChild, g.slug); box.append(s); }
    if (!box.children.length) box.innerHTML = '<p class="empty">Nothing here yet. <a href="/games">Pick a game</a> and your results will appear.</p>';
  };
  draw(); Apne.ready.then(draw);
})();
