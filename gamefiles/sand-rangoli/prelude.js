/* Native helpers for core.js. lib/prelude.php holds the PHP versions of the same functions. */
(function (root) {
  const SR = root.SR = root.SR || {};
  Object.assign(SR, {
    len: a => a.length,
    push: (a, x) => { a.push(x); },
    shift: a => { a.shift(); },
    unshift: (a, x) => { a.unshift(x); },
    removeAt: (a, i) => { a.splice(i, 1); },
    fill: (n, v) => Array(n).fill(v),
    lists: n => Array.from({ length: n }, () => []),
    sortPairs: a => { a.sort((x, y) => x[0] - y[0] || x[1] - y[1]); },
    rng: s => ({ s: s | 0 }),
    rnd: r => { let s = r.s = r.s + 0x6D2B79F5 | 0, t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; },
    qsin: x => Math.floor(Math.sin(x) * 1e9 + .5) / 1e9,
    qcos: x => Math.floor(Math.cos(x) * 1e9 + .5) / 1e9,
    qatan: (y, x) => Math.floor(Math.atan2(y, x) * 1e9 + .5) / 1e9,
    qacos: x => Math.floor(Math.acos(Math.max(-1, Math.min(1, x))) * 1e9 + .5) / 1e9,
    rgb: h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)),
  });
  if (typeof module !== 'undefined') module.exports = SR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
