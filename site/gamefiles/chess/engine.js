/* Chess rules and computer player for Apne Games. Runs on the page (rules) and in a Web Worker (thinking).
   Board: 0x88 array, a8 = 0, h1 = 119. Pieces: 1 pawn 2 knight 3 bishop 4 rook 5 queen 6 king, black negative. */
(root => {
  'use strict';
  const L = ' pnbrqk', KN = [-33, -31, -18, -14, 14, 18, 31, 33], DI = [-17, -15, 15, 17], ST = [-16, -1, 1, 16], AL = [...DI, ...ST];
  const name = s => 'abcdefgh'[s & 7] + (8 - (s >> 4)), at = n => 'abcdefgh'.indexOf(n[0]) + (8 - n[1] << 4);
  class Game {
    constructor(fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') {
      this.b = new Int8Array(128); this.k = [0, 0]; const [p, t, c, e, h] = fen.split(' '); let i = 0;
      for (const x of p) { if (x === '/') i += 8; else if (x > '0' && x < '9') i += +x; else { const v = L.indexOf(x.toLowerCase()) * (x < 'a' ? 1 : -1); this.b[i] = v; if (v === 6) this.k[0] = i; if (v === -6) this.k[1] = i; i++; } }
      this.t = t === 'w' ? 1 : -1; this.c = (c.includes('K') ? 1 : 0) | (c.includes('Q') ? 2 : 0) | (c.includes('k') ? 4 : 0) | (c.includes('q') ? 8 : 0); this.e = e === '-' ? -1 : at(e); this.h = +h || 0; this.u = []; this.keys = [this.key()];
    }
    attacked(s, by) {
      const b = this.b; for (const d of by > 0 ? [15, 17] : [-15, -17]) { const x = s + d; if (!(x & 136) && b[x] === by) return true; }
      for (const d of KN) { const x = s + d; if (!(x & 136) && b[x] === 2 * by) return true; }
      for (let i = 0; i < 8; i++) { const d = AL[i]; let x = s + d, n = 1; while (!(x & 136)) { const p = b[x] * by; if (b[x]) { if (p === 5 || (i < 4 ? p === 3 : p === 4) || n === 1 && p === 6) return true; break; } x += d; n++; } }
      return false;
    }
    check(side = this.t) { return this.attacked(this.k[side > 0 ? 0 : 1], -side); }
    /* move: { f, t, p piece, x captured, q promotion, s special: 1 double 2 en passant 3 castle } */
    pseudo(capsOnly) {
      const b = this.b, t = this.t, out = []; const add = (f, to, s = 0) => out.push({ f, t: to, p: b[f], x: b[to], q: 0, s });
      for (let f = 0; f < 120; f++) {
        if (f & 136) { f += 7; continue; } const v = b[f] * t; if (v <= 0) continue;
        if (v === 1) {
          const d = -16 * t, last = (f + d) >> 4 === (t > 0 ? 0 : 7); const pawn = (to, s) => { if (last) for (const q of [5, 4, 3, 2]) out.push({ f, t: to, p: b[f], x: b[to], q: q * t, s: 0 }); else add(f, to, s); };
          if (!b[f + d] && (!capsOnly || last)) { pawn(f + d); if (!capsOnly && f >> 4 === (t > 0 ? 6 : 1) && !b[f + 2 * d]) add(f, f + 2 * d, 1); }
          for (const s of [d - 1, d + 1]) { const x = f + s; if (x & 136) continue; if (b[x] * t < 0) pawn(x); else if (x === this.e) add(f, x, 2); }
        } else if (v === 2 || v === 6) {
          for (const d of v === 2 ? KN : AL) { const x = f + d; if (!(x & 136) && (capsOnly ? b[x] * t < 0 : b[x] * t <= 0)) add(f, x); }
          if (v === 6 && !capsOnly) { const w = t > 0, K = w ? 1 : 4, Q = w ? 2 : 8; if (this.c & (K | Q) && !this.attacked(f, -t)) { if (this.c & K && !b[f + 1] && !b[f + 2] && !this.attacked(f + 1, -t)) add(f, f + 2, 3); if (this.c & Q && !b[f - 1] && !b[f - 2] && !b[f - 3] && !this.attacked(f - 1, -t)) add(f, f - 2, 3); } }
        } else for (const d of v === 3 ? DI : v === 4 ? ST : AL) for (let x = f + d; !(x & 136); x += d) { if (!b[x]) { if (!capsOnly) add(f, x); } else { if (b[x] * t < 0) add(f, x); break; } }
      }
      return out;
    }
    make(m) { /* returns false, with nothing changed, when it leaves the own king in check */
      const b = this.b, t = this.t; this.u.push([m, this.c, this.e, this.h]);
      b[m.f] = 0; b[m.t] = m.q || m.p; if (m.s === 2) b[m.t + 16 * t] = 0; if (m.s === 3) { const r = m.t > m.f; b[r ? m.t + 1 : m.t - 2] = 0; b[r ? m.t - 1 : m.t + 1] = 4 * t; } if (m.p === 6 * t) this.k[t > 0 ? 0 : 1] = m.t;
      this.e = m.s === 1 ? (m.f + m.t) / 2 : -1; this.h = m.x || m.p === t || m.s === 2 ? 0 : this.h + 1;
      for (const s of [m.f, m.t]) this.c &= s === 116 ? ~3 : s === 119 ? ~1 : s === 112 ? ~2 : s === 4 ? ~12 : s === 7 ? ~4 : s === 0 ? ~8 : 15;
      this.t = -t; if (this.attacked(this.k[t > 0 ? 0 : 1], -t)) { this.undo(); return false; } return true;
    }
    undo() { const b = this.b, [m, c, e, h] = this.u.pop(); const t = this.t = -this.t; this.c = c; this.e = e; this.h = h; b[m.f] = m.p; b[m.t] = m.x; if (m.s === 2) b[m.t + 16 * t] = -t; if (m.s === 3) { const r = m.t > m.f; b[r ? m.t + 1 : m.t - 2] = 4 * t; b[r ? m.t - 1 : m.t + 1] = 0; } if (m.p === 6 * t) this.k[t > 0 ? 0 : 1] = m.f; }
    legal() { return this.pseudo(false).filter(m => { if (!this.make(m)) return false; this.undo(); return true; }); }
    key() { let s = ''; for (let i = 0; i < 120; i++) { if (i & 136) { i += 7; continue; } const v = this.b[i]; s += v ? (v > 0 ? L[v].toUpperCase() : L[-v]) : '.'; } const ep = this.e >= 0 && this.legal().some(m => m.s === 2) ? this.e : '-'; return s + this.t + this.c + ep; }
    /* moves that count: adds to the position history */
    play(m) { if (!this.make(m)) return false; this.keys.push(this.key()); return true; }
    back() { this.undo(); this.keys.pop(); }
    thin() { const w = []; for (let i = 0; i < 120; i++) { if (i & 136) { i += 7; continue; } const v = Math.abs(this.b[i]); if (!v || v === 6) continue; if (v === 1 || v > 3) return false; w.push([v, (i >> 4) + i & 1]); } return w.length < 2 || w.every(x => x[0] === 3 && x[1] === w[0][1]); }
    result() { if (!this.legal().length) return this.check() ? 'mate' : 'stalemate'; if (this.thin()) return 'material'; if (this.h >= 100) return 'fifty'; const k = this.keys[this.keys.length - 1]; if (this.keys.filter(x => x === k).length > 2) return 'repeat'; return null; }
    code(m) { return name(m.f) + name(m.t) + (m.q ? L[Math.abs(m.q)] : ''); }
    san(m) { if (m.s === 3) return this._sfx(m, m.t > m.f ? 'O-O' : 'O-O-O'); const p = Math.abs(m.p); let s = ''; if (p === 1) s = m.x || m.s === 2 ? name(m.f)[0] : ''; else { s = L[p].toUpperCase(); const o = this.legal().filter(x => x.p === m.p && x.t === m.t && x.f !== m.f); if (o.length) s += !o.some(x => (x.f & 7) === (m.f & 7)) ? name(m.f)[0] : !o.some(x => x.f >> 4 === m.f >> 4) ? name(m.f)[1] : name(m.f); } return this._sfx(m, s + (m.x || m.s === 2 ? 'x' : '') + name(m.t) + (m.q ? '=' + L[Math.abs(m.q)].toUpperCase() : '')); }
    _sfx(m, s) { this.make(m); const c = this.check(), n = c && !this.legal().length; this.undo(); return s + (n ? '#' : c ? '+' : ''); }
    perft(d) { if (!d) return 1; let n = 0; for (const m of this.pseudo(false)) if (this.make(m)) { n += this.perft(d - 1); this.undo(); } return n; }
  }

  /* ---------- computer player ---------- */
  const VAL = [0, 100, 320, 332, 500, 910, 0], mid = i => 3.5 - Math.max(Math.abs((i >> 4) - 3.5), Math.abs((i & 7) - 3.5));
  const evaluate = g => {
    const b = g.b, files = [new Uint8Array(10), new Uint8Array(10)]; let s = 0, heavy = 0, bw = 0, bb = 0;
    for (let i = 0; i < 120; i++) { if (i & 136) { i += 7; continue; } const v = b[i]; if (v === 1) files[0][(i & 7) + 1]++; else if (v === -1) files[1][(i & 7) + 1]++; else if (v && v !== 6 && v !== -6) heavy += VAL[v < 0 ? -v : v]; }
    const end = Math.max(0, 1 - heavy / 5000);
    for (let i = 0; i < 120; i++) {
      if (i & 136) { i += 7; continue; } const v = b[i]; if (!v) continue; const w = v > 0, p = w ? v : -v, y = w ? 7 - (i >> 4) : i >> 4, x = i & 7, c = mid(i); let q = VAL[p];
      if (p === 1) { const own = files[w ? 0 : 1], opp = files[w ? 1 : 0]; q += y * y * (1 + end * 2.2) + (x > 1 && x < 6 ? c * 5 : 0); if (own[x + 1] > 1) q -= 12; if (!own[x] && !own[x + 2]) q -= 13; if (!opp[x] && !opp[x + 1] && !opp[x + 2]) q += 8 + y * y * (1.5 + end * 2); if (y === 1 && (x === 3 || x === 4)) q -= 14; }
      else if (p === 2) q += c * 11 - 14 - (y === 0 ? 12 : 0); else if (p === 3) { w ? bw++ : bb++; q += c * 6 - (y === 0 ? 12 : 0); let n = 0; for (const d of DI) for (let k = i + d; !(k & 136); k += d) { n++; if (b[k]) break; } q += n * 3; }
      else if (p === 4) { const own = files[w ? 0 : 1], opp = files[w ? 1 : 0]; q += y === 6 ? 22 : 0; if (!own[x + 1]) q += opp[x + 1] ? 10 : 22; } else if (p === 5) q += c * 3 - (heavy > 5200 && y > 1 ? 10 : 0);
      else { const f = w ? -16 : 16; let safe = y === 0 ? (x > 5 || x < 3 ? 34 : -4) : -22 * y; for (const d of [-1, 0, 1]) { const k = i + f + d; if (!(k & 136) && b[k] === (w ? 1 : -1)) safe += 11; } q += safe * (1 - end) + c * 13 * end; }
      s += w ? q : -q;
    }
    if (bw > 1) s += 32; if (bb > 1) s -= 32; return Math.round(s * g.t) + 8;
  };
  const STOP = {};
  const think = (g, { depth, ms, noise = 0, slip = 0 }) => {
    const end = Date.now() + ms, hist = new Int32Array(128 * 128), kill = []; let nodes = 0, best = null, score = 0; const base = g.u.length;
    const order = (ms2, first, ply) => { for (const m of ms2) m.o = first && m.f === first.f && m.t === first.t && m.q === first.q ? 1e9 : m.x ? 1e6 + VAL[Math.abs(m.x)] * 10 - Math.abs(m.p) : m.q ? 9e5 : kill[ply] === m.f * 128 + m.t ? 8e5 : hist[m.f * 128 + m.t]; return ms2.sort((a, b) => b.o - a.o); };
    const quiet = (a, b, d) => { if ((++nodes & 1023) === 0 && Date.now() > end) throw STOP; const s = evaluate(g); if (s >= b) return s; if (s > a) a = s; if (d > 8) return a; for (const m of order(g.pseudo(true), null, 99)) { if (!m.q && s + VAL[Math.abs(m.x)] + 180 < a) continue; if (!g.make(m)) continue; const v = -quiet(-b, -a, d + 1); g.undo(); if (v >= b) return v; if (v > a) a = v; } return a; };
    const search = (d, a, b, ply, nul) => {
      if ((++nodes & 1023) === 0 && Date.now() > end) throw STOP; if (g.h >= 100 || g.thin()) return 0; const chk = g.check(); if (chk) d++; if (d <= 0) return quiet(a, b, 0);
      if (nul && !chk && d > 2 && Math.abs(b) < 9000 && g.b.some(v => v * g.t > 1 && v * g.t < 6)) { const e = g.e; g.e = -1; g.t = -g.t; let v; try { v = -search(d - 3, -b, -b + 1, ply + 1, false); } finally { g.t = -g.t; g.e = e; } if (v >= b) return b; }
      let any = false, i = 0; for (const m of order(g.pseudo(false), null, ply)) { if (!g.make(m)) continue; any = true; let v; if (i++ > 3 && d > 2 && !m.x && !m.q && !chk && (v = -search(d - 2, -a - 1, -a, ply + 1, true)) <= a) { g.undo(); continue; } v = -search(d - 1, -b, -a, ply + 1, true); g.undo(); if (v > a) { a = v; if (a >= b) { if (!m.x) { kill[ply] = m.f * 128 + m.t; hist[m.f * 128 + m.t] += d * d; } return a; } } }
      return any ? a : chk ? -10000 + ply : 0;
    };
    const roots = g.legal(); if (!roots.length) return null; for (let i = roots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [roots[i], roots[j]] = [roots[j], roots[i]]; }
    if (slip && Math.random() < slip) return { m: roots[0], score: 0, depth: 0, nodes };
    const jit = roots.map(() => (Math.random() - .5) * 2 * noise), rep = roots.map(m => { g.play(m); const k = g.keys[g.keys.length - 1], n = g.keys.filter(x => x === k).length; g.back(); return n > 1; }); let done = 0;
    try { for (let d = 1; d <= depth; d++) { let a = -20000, top = null; const list = order(roots.map((m, i) => ({ ...m, j: jit[i], r: rep[i] })), best, 0); for (const m of list) { g.make(m); const v = (m.r ? 0 : -search(d - 1, -20000, noise ? 20000 : -a, 1, true)) + m.j; g.undo(); if (v > a) { a = v; top = m; } } best = top; score = a; done = d; if (Math.abs(a) > 9000) break; } }
    catch (e) { if (e !== STOP) throw e; while (g.u.length > base) g.undo(); }
    return { m: best || roots[0], score, depth: done, nodes };
  };
  const LEVEL = { easy: { depth: 1, ms: 400, noise: 70, slip: .18 }, medium: { depth: 3, ms: 1500, noise: 12 }, hard: { depth: 12, ms: 2000 }, hint: { depth: 6, ms: 900 } };
  const fromMoves = list => { const g = new Game(); for (const c of list) { const m = g.legal().find(x => g.code(x) === c); if (!m) throw new Error('Bad move ' + c); g.play(m); } return g; };
  root.ApneChess = { Game, think, LEVEL, fromMoves, name, at };
  if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => { const g = fromMoves(e.data.moves), r = think(g, LEVEL[e.data.level]); postMessage({ id: e.data.id, move: r && g.code(r.m) }); };
})(typeof self !== 'undefined' ? self : globalThis);
