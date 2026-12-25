/* Solitaire rules for Apne Games: Klondike, Spider, FreeCell, Pyramid and TriPeaks, with a solver for each. No screen code here.
   Card = 0..103, rank = c % 13 (0 = ace). A move is [card, place]; '.' stands for the stock. Runs in the page and in a worker. */
(() => {
  'use strict';
  const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', rank = c => c % 13, last = a => a[a.length - 1], N = n => [...Array(n).keys()], sum = a => a.reduce((x, y) => x + y, 0);
  const suit = c => (c / 13 | 0) % 4, red = c => suit(c) % 2 === 1;
  /* the same seed gives the same cards on every device */
  const shuffle = (a, seed) => { let x = seed | 0; const r = () => { x = x + 0x6D2B79F5 | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* smallest first */
  class Heap { constructor() { this.a = []; } push(k, v) { const a = this.a; let i = a.length; a.push([k, v]); while (i) { const p = i - 1 >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, r = a[0], e = a.pop(); if (a.length) { a[0] = e; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c][0] < a[m][0]) m = c; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return r[1]; } get size() { return this.a.length; } }
  /* best position first: next(x) lists [move, position], worth(x) is 0 for a finished game and grows with the work left */
  const search = (from, next, worth, key, limit, weight) => {
    const seen = new Set([key(from)]), heap = new Heap(); heap.push(0, { x: from, up: null, m: null, d: 0 }); let n = 0;
    while (heap.size && n++ < limit) for (let node = heap.pop(), i = 0, list = next(node.x); i < list.length; i++) {
      const [m, x] = list[i], k = key(x); if (seen.has(k)) continue; seen.add(k); const w = worth(x), e = { x, up: node, m, d: node.d + 1 };
      if (w === 0) { const out = []; for (let z = e; z.up; z = z.up) out.push(...[...z.m].reverse()); return out.reverse(); } heap.push(w * weight + e.d, e);
    }
    return null;
  };

  /* ---------------------------------------------------------------- Klondike */
  const klondike = {
    deck: seed => shuffle(N(52), seed),
    make(deck, draw, lim = 0) { const d = [...deck], t = []; for (let i = 0; i < 7; i++) t.push({ down: d.splice(0, i), up: d.splice(0, 1) }); return { deck: [...deck], draw, stock: d, waste: [], f: [0, 0, 0, 0], t, score: 0, moves: 0, hints: 0, log: '', ...(lim ? { lim, turn: 0 } : {}) }; },
    fitsF: (s, c) => s.f[suit(c)] === rank(c),
    fitsT: (s, c, i) => { const top = last(s.t[i].up); return top === undefined ? rank(c) === 12 : red(top) !== red(c) && rank(top) === rank(c) + 1; },
    find(s, c) { if (last(s.waste) === c) return { from: 'w', cards: [c] }; if (s.f[suit(c)] === rank(c) + 1) return { from: 'f', cards: [c] }; for (let i = 0; i < 7; i++) { const k = s.t[i].up.indexOf(c); if (k >= 0) return { from: i, cards: s.t[i].up.slice(k) }; } return null; },
    ok(s, c, to, p = this.find(s, c)) { return !!p && p.from !== to && (to === 'f' ? p.cards.length === 1 && p.from !== 'f' && this.fitsF(s, c) : N(7).includes(to) && this.fitsT(s, c, to)); },
    move(s, c, to) {
      const p = this.find(s, c); if (!this.ok(s, c, to, p)) return false;
      if (p.from === 'w') s.waste.pop(); else if (p.from === 'f') s.f[suit(c)]--; else { const col = s.t[p.from]; col.up.length -= p.cards.length; if (!col.up.length && col.down.length) { col.up.push(col.down.pop()); s.score += 5; } }
      if (to === 'f') { s.f[suit(c)]++; s.score += 10; } else { s.t[to].up.push(...p.cards); s.score += p.from === 'w' ? 5 : p.from === 'f' ? -15 : 0; }
      s.score = Math.max(0, s.score); s.moves++; return true;
    },
    left: s => s.stock.length > 0 || s.waste.length > 0 && (!s.lim || s.turn + 1 < s.lim),
    draw(s) {
      if (s.stock.length) s.waste.push(...s.stock.splice(-s.draw).reverse());
      else if (this.left(s)) { s.stock = s.waste.reverse(); s.waste = []; if (s.lim) s.turn++; s.score = Math.max(0, s.score - (s.draw === 1 ? 50 : 15)); } else return false;
      s.moves++; return true;
    },
    won: s => s.f.every(n => n === 13), home: s => sum(s.f) / 52,
    targets(s, c) { const p = this.find(s, c); if (!p) return []; const t = N(7).filter(i => this.ok(s, c, i, p) && !(rank(c) === 12 && p.from !== 'w' && p.from !== 'f' && !s.t[p.from].down.length && p.cards.length === s.t[p.from].up.length)); t.sort((a, b) => !s.t[a].up.length - !s.t[b].up.length); return this.ok(s, c, 'f', p) ? ['f', ...t] : t; },
    canFinish(s) { return !this.won(s) && s.t.every(c => !c.down.length) && (s.draw === 1 && !s.lim || !s.stock.length && s.waste.length < 2); },
    /* cards of the stock that can still come up, with the number of draws each one needs */
    reach(K, p, draw, turns) { const out = [], seen = new Set(), add = (i, n) => { if (i >= 0 && i < K.length && !seen.has(i)) { seen.add(i); out.push([i, n]); } }; if (p) add(p - 1, 0); let n = 0; for (let q = p; q < K.length;) { q = Math.min(K.length, q + draw); add(q - 1, ++n); } if (turns > 0 && p + K.length) { n++; for (let q = 0; q < K.length;) { q = Math.min(K.length, q + draw); add(q - 1, ++n); } } return out; },
    talon: s => ({ K: [...s.waste, ...[...s.stock].reverse()], p: s.waste.length, turns: s.lim ? s.lim - 1 - s.turn : 9 }),
    safe(s, c) { return this.fitsF(s, c) && (rank(c) < 2 || N(4).filter(u => u % 2 !== suit(c) % 2).every(u => s.f[u] >= rank(c))); },
    tops: s => [...(s.waste.length ? [last(s.waste)] : []), ...s.t.map(x => last(x.up)).filter(c => c !== undefined)],
    /* a move that brings the game forward, without looking ahead */
    useful(s) {
      const w = last(s.waste);
      for (const x of s.t) { const c = last(x.up); if (c !== undefined && this.fitsF(s, c)) return [c, 'f']; } if (w !== undefined && this.fitsF(s, w)) return [w, 'f'];
      for (let i = 0; i < 7; i++) { const c = s.t[i].up[0]; if (c === undefined || rank(c) === 12 && !s.t[i].down.length) continue; for (let j = 0; j < 7; j++) if (i !== j && this.fitsT(s, c, j)) return [c, j]; }
      if (w !== undefined) for (let j = 0; j < 7; j++) if (this.fitsT(s, w, j)) return [w, j];
      for (let i = 0; i < 7; i++) for (let k = 1; k < s.t[i].up.length; k++) if (this.fitsF(s, s.t[i].up[k - 1])) for (let j = 0; j < 7; j++) if (i !== j && this.fitsT(s, s.t[i].up[k], j)) return [s.t[i].up[k], j];
      const { K, p, turns } = this.talon(s); return this.reach(K, p, s.draw, turns).some(([i, n]) => n && (this.fitsF(s, K[i]) || N(7).some(j => this.fitsT(s, K[i], j)))) ? '.' : null;
    },
    /* one way to win from here, or null. Looks at the hidden cards too. */
    solve(s, limit = 4000) {
      const seen = new Set(), path = [], F = this; let n = 0; const { K, p, turns } = this.talon(s);
      const go = z => {
        if (z.f.every(x => x === 13)) return true; if (++n > limit || path.length > 220) return false;
        const k = z.f.join() + '|' + z.t.map(c => c.down.length + ':' + c.up.join('.')).sort().join('/') + (z.draw > 1 || s.lim ? '|' + z.p + '|' + z.turns : ''); if (seen.has(k)) return false; seen.add(k);
        const mv = [], low = Math.min(...z.f);
        for (let i = 0; i < 7; i++) { const c = last(z.t[i].up); if (c !== undefined && F.fitsF(z, c)) mv.push([rank(c) <= low + 1 ? 100 : 60 + (z.t[i].up.length === 1 && z.t[i].down.length ? 20 : 0), i, c, 'f', 0]); }
        const R = F.reach(z.K, z.p, z.draw, z.turns); for (const [i, d] of R) if (F.fitsF(z, z.K[i])) mv.push([(rank(z.K[i]) <= low + 1 && z.draw === 1 && !s.lim ? 99 : 50) - d * .1, 'w', z.K[i], 'f', d, i]);
        for (let i = 0; i < 7; i++) z.t[i].up.forEach((c, x) => { if (x && !F.fitsF(z, z.t[i].up[x - 1]) || !x && !z.t[i].down.length && rank(c) === 12) return; let em = false; for (let j = 0; j < 7; j++) if (j !== i && F.fitsT(z, c, j)) { if (!z.t[j].up.length) { if (em) continue; em = true; } mv.push([x ? 15 : 70 + z.t[i].down.length, i, c, j, 0]); } });
        for (const [i, d] of R) { const c = z.K[i]; let em = false; for (let j = 0; j < 7; j++) if (F.fitsT(z, c, j)) { if (!z.t[j].up.length) { if (em) continue; em = true; } mv.push([30 + (rank(c) === 12 ? 5 : 0) - d * .1, 'w', c, j, d, i]); } }
        mv.sort((a, b) => b[0] - a[0]);
        for (const [w, from, c, to, d, at] of mv) {
          const y = { ...z, t: [...z.t], f: [...z.f] }; let run = [c];
          if (from === 'w') { const over = z.p + d * z.draw >= z.K.length + z.draw && d > 0; y.K = z.K.filter((_, i) => i !== at); y.p = at; if (over) y.turns--; } else { const o = z.t[from], x = o.up.indexOf(c); run = o.up.slice(x); y.t[from] = x || !o.down.length ? { down: o.down, up: o.up.slice(0, x) } : { down: o.down.slice(0, -1), up: [last(o.down)] }; }
          if (to === 'f') y.f[suit(c)]++; else y.t[to] = { down: y.t[to].down, up: [...y.t[to].up, ...run] };
          path.push([c, to, d]); if (go(y)) return true; path.pop(); if (n > limit) return false; if (w === 100) return false;
        }
        return false;
      };
      return go({ t: s.t.map(c => ({ down: [...c.down], up: [...c.up] })), f: [...s.f], K, p, turns, draw: s.draw }) ? path.flatMap(([c, to, d]) => [...Array(d).fill('.'), [c, to]]) : null;
    }
  };

  /* ---------------------------------------------------------------- Spider: two packs in 1, 2 or 4 suits */
  const spider = {
    suit: (s, c) => { const x = c / 13 | 0; return s.suits === 1 ? 0 : s.suits === 2 ? x % 2 : x % 4; },
    make(seed, suits) { const d = shuffle(N(104), seed), t = N(10).map(i => { const n = i < 4 ? 6 : 5, a = d.splice(0, n); return { down: a.slice(0, -1), up: a.slice(-1) }; }); return { seed, suits, t, stock: d, done: [], score: 500, moves: 0 }; },
    /* cards that move together: one suit, going down by one */
    run(s, i) { const u = s.t[i].up; let k = u.length - 1; while (k > 0 && rank(u[k - 1]) === rank(u[k]) + 1 && this.suit(s, u[k - 1]) === this.suit(s, u[k])) k--; return k; },
    find(s, c) { for (let i = 0; i < 10; i++) { const k = s.t[i].up.indexOf(c); if (k >= 0) return k >= this.run(s, i) ? { from: i, cards: s.t[i].up.slice(k) } : null; } return null; },
    ok(s, c, to, p = this.find(s, c)) { if (!p || p.from === to || !s.t[to]) return false; const top = last(s.t[to].up); return top === undefined || rank(top) === rank(c) + 1; },
    clear(s) { for (const x of s.t) { const u = x.up; if (u.length > 12 && rank(last(u)) === 0) { const r = u.slice(-13); if (r.every((c, i) => rank(c) === 12 - i && this.suit(s, c) === this.suit(s, r[0]))) { u.length -= 13; s.done.push(r); s.score += 100; if (!u.length && x.down.length) u.push(x.down.pop()); } } } },
    move(s, c, to) { const p = this.find(s, c); if (!this.ok(s, c, to, p)) return false; const a = s.t[p.from]; a.up.length -= p.cards.length; if (!a.up.length && a.down.length) a.up.push(a.down.pop()); s.t[to].up.push(...p.cards); s.score = Math.max(0, s.score - 1); s.moves++; this.clear(s); return true; },
    left: s => s.stock.length > 0, blocked: s => s.stock.length > 0 && s.t.some(x => !x.up.length),
    draw(s) { if (!s.stock.length || this.blocked(s)) return false; for (const x of s.t) x.up.push(s.stock.pop()); s.score = Math.max(0, s.score - 1); s.moves++; this.clear(s); return true; },
    won: s => s.done.length === 8, home: s => s.done.length / 8,
    good(s, c, i) { const top = last(s.t[i].up); return top === undefined ? 0 : this.suit(s, top) === this.suit(s, c) ? 2 : 1; },
    targets(s, c) { const p = this.find(s, c); return !p ? [] : N(10).filter(i => this.ok(s, c, i, p) && (s.t[i].up.length || p.cards.length < s.t[p.from].up.length || s.t[p.from].down.length)).sort((a, b) => this.good(s, c, b) - this.good(s, c, a) || s.t[b].up.length - s.t[a].up.length); },
    canFinish: () => false,
    /* the value of a move that brings the game forward, or 0 */
    value(s, i, k, j) {
      const u = s.t[i].up, c = u[k], g = this.good(s, c, j), under = u[k - 1], breaks = k > 0 && rank(under) === rank(c) + 1 && this.suit(s, under) === this.suit(s, c); if (breaks) return 0;
      if (g === 2) return 50 + u.length - k; const opens = k === 0 && s.t[i].down.length ? 30 - s.t[i].down.length : 0, empties = k === 0 && !s.t[i].down.length ? 26 : 0;
      if (g === 1) return opens || empties || (k > 0 && rank(under) !== rank(c) + 1 ? 12 : 0); return opens ? opens - 12 : k > 0 && rank(under) !== rank(c) + 1 ? 6 : 0;
    },
    useful(s) { let b = null, v = 0; for (let i = 0; i < 10; i++) { const u = s.t[i].up; if (!u.length) continue; const r = this.run(s, i); for (let k = r; k < u.length; k++) for (let j = 0; j < 10; j++) if (this.ok(s, u[k], j)) { const x = this.value(s, i, k, j); if (x > v) { v = x; b = [u[k], j]; } } } if (b) return b; if (s.stock.length) return '.'; for (let i = 0; i < 10; i++) if (s.t[i].up.length) for (const c of s.t[i].up.slice(this.run(s, i))) if (this.targets(s, c).length) return null; return null; },
    /* keeps the best positions after every move, and deals the next row from the best of them */
    solve(s, width = 20, cap = 90000) {
      const F = this, key = z => z.t.map(x => x.down.length + ':' + x.up.map(c => rank(c) + F.suit(z, c) * 13).join('.')).sort().join('/');
      const copy = z => ({ suits: z.suits, t: z.t.map(x => ({ down: [...x.down], up: [...x.up] })), stock: [...z.stock], done: [...z.done], score: 0, moves: 0 });
      const worth = z => { let w = (8 - z.done.length) * 30; for (const x of z.t) { w += x.down.length * 4; const u = x.up; if (!u.length) w -= 5; for (let k = 1; k < u.length; k++) if (rank(u[k - 1]) !== rank(u[k]) + 1) w += 4; else if (F.suit(z, u[k - 1]) !== F.suit(z, u[k])) w += 1; } return w; };
      const trace = e => { const p = []; for (; e.up; e = e.up) p.push(e.m); return p.reverse(); }; let beam = [{ x: s, up: null, m: null, w: worth(s) }], n = 0;
      for (;;) {
        const pool = new Map(beam.map(e => [key(e.x), e])); let cur = beam;
        for (let step = 0; step < 60 && cur.length; step++) {
          const nx = [];
          for (const e of cur) {
            const z = e.x, em = z.t.findIndex(x => !x.up.length);
            for (let i = 0; i < 10; i++) { const u = z.t[i].up; if (!u.length) continue; const r = F.run(z, i); for (let k = r; k < u.length; k++) for (let j = 0; j < 10; j++) {
              if (i === j) continue; const top = last(z.t[j].up); if (top === undefined ? j !== em || !k && !z.t[i].down.length : rank(top) !== rank(u[k]) + 1) continue; if (k > r && !(top !== undefined && F.suit(z, top) === F.suit(z, u[k]))) continue;
              const y = copy(z); F.move(y, u[k], j); n++; const q = key(y); if (pool.has(q)) continue; const o = { x: y, up: e, m: [u[k], j], w: worth(y) }; if (y.done.length === 8) return trace(o); pool.set(q, o); nx.push(o);
            } }
          }
          nx.sort((a, b) => a.w - b.w); cur = nx.slice(0, width); if (n > cap) return null;
        }
        const next = [...pool.values()].filter(e => e.x.stock.length && !F.blocked(e.x)).sort((a, b) => a.w - b.w).slice(0, width); if (!next.length) return null;
        beam = next.map(e => { const y = copy(e.x); F.draw(y); return { x: y, up: e, m: '.', w: worth(y) }; }); const win = beam.find(e => e.x.done.length === 8); if (win) return trace(win);
      }
    }
  };

  /* ---------------------------------------------------------------- FreeCell */
  const freecell = {
    make(seed) { const d = shuffle(N(52), seed), t = N(8).map(() => ({ down: [], up: [] })); d.forEach((c, i) => t[i % 8].up.push(c)); return { seed, t, cells: [null, null, null, null], f: [0, 0, 0, 0], stock: [], score: 0, moves: 0 }; },
    run(s, i) { const u = s.t[i].up; let k = u.length - 1; while (k > 0 && rank(u[k - 1]) === rank(u[k]) + 1 && red(u[k - 1]) !== red(u[k])) k--; return k; },
    room(s, to) { const free = s.cells.filter(c => c === null).length, em = s.t.filter((x, i) => !x.up.length && i !== to).length; return (free + 1) * 2 ** em; },
    find(s, c) { const q = s.cells.indexOf(c); if (q >= 0) return { from: 'c' + q, cards: [c] }; for (let i = 0; i < 8; i++) { const k = s.t[i].up.indexOf(c); if (k >= 0) return k >= this.run(s, i) ? { from: i, cards: s.t[i].up.slice(k) } : null; } return null; },
    ok(s, c, to, p = this.find(s, c)) {
      if (!p || p.from === to) return false; if (to === 'f') return p.cards.length === 1 && s.f[suit(c)] === rank(c); if (/^c[0-3]$/.test(to)) return p.cards.length === 1 && s.cells[+to[1]] === null; if (!s.t[to]) return false;
      const top = last(s.t[to].up); return (top === undefined || red(top) !== red(c) && rank(top) === rank(c) + 1) && p.cards.length <= this.room(s, to);
    },
    move(s, c, to) { const p = this.find(s, c); if (!this.ok(s, c, to, p)) return false; if (p.from[0] === 'c') s.cells[+p.from[1]] = null; else s.t[p.from].up.length -= p.cards.length; if (to === 'f') { s.f[suit(c)]++; s.score += 10; } else if (to[0] === 'c') s.cells[+to[1]] = c; else s.t[to].up.push(...p.cards); s.moves++; return true; },
    left: () => false, draw: () => false, won: s => s.f.every(n => n === 13), home: s => sum(s.f) / 52,
    targets(s, c) { const p = this.find(s, c); if (!p) return []; const all = p.from[0] !== 'c' && p.cards.length === s.t[p.from].up.length, t = N(8).filter(i => this.ok(s, c, i, p) && (s.t[i].up.length || !all)).sort((a, b) => !s.t[a].up.length - !s.t[b].up.length), q = p.from[0] === 'c' ? -1 : s.cells.indexOf(null); return [...(this.ok(s, c, 'f', p) ? ['f'] : []), ...t, ...(q >= 0 && p.cards.length === 1 ? ['c' + q] : [])]; },
    tops: s => [...s.cells.filter(c => c !== null), ...s.t.map(x => last(x.up)).filter(c => c !== undefined)],
    safe(s, c) { return s.f[suit(c)] === rank(c) && (rank(c) < 2 || N(4).filter(u => u % 2 !== suit(c) % 2).every(u => s.f[u] >= rank(c))); },
    canFinish(s) { return !this.won(s) && s.t.every(x => x.up.every((c, i) => !i || rank(x.up[i - 1]) >= rank(c))); },
    useful(s) { const T = this.tops(s); for (const c of T) if (this.ok(s, c, 'f')) return [c, 'f']; for (let i = 0; i < 8; i++) { const u = s.t[i].up; if (!u.length) continue; const k = this.run(s, i), t = this.targets(s, u[k]).filter(j => typeof j === 'number' && s.t[j].up.length); if (t.length) return [u[k], t[0]]; } for (const c of s.cells) if (c !== null) { const t = this.targets(s, c).filter(j => typeof j === 'number'); if (t.length) return [c, t[0]]; } for (const c of T) { const t = this.targets(s, c); if (t.length) return [c, t[0]]; } return null; },
    solve(s, limit = 6000) {
      const F = this, copy = z => ({ t: z.t.map(x => ({ down: [], up: [...x.up] })), cells: [...z.cells], f: [...z.f], score: 0, moves: 0 });
      const settle = (y, m) => { for (let go = true; go;) { go = false; for (const c of F.tops(y)) if (F.safe(y, c)) { F.move(y, c, 'f'); m.push([c, 'f']); go = true; } } return [m, y]; };
      const next = z => {
        const out = [], step = (c, to) => { const y = copy(z); if (F.move(y, c, to)) out.push(settle(y, [[c, to]])); }, e = z.t.findIndex(x => !x.up.length), q = z.cells.indexOf(null);
        for (const c of z.cells) if (c !== null) { step(c, 'f'); for (let j = 0; j < 8; j++) if (z.t[j].up.length || j === e) step(c, j); }
        for (let i = 0; i < 8; i++) { const u = z.t[i].up; if (!u.length) continue; step(last(u), 'f'); if (q >= 0) step(last(u), 'c' + q); const r = F.run(z, i); for (let j = 0; j < 8; j++) { if (i === j) continue; const top = last(z.t[j].up); if (top === undefined) { if (j === e) for (let k = Math.max(1, r); k < u.length; k++) step(u[k], j); } else { const k = u.findIndex((c, x) => x >= r && rank(c) === rank(top) - 1); if (k >= 0) step(u[k], j); } } }
        return out;
      };
      const worth = z => { const left = 52 - sum(z.f); if (!left) return 0; let w = left * 1.6; for (const x of z.t) { const u = x.up; if (!u.length) { w -= 3; continue; } let low = 99; for (let k = 0; k < u.length; k++) { const c = u[k]; if (k && !(rank(u[k - 1]) === rank(c) + 1 && red(u[k - 1]) !== red(c))) w += .8; if (rank(c) > low) w += 1.1; low = Math.min(low, rank(c)); if (z.f[suit(c)] === rank(c)) w += (u.length - 1 - k) * 1.2; } } w += z.cells.filter(c => c !== null).length * 1.6; return Math.max(.5, w); };
      return search(s, next, worth, z => z.t.map(x => x.up.join('.')).sort().join('/') + '|' + z.cells.filter(c => c !== null).sort().join('.'), limit, 5);
    }
  };

  /* ---------------------------------------------------------------- Pyramid: take away pairs that make 13. A king goes alone. */
  const PR = [], ROWS = 7; for (let r = 0; r < ROWS; r++) for (let i = 0; i <= r; i++) PR.push([r, i]); const at = (r, i) => r * (r + 1) / 2 + i;
  const pyramid = {
    pos: PR, make(seed) { const d = shuffle(N(52), seed); return { seed, p: d.slice(0, 28), stock: d.slice(28), waste: [], out: [], turn: 0, lim: 3, score: 0, moves: 0 }; },
    open: (s, i) => { if (s.p[i] === null) return false; const [r, k] = PR[i]; return r === 6 || s.p[at(r + 1, k)] === null && s.p[at(r + 1, k + 1)] === null; },
    free(s, c) { return last(s.waste) === c || s.p.includes(c) && this.open(s, s.p.indexOf(c)); },
    find(s, c) { return this.free(s, c) ? { from: 'p', cards: [c] } : null; },
    tops(s) { return [...(s.waste.length ? [last(s.waste)] : []), ...s.p.filter((c, i) => c !== null && this.open(s, i))]; },
    ok(s, c, to) { if (!this.free(s, c)) return false; if (to === 'k') return rank(c) === 12; const o = +String(to).slice(1); return to[0] === 'p' && o !== c && this.free(s, o) && rank(c) + rank(o) === 11; },
    move(s, c, to) { if (!this.ok(s, c, to)) return false; for (const x of to === 'k' ? [c] : [c, +to.slice(1)]) { const i = s.p.indexOf(x); if (i >= 0) { s.p[i] = null; s.score += 10; if (i === 0) s.score += 50; } else { s.waste.pop(); s.score += 5; } s.out.push(x); } s.moves++; if (this.won(s)) s.score += 75 * (s.lim - 1 - s.turn); return true; },
    left: s => s.stock.length > 0 || s.waste.length > 0 && s.turn + 1 < s.lim,
    draw(s) { if (s.stock.length) s.waste.push(s.stock.pop()); else if (this.left(s)) { s.stock = s.waste.reverse(); s.waste = []; s.turn++; } else return false; s.moves++; return true; },
    won: s => s.p.every(c => c === null), home: s => s.p.filter(c => c === null).length / 28, canFinish: () => false,
    targets(s, c) { return !this.free(s, c) ? [] : rank(c) === 12 ? ['k'] : this.tops(s).filter(o => o !== c && rank(o) + rank(c) === 11).map(o => 'p' + o); },
    useful(s) { for (const c of this.tops(s)) { const t = this.targets(s, c); if (t.length) return [c, t[0]]; } const { K, p, turns } = klondike.talon(s), T = this.tops(s).filter(c => s.p.includes(c)); return klondike.reach(K, p, 1, turns).some(([i, n]) => n && (rank(K[i]) === 12 || T.some(o => rank(o) + rank(K[i]) === 11))) ? '.' : null; },
    solve(s, limit = 30000) {
      const seen = new Set(), path = [], F = this; let n = 0;
      const go = z => {
        if (F.won(z)) return true; if (++n > limit) return false; const k = z.p.map(c => c === null ? 0 : 1).join('') + [...z.waste, ...z.stock].sort((a, b) => a - b).join('.') + '|' + z.waste.length + '|' + z.turn; if (seen.has(k)) return false; seen.add(k);
        const T = F.tops(z), try1 = m => { const y = { ...z, p: [...z.p], stock: [...z.stock], waste: [...z.waste], out: [] }; if (m === '.' ? !F.draw(y) : !F.move(y, ...m)) return false; path.push(m); if (go(y)) return true; path.pop(); return false; };
        for (const c of T) if (rank(c) === 12) return try1([c, 'k']); const seenPair = new Set();
        for (const c of T) for (const to of F.targets(z, c)) { const o = +to.slice(1), q = Math.min(c, o) + '-' + Math.max(c, o); if (seenPair.has(q)) continue; seenPair.add(q); if (try1([c, to])) return true; if (n > limit) return false; } return try1('.');
      }; return go(s) ? path : null;
    }
  };

  /* ---------------------------------------------------------------- TriPeaks: one up or one down from the open card */
  const TP = []; for (let i = 0; i < 3; i++) TP.push([0, 1.5 + i * 3]); for (let i = 0; i < 6; i++) TP.push([1, 1 + i + (i >> 1)]); for (let i = 0; i < 9; i++) TP.push([2, .5 + i]); for (let i = 0; i < 10; i++) TP.push([3, i]);
  const COVER = N(28).map(i => i < 3 ? [3 + 2 * i, 4 + 2 * i] : i < 9 ? [9 + i - 3 + (i - 3 >> 1), 10 + i - 3 + (i - 3 >> 1)] : i < 18 ? [9 + i, 10 + i] : []);
  const tripeaks = {
    pos: TP, make(seed) { const d = shuffle(N(52), seed); return { seed, p: d.slice(0, 28), waste: d.slice(28, 29), stock: d.slice(29), streak: 0, best: 0, score: 0, moves: 0 }; },
    open: (s, i) => s.p[i] !== null && COVER[i].every(j => s.p[j] === null), near: (a, b) => { const d = Math.abs(rank(a) - rank(b)); return d === 1 || d === 12; },
    tops(s) { return s.p.filter((c, i) => c !== null && this.open(s, i)); }, free(s, c) { return s.p.includes(c) && this.open(s, s.p.indexOf(c)); }, find(s, c) { return this.free(s, c) ? { from: 'p', cards: [c] } : null; },
    ok(s, c, to) { return to === 'w' && this.free(s, c) && this.near(c, last(s.waste)); },
    move(s, c, to) { if (!this.ok(s, c, to)) return false; const i = s.p.indexOf(c); s.p[i] = null; s.waste.push(c); s.streak++; s.best = Math.max(s.best, s.streak); s.score += 10 * s.streak + (i < 3 ? 100 : 0); s.moves++; if (this.won(s)) s.score += s.stock.length * 25; return true; },
    left: s => s.stock.length > 0, draw(s) { if (!s.stock.length) return false; s.waste.push(s.stock.pop()); s.streak = 0; s.moves++; return true; }, won: s => s.p.every(c => c === null), home: s => s.p.filter(c => c === null).length / 28, canFinish: () => false,
    targets(s, c) { return this.ok(s, c, 'w') ? ['w'] : []; },
    useful(s) { const T = this.tops(s), o = last(s.waste), can = T.filter(c => this.near(c, o)); if (can.length) { const v = c => { const y = { ...s, p: s.p.map(x => x === c ? null : x) }; return this.tops(y).filter(x => this.near(x, c)).length * 2 + this.tops(y).length; }; return [can.sort((a, b) => v(b) - v(a))[0], 'w']; } return s.stock.length ? '.' : null; },
    solve(s, limit = 40000) {
      const seen = new Set(), path = [], F = this; let n = 0;
      const go = (p, w, k) => { if (p.every(c => c === null)) return true; if (++n > limit) return false; const key = p.map(c => c === null ? 0 : 1).join('') + k + '.' + rank(w); if (seen.has(key)) return false; seen.add(key); const z = { p }; for (const c of F.tops(z)) if (F.near(c, w)) { path.push([c, 'w']); if (go(p.map(x => x === c ? null : x), c, k)) return true; path.pop(); if (n > limit) return false; } if (k) { path.push('.'); if (go(p, s.stock[k - 1], k - 1)) return true; path.pop(); } return false; };
      return go(s.p, last(s.waste), s.stock.length) ? path : null;
    }
  };

  const GAMES = { klondike, spider, freecell, pyramid, tripeaks };
  /* the kinds a player can choose: [rules, how to deal from a seed, seconds for a race] */
  const KINDS = {
    draw1: ['klondike', x => klondike.make(klondike.deck(x), 1), 300], draw3: ['klondike', x => klondike.make(klondike.deck(x), 3), 420], limit: ['klondike', x => klondike.make(klondike.deck(x), 3, 3), 420], level: ['klondike', x => klondike.make(klondike.deck(x), 1), 300],
    spider1: ['spider', x => spider.make(x, 1), 600], spider2: ['spider', x => spider.make(x, 2), 1200], spider4: ['spider', x => spider.make(x, 4), 1800], freecell: ['freecell', x => freecell.make(x), 480], pyramid: ['pyramid', x => pyramid.make(x), 240], tripeaks: ['tripeaks', x => tripeaks.make(x), 150]
  };
  const E = { GAMES, KINDS, CODE, rank, suit, red, klondike,
    fromCode: deck => [...deck].map(c => CODE.indexOf(c)), seed: () => Math.floor(Math.random() * 2147483647) + 1,
    /* the longest search that still feels instant, for each kind */
    LIMIT: { draw1: 3000, draw3: 5000, limit: 5000, spider1: 20, spider2: 60, freecell: 5000, pyramid: 20000, tripeaks: 30000 },
    /* finds cards that can be won and proves it. Gives { seed, len } or, when none turns up in time, a plain deal. */
    deal(kind, ms = 1500) { const [g, make] = KINDS[kind], L = E.LIMIT[kind], end = Date.now() + ms; let seed = E.seed(); if (L) while (Date.now() < end) { const p = GAMES[g].solve(make(seed), L); if (p) return { seed, len: p.length }; seed = E.seed(); } return { seed, len: 0 }; },
    answer(m) { if (m.do === 'deal') return E.deal(m.kind, m.quick ? 400 : 1500); if (m.do === 'solve') { const L = E.LIMIT[m.kind] || (m.g === 'spider' ? 1500 : 4000); return GAMES[m.g].solve(m.s, m.quick ? Math.min(L, 1500) : L); } return null; }
  };
  /* the names used by the tests and by the daily deal since the first version */
  const root = typeof self !== 'undefined' ? self : globalThis; root.ApneSolitaire = E;
  if (typeof document === 'undefined' && typeof postMessage === 'function') onmessage = e => postMessage({ id: e.data.id, r: E.answer(e.data) });
  if (typeof module !== 'undefined') module.exports = E;
})();
