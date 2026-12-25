/* Checkers (English draughts): rules and computer player. Board = 64 numbers, 1 man, 2 king, minus for the side at the top. */
(root => {
  'use strict';
  const start = () => Array.from({ length: 64 }, (_, i) => { const y = i >> 3, x = i & 7; return (x + y) % 2 === 0 ? 0 : y < 3 ? -1 : y > 4 ? 1 : 0; });
  const DIRS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const steps = v => Math.abs(v) === 2 ? DIRS : v > 0 ? DIRS.slice(0, 2) : DIRS.slice(2); /* the side with plus moves up the screen */
  const crown = (v, i) => v === 1 && i < 8 || v === -1 && i > 55;
  /* a move: p = squares visited, x = squares captured */
  const moves = (b, side) => {
    const jumps = [], plain = [];
    for (let i = 0; i < 64; i++) {
      const v = b[i]; if (v * side <= 0) continue; const D = steps(v);
      const run = (at, p, x) => { let more = false; const X = at & 7, Y = at >> 3; for (const [dx, dy] of D) { const x2 = X + dx * 2, y2 = Y + dy * 2; if (x2 < 0 || x2 > 7 || y2 < 0 || y2 > 7) continue; const mid = (Y + dy) * 8 + X + dx, to = y2 * 8 + x2; if (b[mid] * side >= 0 || x.includes(mid) || b[to] && to !== i) continue; more = true; if (crown(v, to)) jumps.push({ p: [...p, to], x: [...x, mid] }); else run(to, [...p, to], [...x, mid]); } if (!more && x.length) jumps.push({ p, x }); };
      run(i, [i], []); if (jumps.length) continue;
      for (const [dx, dy] of D) { const x = (i & 7) + dx, y = (i >> 3) + dy; if (x >= 0 && x < 8 && y >= 0 && y < 8 && !b[y * 8 + x]) plain.push({ p: [i, y * 8 + x], x: [] }); }
    }
    return jumps.length ? jumps : plain;
  };
  const apply = (b, m) => { const n = b.slice(), v = n[m.p[0]], to = m.p[m.p.length - 1]; n[m.p[0]] = 0; for (const k of m.x) n[k] = 0; n[to] = crown(v, to) ? v * 2 : v; return n; };
  const value = (b, side) => { let s = 0, me = 0, op = 0; for (let i = 0; i < 64; i++) { const v = b[i]; if (!v) continue; const y = i >> 3, x = i & 7, c = 3.5 - Math.abs(x - 3.5); let q; if (Math.abs(v) === 2) q = 165 + c * 2 + (3.5 - Math.abs(y - 3.5)) * 3; else { const up = v > 0 ? 7 - y : y; q = 100 + up * 3 + c * 1.5 + (up === 0 ? 9 : 0) + (up === 6 ? 10 : 0); } if (v * side > 0) { s += q; me++; } else { s -= q; op++; } } return s + (me - op) * 60 / Math.max(2, me + op); };
  const STOP = {};
  const think = (b, side, { depth, ms = 1200, noise = 0, slip = 0 }) => {
    const root = moves(b, side); if (!root.length) return null; if (root.length === 1) return root[0]; if (slip && Math.random() < slip) return root[Math.floor(Math.random() * root.length)];
    const end = Date.now() + ms; let n = 0;
    const search = (b, side, d, a, z, ply) => { if ((++n & 255) === 0 && Date.now() > end) throw STOP; const l = moves(b, side); if (!l.length) return -9000 + ply; if (d <= 0 && !l[0].x.length || ply > 40) return value(b, side); if (l[0].x.length > 0) l.sort((p, q) => q.x.length - p.x.length); for (const m of l) { const v = -search(apply(b, m), -side, d - 1, -z, -a, ply + 1); if (v > a) { a = v; if (a >= z) break; } } return a; };
    let list = root.map(m => ({ m, v: 0, j: (Math.random() - .5) * 2 * noise })), best = root[0];
    try { for (let d = 1; d <= depth; d++) { let top = -1e6; const r = []; for (const o of list) { const v = -search(apply(b, o.m), -side, d - 1, -1e6, noise ? 1e6 : -top + 1, 1) + o.j; r.push({ ...o, v }); top = Math.max(top, v); } list = r.sort((x, y) => y.v - x.v); best = list[0].m; if (Math.abs(list[0].v) > 8000) break; } } catch (e) { if (e !== STOP) throw e; }
    return best;
  };
  const LEVEL = { easy: { depth: 1, noise: 30, slip: .15 }, medium: { depth: 4, noise: 6 }, hard: { depth: 24, ms: 1300 }, hint: { depth: 20, ms: 800 } };
  root.ApneCheckers = { start, moves, apply, think, value, LEVEL, answer: m => think(m.b, m.side, { ...LEVEL[m.level], ...(m.quick ? { ms: 400 } : {}) }) };
  if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => postMessage({ id: e.data.id, r: root.ApneCheckers.answer(e.data) });
})(typeof self !== 'undefined' ? self : globalThis);
