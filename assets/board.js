/* Leaderboard: choosing a game opens its board at once. */
(() => { const s = document.getElementById('bgame'); document.getElementById('bgo').hidden = true; s.addEventListener('change', () => s.form.submit()); })();
