/* Four in a Row: rules and computer player. Board = 42 numbers, row 0 at the top, 0 empty, 1 and -1 the players. */
(root => {
  'use strict';
  const W = 7, H = 6, LINES = [], AT = Array.from({ length: 42 }, () => []);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const ex = x + dx * 3, ey = y + dy * 3; if (ex < 0 || ex >= W || ey >= H) continue; const l = [0, 1, 2, 3].map(k => (y + dy * k) * W + x + dx * k); for (const i of l) AT[i].push(LINES.length); LINES.push(l); }
  const land = (b, c) => { for (let y = H - 1; y >= 0; y--) if (!b[y * W + c]) return y * W + c; return -1; };
  const wins = (b, i) => { const p = b[i]; for (const n of AT[i]) { const l = LINES[n]; if (b[l[0]] === p && b[l[1]] === p && b[l[2]] === p && b[l[3]] === p) return l; } return null; };
  const ORDER = [3, 2, 4, 1, 5, 0, 6], STOP = {};
  const value = (b, me) => { let s = 0; for (const l of LINES) { let a = 0, o = 0; for (const i of l) { if (b[i] === me) a++; else if (b[i]) o++; } if (a && !o) s += a === 3 ? 34 : a === 2 ? 7 : 1; else if (o && !a) s -= o === 3 ? 34 : o === 2 ? 7 : 1; } return s; };
  const think = (b, me, { depth, ms = 1200, slip = 0 }) => {
    b = [...b]; const open = ORDER.filter(c => land(b, c) >= 0), end = Date.now() + ms; let n = 0;
    if (slip && Math.random() < slip) return { c: open[Math.floor(Math.random() * open.length)] };
    const search = (p, d, a, z, ply) => {
      if ((++n & 1023) === 0 && Date.now() > end) throw STOP; let any = false;
      for (const c of ORDER) { const i = land(b, c); if (i < 0) continue; any = true; b[i] = p; const v = wins(b, i) ? 10000 - ply : d <= 1 ? value(b, p) : -search(-p, d - 1, -z, -a, ply + 1); b[i] = 0; if (v > a) { a = v; if (a >= z) return a; } }
      return any ? a : 0;
    };
    let best = open[0], list = open.map(c => ({ c, v: 0 })), done = 0;
    try { for (let d = 1; d <= depth; d++) { const r = []; let top = -1e6; for (const { c } of list) { const i = land(b, c); b[i] = me; let v; try { v = wins(b, i) ? 10000 : d === 1 ? value(b, me) : -search(-me, d - 1, -1e6, -top + 1, 1); } finally { b[i] = 0; } r.push({ c, v }); top = Math.max(top, v); } list = r.sort((x, y) => y.v - x.v); best = list[0].c; done = d; if (Math.abs(list[0].v) > 9000) break; } }
    catch (e) { if (e !== STOP) throw e; }
    const same = list.filter(x => x.v === list[0].v); if (same.length > 1 && !same.some(x => x.c === 3)) best = same[Math.floor(Math.random() * same.length)].c;
    return { c: best, v: list[0].v, done };
  };
  const LEVEL = { easy: { depth: 2, slip: .22 }, medium: { depth: 4, slip: .04 }, hard: { depth: 30, ms: 1300 }, hint: { depth: 30, ms: 900 } };
  root.ApneFour = { W, H, land, wins, think, LEVEL, answer: m => think(m.b, m.me, { ...LEVEL[m.level], ...(m.quick ? { ms: 400 } : {}) }).c };
  if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => postMessage({ id: e.data.id, r: root.ApneFour.answer(e.data) });
})(typeof self !== 'undefined' ? self : globalThis);
