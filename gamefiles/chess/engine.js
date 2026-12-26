/* Chess rules and computer player for Apne Games. Runs on the page (rules) and in a Web Worker (thinking).
   Board: 0x88 array, a8 = 0, h1 = 119. Pieces: 1 pawn 2 knight 3 bishop 4 rook 5 queen 6 king, black negative.
   Kinds of game: std, 960 (mixed back row), hill (king to the middle), three (three checks), mini (5 by 5). */
(root => {
  'use strict';
  const L = ' pnbrqk', KN = [-33, -31, -18, -14, 14, 18, 31, 33], DI = [-17, -15, 15, 17], ST = [-16, -1, 1, 16], AL = [...DI, ...ST], HILL = [51, 52, 67, 68];
  const name = s => 'abcdefgh'[s & 7] + (8 - (s >> 4)), at = n => 'abcdefgh'.indexOf(n[0]) + (8 - n[1] << 4), START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', MINI = '8/8/8/rnbqk3/ppppp3/8/PPPPP3/RNBQK3 w - - 0 1';
  /* squares outside the board, moved by 128 so that negative numbers work */
  const edge = f => { const a = new Uint8Array(400); for (let i = 0; i < 400; i++) a[i] = f(i - 128) ? 1 : 0; return a; }, OUT = edge(x => x & 136 || x < 0), OUT5 = edge(x => x & 136 || x < 48 || (x & 7) > 4);
  /* numbers for recognising positions: two for each piece on each square */
  let seed = 7; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return t ^ t >>> 14; }, Z = new Int32Array(13 * 128), Y = new Int32Array(13 * 128), ZC = Array.from({ length: 16 }, rnd), ZE = Array.from({ length: 129 }, rnd), ZT = rnd(); for (let i = 0; i < Z.length; i++) { Z[i] = rnd(); Y[i] = rnd(); }
  /* the 960 starting rows, by their usual number */
  const row960 = n => { const r = Array(8).fill(''); const put = (k, p) => { let i = 0; for (; i < 8; i++) if (!r[i] && !k--) { r[i] = p; return; } }; r[n % 4 * 2 + 1] = 'B'; n = n >> 2; r[n % 4 * 2] = 'B'; n = n >> 2; put(n % 6, 'Q'); n = Math.floor(n / 6); const [a, b] = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]][n]; put(a, 'N'); put(b - 1, 'N'); put(0, 'R'); put(0, 'K'); put(0, 'R'); return r.join(''); };
  class Game {
    constructor(fen = START, v = 'std') {
      this.v = v; this.X = v === 'mini' ? OUT5 : OUT; this.top = v === 'mini' ? 3 : 0; this.b = new Int8Array(128); this.k = [-1, -1]; this.n = [0, 0]; const [p, t, c = '-', e = '-', h, , n] = fen.split(' '); let i = 0;
      for (const x of p) { if (x === '/') i += 8; else if (x > '0' && x < '9') i += +x; else { const v = L.indexOf(x.toLowerCase()) * (x < 'a' ? 1 : -1); this.b[i] = v; if (v === 6) this.k[0] = i; if (v === -6) this.k[1] = i; i++; } }
      this.t = t === 'b' ? -1 : 1; this.e = e === '-' ? -1 : at(e); this.h = +h || 0; if (n) this.n = n.split('+').map(Number);
      /* castling: which rook belongs to K, Q, k and q */
      this.c = 0; this.rk = [-1, -1, -1, -1]; 'KQkq'.split('').forEach((l, j) => { if (!c.includes(l)) return; const w = j < 2, row = w ? 112 : 0, r = w ? 4 : -4, k = this.k[w ? 0 : 1]; for (let x = j & 1 ? 0 : 7; x !== (k & 7); x += j & 1 ? 1 : -1) if (this.b[row + x] === r) { this.rk[j] = row + x; this.c |= 1 << j; break; } });
      this.lose = new Uint8Array(128); this.rk.forEach((r, j) => { if (r >= 0) this.lose[r] |= 1 << j; }); for (const s of [0, 1]) if (this.k[s] >= 0) this.lose[this.k[s]] |= s ? 12 : 3;
      this.z = this.y = 0; for (let q = 0; q < 128; q++) if (!(q & 136) && this.b[q]) { const j = (this.b[q] + 6) * 128 + q; this.z ^= Z[j]; this.y ^= Y[j]; } if (this.t < 0) this.z ^= ZT; this.u = []; this.hs = []; this.keys = [this.key()];
    }
    id() { return this.z ^ ZC[this.c] ^ ZE[this.e + 1] ^ (this.n[0] * 40503 + this.n[1] * 977); }
    set(q, v) { const o = this.b[q]; if (o) { const j = (o + 6) * 128 + q; this.z ^= Z[j]; this.y ^= Y[j]; } if (v) { const j = (v + 6) * 128 + q; this.z ^= Z[j]; this.y ^= Y[j]; } this.b[q] = v; }
    attacked(s, by) {
      if (s < 0) return false; const b = this.b, X = this.X; for (const d of by > 0 ? [15, 17] : [-15, -17]) { const x = s + d; if (!X[x + 128] && b[x] === by) return true; }
      for (const d of KN) { const x = s + d; if (!X[x + 128] && b[x] === 2 * by) return true; }
      for (let i = 0; i < 8; i++) { const d = AL[i]; let x = s + d, n = 1; while (!X[x + 128]) { const p = b[x] * by; if (b[x]) { if (p === 5 || (i < 4 ? p === 3 : p === 4) || n === 1 && p === 6) return true; break; } x += d; n++; } }
      return false;
    }
    check(side = this.t) { return this.attacked(this.k[side > 0 ? 0 : 1], -side); }
    /* move: { f, t, p piece, x captured, q promotion, s special: 1 double 2 en passant 3 castle }; a castle also has kt (king goes to), r and rt (rook) */
    pseudo(capsOnly) {
      const b = this.b, t = this.t, X = this.X, out = []; const add = (f, to, s = 0) => out.push({ f, t: to, p: b[f], x: b[to], q: 0, s });
      for (let f = 0; f < 120; f++) {
        if (f & 136) { f += 7; continue; } const v = b[f] * t; if (v <= 0) continue;
        if (v === 1) {
          const d = -16 * t, last = (f + d) >> 4 === (t > 0 ? this.top : 7); const pawn = (to, s) => { if (last) for (const q of [5, 4, 3, 2]) out.push({ f, t: to, p: b[f], x: b[to], q: q * t, s: 0 }); else add(f, to, s); };
          if (!X[f + d + 128] && !b[f + d] && (!capsOnly || last)) { pawn(f + d); if (!capsOnly && !this.top && f >> 4 === (t > 0 ? 6 : 1) && !b[f + 2 * d]) add(f, f + 2 * d, 1); }
          for (const s of [d - 1, d + 1]) { const x = f + s; if (X[x + 128]) continue; if (b[x] * t < 0) pawn(x); else if (x === this.e) add(f, x, 2); }
        } else if (v === 2 || v === 6) {
          for (const d of v === 2 ? KN : AL) { const x = f + d; if (!X[x + 128] && (capsOnly ? b[x] * t < 0 : b[x] * t <= 0)) add(f, x); }
          if (v === 6 && !capsOnly) { const o = t > 0 ? 0 : 2; if (this.c & 3 << o && !this.attacked(f, -t)) for (const j of [0, 1]) if (this.c & 1 << o + j) this.castle(f, this.rk[o + j], j, out); }
        } else for (const d of v === 3 ? DI : v === 4 ? ST : AL) for (let x = f + d; !X[x + 128]; x += d) { if (!b[x]) { if (!capsOnly) add(f, x); } else { if (b[x] * t < 0) add(f, x); break; } }
      }
      return out;
    }
    castle(f, r, j, out) { const row = f & 112, kt = row + (j ? 2 : 6), rt = row + (j ? 3 : 5), lo = Math.min(f, r, kt, rt), hi = Math.max(f, r, kt, rt); for (let q = lo; q <= hi; q++) if (q !== f && q !== r && this.b[q]) return; for (let q = Math.min(f, kt); q <= Math.max(f, kt); q++) if (q !== f && this.attacked(q, -this.t)) return; out.push({ f, t: this.v === '960' ? r : kt, p: this.b[f], x: 0, q: 0, s: 3, kt, r, rt }); }
    make(m) { /* returns false, with nothing changed, when it leaves the own king in check */
      const t = this.t; this.hs.push(this.id()); this.u.push([m, this.c, this.e, this.h, this.n[0], this.n[1], this.z, this.y]);
      if (m.s === 3) { this.set(m.f, 0); this.set(m.r, 0); this.set(m.kt, 6 * t); this.set(m.rt, 4 * t); this.k[t > 0 ? 0 : 1] = m.kt; }
      else { this.set(m.f, 0); this.set(m.t, m.q || m.p); if (m.s === 2) this.set(m.t + 16 * t, 0); if (m.p === 6 * t) this.k[t > 0 ? 0 : 1] = m.t; }
      this.e = m.s === 1 ? (m.f + m.t) / 2 : -1; this.h = m.x || m.p === t || m.s === 2 ? 0 : this.h + 1; this.c &= ~(this.lose[m.f] | this.lose[m.t]);
      this.t = -t; this.z ^= ZT; if (this.attacked(this.k[t > 0 ? 0 : 1], -t)) { this.undo(); return false; } if (this.v === 'three' && this.check()) this.n[t > 0 ? 0 : 1]++; return true;
    }
    undo() { const b = this.b, [m, c, e, h, w, l, z, y] = this.u.pop(); this.hs.pop(); const t = this.t = -this.t; this.c = c; this.e = e; this.h = h; this.n[0] = w; this.n[1] = l; if (m.s === 3) { b[m.kt] = b[m.rt] = 0; b[m.f] = m.p; b[m.r] = 4 * t; } else { b[m.f] = m.p; b[m.t] = m.x; if (m.s === 2) b[m.t + 16 * t] = -t; } if (m.p === 6 * t) this.k[t > 0 ? 0 : 1] = m.f; this.z = z; this.y = y; }
    legal() { return this.pseudo(false).filter(m => { if (!this.make(m)) return false; this.undo(); return true; }); }
    key() { let s = ''; for (let i = 0; i < 120; i++) { if (i & 136) { i += 7; continue; } const v = this.b[i]; s += v ? (v > 0 ? L[v].toUpperCase() : L[-v]) : '.'; } const ep = this.e >= 0 && this.legal().some(m => m.s === 2) ? this.e : '-'; return s + this.t + this.c + ep + (this.v === 'three' ? this.n.join('+') : ''); }
    /* moves that count: adds to the position history */
    play(m) { if (!this.make(m)) return false; this.keys.push(this.key()); return true; }
    back() { this.undo(); this.keys.pop(); }
    thin() { if (this.v === 'hill') return false; const w = []; for (let i = 0; i < 120; i++) { if (i & 136) { i += 7; continue; } const v = Math.abs(this.b[i]); if (!v || v === 6) continue; if (v === 1 || v > 3 || this.v === 'three') return false; w.push([v, (i >> 4) + i & 1]); } return w.length < 2 || w.every(x => x[0] === 3 && x[1] === w[0][1]); }
    /* can this side still win when the other one runs out of time? */
    armed(side) { let n = 0; for (let i = 0; i < 120; i++) { if (i & 136) { i += 7; continue; } const v = this.b[i] * side; if (v === 1 || v > 3 && v < 6) return true; if (v === 2 || v === 3) n++; } return n > 1 || this.v === 'hill' || this.v === 'three' && n > 0; }
    /* the special ways to win, for the side that has just moved */
    goal() { return this.v === 'hill' && HILL.includes(this.k[this.t > 0 ? 1 : 0]) ? 'hill' : this.v === 'three' && this.n[this.t > 0 ? 1 : 0] > 2 ? 'three' : null; }
    result() { if (!this.legal().length) return this.check() ? 'mate' : this.goal() || 'stalemate'; const w = this.goal(); if (w) return w; if (this.thin()) return 'material'; if (this.h >= 100) return 'fifty'; const k = this.keys[this.keys.length - 1]; if (this.keys.filter(x => x === k).length > 2) return 'repeat'; return null; }
    code(m) { return name(m.f) + name(m.t) + (m.q ? L[Math.abs(m.q)] : ''); }
    san(m) { if (m.s === 3) return this._sfx(m, m.kt > m.rt ? 'O-O' : 'O-O-O'); const p = Math.abs(m.p); let s = ''; if (p === 1) s = m.x || m.s === 2 ? name(m.f)[0] : ''; else { s = L[p].toUpperCase(); const o = this.legal().filter(x => x.p === m.p && x.t === m.t && x.f !== m.f && x.s !== 3); if (o.length) s += !o.some(x => (x.f & 7) === (m.f & 7)) ? name(m.f)[0] : !o.some(x => x.f >> 4 === m.f >> 4) ? name(m.f)[1] : name(m.f); } return this._sfx(m, s + (m.x || m.s === 2 ? 'x' : '') + name(m.t) + (m.q ? '=' + L[Math.abs(m.q)].toUpperCase() : '')); }
    _sfx(m, s) { this.make(m); const c = this.check(), n = c && !this.legal().length; this.undo(); return s + (n ? '#' : c ? '+' : ''); }
    find(code) { return this.legal().find(m => this.code(m) === code); }
    fen() { let s = ''; for (let r = 0; r < 8; r++) { let n = 0; for (let x = 0; x < 8; x++) { const v = this.b[r * 16 + x]; if (!v) { n++; continue; } s += (n || '') + (v > 0 ? L[v].toUpperCase() : L[-v]); n = 0; } s += (n || '') + (r < 7 ? '/' : ''); } return `${s} ${this.t > 0 ? 'w' : 'b'} ${'KQkq'.split('').filter((_, j) => this.c >> j & 1).join('') || '-'} ${this.e < 0 ? '-' : name(this.e)} ${this.h} ${Math.floor(this.u.length / 2) + 1}${this.v === 'three' ? ' ' + this.n.join('+') : ''}`; }
    perft(d) { if (!d) return 1; let n = 0; for (const m of this.pseudo(false)) if (this.make(m)) { n += this.perft(d - 1); this.undo(); } return n; }
  }
  /* a new board: { v kind, n number for 960, fen own position, odds piece letter taken from one side, os that side } */
  const open = (o = {}) => { let f = o.fen || (o.v === 'mini' ? MINI : START); if (o.v === '960' && !o.fen) { const r = row960(o.n | 0); f = `${r.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${r} w KQkq - 0 1`; } if (o.odds) { const l = o.os > 0 ? o.odds.toUpperCase() : o.odds, p = f.split('/'), i = o.os > 0 ? 7 : 0; p[i] = p[i].replace(l, '1'); f = p.join('/'); } return new Game(f, o.v || 'std'); };
  const fromMoves = (list, o) => { const g = open(o); for (const c of list) { const m = g.find(c); if (!m) throw new Error('Bad move ' + c); g.play(m); } return g; };

  /* ---------- computer player ---------- */
  const VAL = [0, 100, 320, 332, 500, 910, 0], mid = i => 3.5 - Math.max(Math.abs((i >> 4) - 3.5), Math.abs((i & 7) - 3.5)), mid5 = i => 2 - Math.max(Math.abs((i >> 4) - 5), Math.abs((i & 7) - 2)) + 1;
  /* characters: hunt = likes attacking the king, safe = looks after its own king, room = wants many moves, pawns = cares about pawns, rooks = loves open files, swap = trades pieces when it can */
  const STYLE = { plain: {}, tiger: { hunt: 2.6, safe: .5 }, tortoise: { safe: 2.2, hunt: .3, pawns: 1.4 }, rabbit: { room: 2.4, hunt: 1.4, fast: true }, elephant: { rooks: 2.4, swap: 14 }, fox: { knights: 26, hunt: 1.6, room: 1.4 }, owl: { pawns: 1.8, room: 1.3, safe: 1.3 } };
  const evaluate = (g, S = {}) => {
    const b = g.b, X = g.X, files = [new Uint8Array(10), new Uint8Array(10)], near = [0, 0], { hunt = 1, safe: care = 1, room = 1, pawns = 1, rooks = 1, knights = 0 } = S, M = g.top ? mid5 : mid; let s = 0, heavy = 0, bw = 0, bb = 0;
    for (let i = 0; i < 120; i++) { if (i & 136) { i += 7; continue; } const v = b[i]; if (v === 1) files[0][(i & 7) + 1]++; else if (v === -1) files[1][(i & 7) + 1]++; else if (v && v !== 6 && v !== -6) { heavy += VAL[v < 0 ? -v : v]; const k = g.k[v > 0 ? 1 : 0]; if (k >= 0) { const d = Math.max(Math.abs((k >> 4) - (i >> 4)), Math.abs((k & 7) - (i & 7))); if (d < 5) near[v > 0 ? 0 : 1] += (5 - d) * (v === 5 || v === -5 ? 3 : 2); } } }
    const end = Math.max(0, 1 - heavy / 5000);
    for (let i = 0; i < 120; i++) {
      if (i & 136) { i += 7; continue; } const v = b[i]; if (!v) continue; const w = v > 0, p = w ? v : -v, y = w ? 7 - (i >> 4) : (i >> 4) - g.top, x = i & 7, c = M(i); let q = VAL[p];
      if (p === 1) { const own = files[w ? 0 : 1], opp = files[w ? 1 : 0]; let a = 0; if (own[x + 1] > 1) a -= 12; if (!own[x] && !own[x + 2]) a -= 13; if (!opp[x] && !opp[x + 1] && !opp[x + 2]) a += 8 + y * y * (1.5 + end * 2); q += y * y * (1 + end * 2.2) + (x > 1 && x < 6 ? c * 5 : 0) + a * pawns; if (y === 1 && (x === 3 || x === 4)) q -= 14; }
      else if (p === 2) q += c * 11 - 14 - (y === 0 ? 12 : 0) + knights; else if (p === 3) { w ? bw++ : bb++; q += c * 6 - (y === 0 ? 12 : 0); let n = 0; for (const d of DI) for (let k = i + d; !X[k + 128]; k += d) { n++; if (b[k]) break; } q += n * 3 * room; }
      else if (p === 4) { const own = files[w ? 0 : 1], opp = files[w ? 1 : 0]; let a = y === 6 ? 22 : 0; if (!own[x + 1]) a += opp[x + 1] ? 10 : 22; q += a * rooks; } else if (p === 5) q += c * 3 * room - (heavy > 5200 && y > 1 ? 10 : 0);
      else { const f = w ? -16 : 16; let safe = y === 0 ? (x > 5 || x < 3 ? 34 : -4) : -22 * y; for (const d of [-1, 0, 1]) { const k = i + f + d; if (!X[k + 128] && b[k] === (w ? 1 : -1)) safe += 11; } q += safe * (1 - end) * care + c * 13 * end; if (g.v === 'hill') q += c * 45; }
      s += w ? q : -q;
    }
    s += (near[0] - near[1]) * hunt * (1 - end * .7); if (g.v === 'three') s += (g.n[0] ** 2 - g.n[1] ** 2) * 110;
    /* bare king: push it to the edge and walk closer */
    if (heavy < 1500 && Math.abs(s) > 350 && g.k[0] >= 0 && g.k[1] >= 0) { const l = g.k[s > 0 ? 1 : 0], a = g.k[s > 0 ? 0 : 1], d = Math.max(Math.abs((l >> 4) - (a >> 4)), Math.abs((l & 7) - (a & 7))); s += Math.sign(s) * ((3 - M(l)) * 14 + (7 - d) * 9); }
    if (bw > 1) s += 32; if (bb > 1) s -= 32; return Math.round(s * g.t) + 8;
  };
  const STOP = {}, SIZE = 1 << 17; let TK = null, TV, TM, TI;
  const think = (g, { depth, ms, noise = 0, slip = 0, style = '', not = '' }) => {
    const S = STYLE[style] || {}, end = Date.now() + ms, hist = new Int32Array(128 * 128), kill = []; let nodes = 0, best = null, score = 0; const base = g.u.length; if (!TK) { TK = new Int32Array(SIZE); TV = new Int16Array(SIZE); TM = new Int32Array(SIZE); TI = new Uint8Array(SIZE); } TK.fill(0); TI.fill(0);
    const pack = m => m.f | m.t << 7 | (m.q < 0 ? -m.q : m.q) << 14;
    const order = (l, first, ply) => { for (const m of l) { const c = m.f | m.t << 7 | (m.q < 0 ? -m.q : m.q) << 14; m.o = c === first ? 1e9 : m.x ? 1e6 + VAL[m.x < 0 ? -m.x : m.x] * 10 - (m.p < 0 ? -m.p : m.p) : m.q ? 9e5 : kill[ply] === m.f * 128 + m.t ? 8e5 : hist[m.f * 128 + m.t]; } return l.sort((a, b) => b.o - a.o); };
    const quiet = (a, b, d) => { if ((++nodes & 511) === 0 && Date.now() > end) throw STOP; const s = evaluate(g, S); if (s >= b) return s; if (s > a) a = s; if (d > 8) return a; for (const m of order(g.pseudo(true), -1, 99)) { if (!m.q && s + VAL[Math.abs(m.x)] + 180 < a) continue; if (!g.make(m)) continue; const v = -quiet(-b, -a, d + 1); g.undo(); if (v >= b) return v; if (v > a) a = v; } return a; };
    const search = (d, a, b, ply, nul) => {
      if ((++nodes & 511) === 0 && Date.now() > end) throw STOP; if (g.v !== 'std' && g.goal()) return -10000 + ply; if (g.h >= 100 || g.thin()) return 0; const key = g.id(); for (let i = g.hs.length - 2, n = 0; i >= 0 && n < g.h; i -= 2, n += 2) if (g.hs[i] === key) return 0;
      const chk = g.check(); if (chk) d++; if (d <= 0) return quiet(a, b, 0); const a0 = a, slot = (key ^ g.y) & SIZE - 1, sig = g.y ^ key >>> 9 || 1; let hint = -1;
      if (TK[slot] === sig) { hint = TM[slot]; const i = TI[slot]; if (i >> 2 >= d && ply > 0) { let v = TV[slot]; if (v > 9000) v -= ply; else if (v < -9000) v += ply; const k = i & 3; if (k === 1 || k === 2 && v >= b || k === 3 && v <= a) return v; } }
      if (nul && !chk && d > 2 && Math.abs(b) < 9000 && g.b.some(v => v * g.t > 1 && v * g.t < 6)) { const e = g.e; g.e = -1; g.t = -g.t; g.z ^= ZT; let v; try { v = -search(d - 3, -b, -b + 1, ply + 1, false); } finally { g.t = -g.t; g.e = e; g.z ^= ZT; } if (v >= b) return b; }
      let any = false, i = 0, top = 0, bv = -20000; for (const m of order(g.pseudo(false), hint, ply)) { if (!g.make(m)) continue; any = true; let v; const late = i++ > 3 && d > 2 && !m.x && !m.q && !chk; if (late && (v = -search(d - 2, -a - 1, -a, ply + 1, true)) <= a) { g.undo(); if (v > bv) bv = v; continue; } if (i > 1 && !late && b - a > 1) { v = -search(d - 1, -a - 1, -a, ply + 1, true); if (v > a && v < b) v = -search(d - 1, -b, -a, ply + 1, true); } else v = -search(d - 1, -b, -a, ply + 1, true); g.undo(); if (v > bv) { bv = v; top = pack(m); } if (v > a) { a = v; if (a >= b) { if (!m.x) { kill[ply] = m.f * 128 + m.t; hist[m.f * 128 + m.t] += d * d; } break; } } }
      if (!any) return chk ? -10000 + ply : 0; let sv = a > a0 ? a : a0; if (sv > 9000) sv += ply; else if (sv < -9000) sv -= ply; TK[slot] = sig; TV[slot] = sv; TM[slot] = top; TI[slot] = Math.min(d, 60) << 2 | (a >= b ? 2 : a > a0 ? 1 : 3); return a;
    };
    const roots = g.legal().filter(m => !not || !g.code(m).startsWith(not)); if (!roots.length) return null; for (let i = roots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [roots[i], roots[j]] = [roots[j], roots[i]]; }
    if (slip && Math.random() < slip) return { m: roots[0], score: 0, depth: 0, nodes };
    const jit = roots.map(m => (Math.random() - .5) * 2 * noise + (S.swap && m.x && Math.abs(m.x) > 1 ? S.swap : 0)), rep = roots.map(m => { g.play(m); const k = g.keys[g.keys.length - 1], n = g.keys.filter(x => x === k).length; g.back(); return n > 1; }); let done = 0;
    /* when time runs out in the middle of a line, everything goes back to how it was */
    const was = [g.b.slice(), [...g.k], g.t, g.c, g.e, g.h, [...g.n], g.z, g.y], tidy = () => { g.b.set(was[0]); g.u.length = g.hs.length = base; [, , g.t, g.c, g.e, g.h, , g.z, g.y] = was; g.k = [...was[1]]; g.n = [...was[6]]; };
    try { for (let d = 1; d <= depth; d++) { let a = -20000, top = null; const list = order(roots.map((m, i) => ({ ...m, j: jit[i], dup: rep[i] })), best ? pack(best) : -1, 0); for (const m of list) { g.make(m); const v = (m.dup ? 0 : -search(d - 1, -20000, noise || S.swap ? 20000 : -a, 1, true)) + m.j; g.undo(); if (v > a) { a = v; top = m; } } best = top; score = a; done = d; if (Math.abs(a) > 9000 && d > 10000 - Math.abs(a)) break; } }
    catch (e) { if (e !== STOP) throw e; tidy(); }
    return { m: best || roots[0], score: Math.round(score), depth: done, nodes };
  };
  const LEVEL = { beginner: { depth: 1, ms: 300, noise: 150, slip: .38 }, easy: { depth: 1, ms: 400, noise: 70, slip: .18 }, casual: { depth: 2, ms: 700, noise: 40, slip: .07 }, medium: { depth: 3, ms: 1500, noise: 12 }, club: { depth: 5, ms: 900, noise: 6 }, hard: { depth: 20, ms: 1000 }, expert: { depth: 30, ms: 2200 }, master: { depth: 40, ms: 4200 }, hint: { depth: 20, ms: 900 }, look: { depth: 20, ms: 160 }, guard: { depth: 4, ms: 260 } };
  /* does the side to move force mate in n moves? returns the first moves that do */
  const forces = (g, n, one = false) => { const r = []; for (const m of g.legal()) { g.make(m); const l = g.legal(); let ok; if (!l.length) ok = g.check(); else if (n < 2 || n === 2 && !g.check() && l.length > 14) ok = false; else ok = l.every(x => { g.make(x); const y = forces(g, n - 1, true).length > 0; g.undo(); return y; }); g.undo(); if (ok) { r.push(m); if (one) return r; } } return r; };
  /* what a move does, in words: [short name, sentence, squares it is about] */
  const FULL = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], W = [0, 1, 3, 3, 5, 9, 99], abs = Math.abs;
  const hits = (g, q) => { const t = g.t, e = g.e; g.t = Math.sign(g.b[q]); g.e = -1; const r = [...new Set(g.pseudo(true).filter(m => m.f === q && m.x).map(m => m.t))]; g.t = t; g.e = e; return r; };
  const line = (g, q, d) => { const r = []; for (let x = q + d; !g.X[x + 128] && r.length < 2; x += d) if (g.b[x]) r.push(x); return r; };
  const about = (g, m) => {
    const me = g.t, p = abs(m.p), who = q => FULL[abs(g.b[q])] + ' on ' + name(q), list = l => l.map(who).join(' and the '), had = {}; for (let q = 0; q < 128; q++) if (!(q & 136) && g.b[q] * me > 2 && g.b[q] * me < 6 && q !== m.f) had[q] = hits(g, q);
    const danger = p < 6 && g.attacked(m.f, -me), loose = m.x && !(g.make(m) && [g.attacked(m.t, -me), g.undo()][0]), start = g.u.length < 20, home = m.f >> 4 === (me > 0 ? 7 : 0); if (!g.make(m)) return ['', 'It is not allowed.', []];
    const v = abs(g.b[m.t]), chk = g.check(), big = q => abs(g.b[q]) === 6 || W[abs(g.b[q])] > W[v] || W[abs(g.b[q])] > 2 && !g.attacked(q, -me), own = m.s === 3 ? [] : hits(g, m.t).filter(big), open = [];
    for (const q in had) for (const x of hits(g, +q)) if (!had[q].includes(x) && W[abs(g.b[x])] > 2) open.push([+q, x]); let r = null;
    if (chk && !g.legal().length) r = ['mate', 'It is checkmate: the king is attacked and has no way out.', [g.k[me > 0 ? 1 : 0]]]; else if (g.goal() === 'hill') r = ['goal', 'The king reaches the middle and wins.', [m.t]]; else if (g.goal() === 'three') r = ['goal', 'It is the third check and wins the game.', [g.k[me > 0 ? 1 : 0]]];
    else if (m.q) r = ['promo', `The pawn becomes a ${FULL[abs(m.q)]}.`, [m.t]];
    else if (open.length) r = ['open', `It opens the line for the ${who(open[0][0])}, which now attacks the ${who(open[0][1])}.`, [open[0][1]]];
    else if (own.length > 1) r = ['fork', `A fork: the ${FULL[v]} attacks the ${list(own.slice(0, 2))} at the same time.`, own.slice(0, 2)];
    else if (v > 2 && v < 6) for (const d of v === 3 ? DI : v === 4 ? ST : AL) { const [a, b] = line(g, m.t, d); if (b === undefined || g.b[a] * me > 0 || g.b[b] * me > 0) continue; const A = W[abs(g.b[a])], B = W[abs(g.b[b])]; if (A > 2 && B > A && (B === 99 || B > W[v])) r = ['pin', `A pin: the ${who(a)} cannot move without giving up the ${who(b)}.`, [a, b]]; else if (A > B && B > 2 && (A === 99 || A > W[v])) r = ['skewer', `A skewer: the ${who(a)} must move away, and the ${who(b)} behind it falls.`, [a, b]]; if (r) break; }
    if (!r && loose) r = ['guard', `The ${FULL[abs(m.x)]} on ${name(m.t)} is not protected, so you can take it.`, [m.t]]; if (!r && m.x && W[abs(m.x)] > W[p]) r = ['guard', `You take a ${FULL[abs(m.x)]} with a ${FULL[p]}, which is worth less.`, [m.t]];
    if (!r && own.length) r = ['threat', `It attacks the ${who(own[0])}${chk ? '' : ', and that is hard to protect'}.`, own]; if (!r && m.s === 3) r = ['castle', 'It brings the king to a safe corner and the rook into play.', [m.kt]]; if (!r && danger) r = ['save', `Your ${FULL[p]} on ${name(m.f)} is attacked. This brings it to a better place.`, [m.f]]; if (!r && m.x) r = ['take', `It trades your ${FULL[p]} for a ${FULL[abs(m.x)]}.`, [m.t]]; if (!r && chk) r = ['check', 'It gives check and makes the king move or hide.', [g.k[me > 0 ? 1 : 0]]];
    if (!r && start && home && (p === 2 || p === 3)) r = ['develop', `It brings the ${FULL[p]} out, so that it can help.`, [m.t]]; if (!r && p === 1 && HILL.includes(m.t)) r = ['centre', 'It takes space in the middle of the board.', [m.t]]; g.undo(); return r || ['quiet', `The ${FULL[p]} is more useful there.`, [m.t]];
  };
  root.ApneChess = { Game, about, FULL, WORTH: W, think, LEVEL, STYLE, VAL, HILL, open, fromMoves, forces, evaluate, name, at };
  if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => { const { id, level, moves, start, style, ms } = e.data, g = fromMoves(moves, start), r = think(g, { ...LEVEL[level], ...(style ? { style } : {}), ...(ms ? { ms: Math.min(ms, LEVEL[level].ms) } : {}) }); postMessage({ id, move: r && g.code(r.m), score: r ? r.score * g.t : 0, depth: r ? r.depth : 0 }); };
})(typeof self !== 'undefined' ? self : globalThis);
