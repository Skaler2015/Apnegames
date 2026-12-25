/* Block Puzzle: shapes and rules. The board is 64 numbers; 0 is empty, 1 to 7 a colour. */
(root => {
  'use strict';
  const DRAW = ['1', '11', '1/1', '111', '1/1/1', '1111', '1/1/1/1', '11111', '1/1/1/1/1', '11/11', '111/111/111', '10/11', '01/11', '11/10', '11/01', '100/100/111', '001/001/111', '111/100/100', '111/001/001', '110/011', '011/110', '10/11/01', '01/11/10', '111/010', '010/111', '10/11/10', '01/11/01', '100/111', '001/111', '111/100', '111/001', '11/10/10', '11/01/01', '111/111', '11/11/11'];
  const WEIGHT = [2, 3, 3, 3, 3, 3, 3, 1, 1, 4, 1, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2], BAG = WEIGHT.flatMap((n, i) => Array(n).fill(i));
  const SHAPES = DRAW.map((d, id) => { const r = d.split('/'), cells = []; r.forEach((l, y) => [...l].forEach((v, x) => { if (v === '1') cells.push([x, y]); })); return { id, w: r[0].length, h: r.length, cells, c: id % 7 + 1 }; });
  const next = s => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return [s, ((t ^ t >>> 14) >>> 0) / 4294967296]; };
  const fits = (b, id, x, y) => SHAPES[id].cells.every(([a, c]) => x + a >= 0 && x + a < 8 && y + c >= 0 && y + c < 8 && !b[(y + c) * 8 + x + a]);
  const places = (b, id) => { const r = [], s = SHAPES[id]; for (let y = 0; y <= 8 - s.h; y++) for (let x = 0; x <= 8 - s.w; x++) if (fits(b, id, x, y)) r.push([x, y]); return r; };
  const lines = b => { const r = []; for (let i = 0; i < 8; i++) { if ([0, 1, 2, 3, 4, 5, 6, 7].every(k => b[i * 8 + k])) r.push([0, 1, 2, 3, 4, 5, 6, 7].map(k => i * 8 + k)); if ([0, 1, 2, 3, 4, 5, 6, 7].every(k => b[k * 8 + i])) r.push([0, 1, 2, 3, 4, 5, 6, 7].map(k => k * 8 + i)); } return r; };
  /* puts a shape down; run counts turns in a row that cleared something */
  const put = (b, id, x, y, run = 0) => { const n = b.slice(), s = SHAPES[id]; for (const [a, c] of s.cells) n[(y + c) * 8 + x + a] = s.c; const l = lines(n), gone = [...new Set(l.flat())]; for (const i of gone) n[i] = 0; return { b: n, gone, lines: l.length, run: l.length ? run + 1 : 0, gain: s.cells.length + 10 * l.length * l.length + (l.length ? run * 5 : 0) }; };
  /* three new shapes. A few draws are tried to find three that can all be placed; at least one always fits when anything can */
  const all = (b, t) => { t = [...t]; for (let i = 0; i < 3; i++) { const h = hint(b, t, 0); if (!h) return false; b = put(b, t[h.k], h.x, h.y).b; t[h.k] = null; } return true; };
  const tray = (b, seed) => { let u, t; const pick = () => { [seed, u] = next(seed); return BAG[Math.floor(u * BAG.length)]; }; for (let i = 0; i < 2; i++) { t = [pick(), pick(), pick()]; if (all(b, t)) break; } if (!t.some(id => places(b, id).length)) { const ok = SHAPES.filter(s => places(b, s.id).length); if (ok.length) { [seed, u] = next(seed); t[0] = ok[Math.floor(u * ok.length)].id; } } return { t, seed }; };
  const worth = b => { let v = 0; for (let i = 0; i < 64; i++) { if (b[i]) { v -= 1; continue; } const x = i % 8, y = i >> 3; let n = 0; if (!x || b[i - 1]) n++; if (x === 7 || b[i + 1]) n++; if (!y || b[i - 8]) n++; if (y === 7 || b[i + 8]) n++; v -= n === 4 ? 9 : n === 3 ? 3 : n * .4; } if (!places(b, 10).length) v -= 12; if (!places(b, 7).length) v -= 5; if (!places(b, 8).length) v -= 5; return v; };
  const hint = (b, t, run) => { let best = null; t.forEach((id, k) => { if (id === null) return; for (const [x, y] of places(b, id)) { const r = put(b, id, x, y, run), v = worth(r.b) + r.gain * .6; if (!best || v > best.v) best = { k, x, y, v }; } }); return best; };
  root.ApneBlocks = { SHAPES, next, fits, places, put, tray, hint };
})(typeof self !== 'undefined' ? self : globalThis);
