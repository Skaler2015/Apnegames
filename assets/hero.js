/* The small playable 2048 board on the home page. A tap or sideways swipe starts it; until then the page scrolls as usual. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), bd = $('mb'); if (!bd) return;
  const COL = { 2: ['#fff3dc', '#5b2508'], 4: ['#ffe3a3', '#5b2508'], 8: ['#ffc93c', '#4a1f00'], 16: ['#ffa11f', '#3d1600'], 32: ['#d92f45', '#fff'], 64: ['#b3174a', '#fff'], 128: ['#9b2bbb', '#fff'], 256: ['#6d28bd', '#fff'], 512: ['#2459cf', '#fff'], 1024: ['#0c7557', '#fff'], 2048: ['#fff', '#b83a08'] };
  const old = Apne.pref('mini', null), good = old && Array.isArray(old.b) && old.b.length === 16 && old.b.every(v => Number.isInteger(v) && v >= 0) && old.b.some(Boolean);
  let b = good ? old.b : [0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 4, 0, 8, 16, 0, 0], score = good ? old.score | 0 : 0, secs = good ? old.secs | 0 : 0, moves = good ? 1 : 0, last = 0, tiles = {}, live = false;
  const line = (d, i) => [0, 1, 2, 3].map(j => d === 'l' ? i * 4 + j : d === 'r' ? i * 4 + 3 - j : d === 'u' ? j * 4 + i : (3 - j) * 4 + i);
  const slide = d => {
    const n = Array(16).fill(0), go = {}, join = []; let gain = 0;
    for (let i = 0; i < 4; i++) { const L = line(d, i); let at = -1, open = false; for (const s of L) { if (!b[s]) continue; if (open && n[L[at]] === b[s]) { n[L[at]] *= 2; gain += n[L[at]]; join.push(L[at]); open = false; } else { n[L[++at]] = b[s]; open = true; } go[s] = L[at]; } }
    return { n, go, join, gain, moved: n.some((v, i) => v !== b[i]) };
  };
  const put = (el, i) => { el.style.setProperty('--x', i % 4); el.style.setProperty('--y', i >> 2); };
  const make = (v, i, cls = '') => { const el = document.createElement('b'), [bg, ink] = COL[v] || ['#1b1450', '#ffc93c']; el.className = 'mt ' + cls; el.textContent = v; el.style.cssText = `background:${bg};color:${ink};--k:${[1, 1, 1, .8, .62, .5][String(v).length] || .45}`; put(el, i); bd.append(el); return el; };
  const paint = () => { bd.querySelectorAll('.mt,.over').forEach(x => x.remove()); tiles = {}; b.forEach((v, i) => { if (v) tiles[i] = make(v, i); }); info(); };
  const info = () => { if (moves) { $('mhint').hidden = true; $('mscore').hidden = $('magain').hidden = false; } $('mscore').lastElementChild.textContent = score.toLocaleString('en-IN'); };
  const store = () => Apne.setPref('mini', { b, score, secs });
  const wake = on => { live = on; bd.classList.toggle('live', on); if (on && !moves) $('mhint').textContent = 'Swipe, or use the arrow keys'; };
  const born = () => { const e = b.flatMap((v, i) => v ? [] : [i]), i = e[Math.floor(Math.random() * e.length)]; b[i] = Math.random() < .9 ? 2 : 4; tiles[i] = make(b[i], i, 'born'); };
  const move = d => {
    const r = slide(d); if (!r.moved) return; wake(true); moves++; const now = Date.now(); secs += last ? Math.min(20, (now - last) / 1000) : 1; last = now;
    const was = tiles, gone = []; tiles = {}; for (const [f, t] of Object.entries(r.go)) { put(was[f], t); if (tiles[t]) gone.push(was[f], tiles[t]); tiles[t] = was[f]; }
    b = r.n; score += r.gain; for (const j of r.join) { const el = make(b[j], j, 'pop'); el.style.opacity = 0; tiles[j] = el; setTimeout(() => el.style.opacity = 1, 110); } setTimeout(() => gone.forEach(x => x.remove()), 130);
    born(); Apne.play(r.gain ? 'good' : 'move'); info(); store(); if (r.gain) $('msay').textContent = 'Score ' + score;
    if (['l', 'r', 'u', 'd'].every(x => !slide(x).moved)) setTimeout(() => { const o = document.createElement('div'), a = document.createElement('button'); o.className = 'over'; o.textContent = `No moves left. Score ${score.toLocaleString('en-IN')}`; a.className = 'btn'; a.textContent = 'Try again'; a.onclick = again; o.append(a); bd.append(o); Apne.play('lose'); $('msay').textContent = 'No moves left. Score ' + score; }, 300);
  };
  const again = () => { b = Array(16).fill(0); score = 0; secs = 0; last = 0; moves = 1; paint(); born(); born(); store(); wake(true); bd.focus({ preventScroll: true }); };
  let p = null;
  bd.addEventListener('pointerdown', e => { if (!e.target.closest('.over')) p = { x: e.clientX, y: e.clientY, id: e.pointerId, t: e.pointerType }; });
  addEventListener('pointermove', e => { if (!p || p.id !== e.pointerId) return; const x = e.clientX - p.x, y = e.clientY - p.y; if (Math.max(Math.abs(x), Math.abs(y)) < 22) return; p = null; move(Math.abs(x) > Math.abs(y) ? x > 0 ? 'r' : 'l' : y > 0 ? 'd' : 'u'); });
  addEventListener('pointerup', () => { if (p) wake(true); p = null; }); addEventListener('pointercancel', () => p = null);
  bd.addEventListener('touchmove', e => { if (live && e.cancelable) e.preventDefault(); }, { passive: false });
  addEventListener('pointerdown', e => { if (live && !bd.contains(e.target)) wake(false); });
  bd.addEventListener('keydown', e => { const d = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' }[e.key]; if (!d || e.target !== bd) return; e.preventDefault(); move(d); });
  $('magain').onclick = again;
  /* Play now carries this board into the full game, unless an unfinished 2048 game is already saved there */
  $('playnow')?.addEventListener('click', () => { const s = Apne.peek('2048'); if (moves < 1 || !score || s?.data?.s && !s.data.over) return; Apne.save('2048', { b, score, past: [], wonIt: false, over: false, m: { secs: Math.round(secs), variant: '', started: false, ended: false } }, { label: `Score ${score.toLocaleString('en-IN')}, best tile ${Math.max(...b)}`, pct: Math.min(100, Math.log2(Math.max(...b)) / 11 * 100), over: false }); Apne.setPref('mini', null); });
  if (matchMedia('(pointer:fine)').matches) $('mhint').textContent = 'Drag, or click and use the arrow keys';
  paint();
})();
