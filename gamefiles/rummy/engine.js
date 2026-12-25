/* Indian Rummy with 13 cards: rules, card grouping and computer player.
   Card = 0..107. id % 54 is the face: 0..51 as suit * 13 + rank (rank 0 = ace), 52 and 53 printed jokers. Two packs. */
(root => {
  'use strict';
  const face = c => c % 54, joker = c => face(c) > 51, rank = c => face(c) % 13, suit = c => face(c) / 13 | 0;
  const wild = (c, w) => joker(c) || rank(c) === w, points = (c, w) => wild(c, w) ? 0 : rank(c) === 0 || rank(c) > 9 ? 10 : rank(c) + 1;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const deal = () => { const d = shuffle([...Array(108).keys()].filter(c => c !== 53 && c !== 107)), h = [d.splice(0, 13), d.splice(0, 13)]; let k = d.findIndex(c => !joker(c)); const ind = d.splice(k, 1)[0]; k = d.findIndex(c => !joker(c)); return { hands: h, open: d.splice(k, 1), closed: d, ind, w: rank(ind) }; };
  /* is this run of ranks legal with j free jokers? the ace is low or high, never both */
  const runs = (rs, j, len) => { for (const hi of rs.includes(0) ? [0, 1] : [0]) { const a = rs.map(r => r === 0 && hi ? 13 : r).sort((x, y) => x - y); let ok = true; for (let i = 1; i < a.length; i++) if (a[i] === a[i - 1]) ok = false; if (ok && a[a.length - 1] - a[0] + 1 <= a.length + j && len <= 13) return true; } return false; };
  /* what a group of cards is: 'pure', 'seq', 'set' or '' */
  const type = (g, w) => {
    if (g.length < 3) return ''; const one = g.every(c => !joker(c)) && g.every(c => suit(c) === suit(g[0])); if (one && runs(g.map(rank), 0, g.length)) return 'pure';
    const nat = g.filter(c => !wild(c, w)), j = g.length - nat.length; if (!nat.length) return 'seq';
    if (nat.every(c => suit(c) === suit(nat[0])) && runs(nat.map(rank), j, g.length)) return 'seq';
    if (g.length < 5 && nat.every(c => rank(c) === rank(nat[0])) && new Set(nat.map(suit)).size === nat.length) return 'set';
    return '';
  };
  const count = (groups, w) => { const t = groups.map(g => type(g, w)), pure = t.includes('pure'), two = t.filter(x => x === 'pure' || x === 'seq').length > 1; let s = 0; groups.forEach((g, i) => { const free = pure && (t[i] === 'pure' || two && t[i]); if (!free) for (const c of g) s += points(c, w); }); return { points: Math.min(80, s), pure, two, types: t, ok: pure && two && t.every(Boolean) }; };
  /* every useful group inside a hand, as bit masks */
  const groupsOf = (h, w) => {
    const n = h.length, js = [], out = new Map(), add = (m, pure, seq) => { const o = out.get(m); if (!o) out.set(m, { m, pure, seq }); else { o.pure ||= pure; o.seq ||= seq; } }; h.forEach((c, i) => { if (wild(c, w)) js.push(i); });
    const jm = [[], [], []]; js.forEach((a, i) => { jm[0].push(1 << a); js.slice(i + 1).forEach(b => jm[1].push(1 << a | 1 << b)); });
    for (let s = 0; s < 4; s++) { const at = Array.from({ length: 14 }, () => []); h.forEach((c, i) => { if (!joker(c) && suit(c) === s) { at[rank(c)].push(i); if (!rank(c)) at[13].push(i); } });
      for (let len = 3; len < 6; len++) for (let r = 0; r + len <= 14; r++) { const go = (k, m, miss) => { if (miss > 2 || miss > js.length) return; if (k === len) { if (!miss) add(m, true, true); else for (const x of jm[miss - 1]) if (!(x & m)) add(m | x, false, true); return; } for (const i of at[r + k]) go(k + 1, m | 1 << i, miss); go(k + 1, m, miss + 1); }; go(0, 0, 0); } }
    for (let r = 0; r < 13; r++) { const by = [0, 1, 2, 3].map(s => h.findIndex(c => !joker(c) && rank(c) === r && suit(c) === s)), dup = [0, 1, 2, 3].map(s => h.findIndex((c, i) => i !== by[s] && !joker(c) && rank(c) === r && suit(c) === s)); for (let m = 1; m < 16; m++) for (const alt of [0, 1]) { const ix = []; let bad = false; for (let s = 0; s < 4; s++) if (m >> s & 1) { const i = alt && dup[s] >= 0 ? dup[s] : by[s]; if (i < 0) bad = true; else ix.push(i); } if (bad) continue; const mm = ix.reduce((a, i) => a | 1 << i, 0); if (ix.length > 2) add(mm, false, false); for (let j = 1; j < 3; j++) if (ix.length + j > 2 && ix.length + j < 5) for (const x of jm[j - 1]) if (!(x & mm)) add(mm | x, false, false); } }
    return [...out.values()];
  };
  /* best way to group a hand: fewest points left over, and the rules on sequences kept */
  const arrange = (h, w) => {
    const n = h.length, all = groupsOf(h, w), pt = h.map(c => points(c, w)), by = Array.from({ length: n }, () => []); for (const g of all) for (let i = 0; i < n; i++) if (g.m >> i & 1) by[i].push(g);
    const order = [...Array(n).keys()].sort((a, b) => pt[b] - pt[a] || a - b), memo = new Map();
    const go = (m, pure, seq) => { const k = m * 8 + (pure ? 4 : 0) + Math.min(2, seq); let r = memo.get(k); if (r) return r; const i = order.find(i => m >> i & 1 && pt[i] > 0);
      if (i === undefined) { /* only jokers and wild cards are left */ r = { v: pure && seq > 1 ? 0 : 0, g: null }; r.v = pure ? seq > 1 ? 0 : 14 : 30; for (const j of order) if (m >> j & 1) for (const g of by[j]) if ((g.m & m) === g.m && (g.seq && seq < 2 || g.pure && !pure)) { const x = go(m & ~g.m, pure || g.pure, seq + (g.seq ? 1 : 0)); if (x.v < r.v) r = { v: x.v, g, n: x }; } memo.set(k, r); return r; }
      const o = go(m & ~(1 << i), pure, seq); r = { v: o.v + pt[i], g: null, n: o }; for (const g of by[i]) if ((g.m & m) === g.m) { const x = go(m & ~g.m, pure || g.pure, seq + (g.seq ? 1 : 0)); if (x.v < r.v) r = { v: x.v, g, n: x }; } memo.set(k, r); return r; };
    let r = go((1 << n) - 1, false, 0); const v = r.v, groups = []; let rest = (1 << n) - 1; for (; r; r = r.n) if (r.g) { groups.push(h.filter((_, i) => r.g.m >> i & 1)); rest &= ~r.g.m; }
    let over = h.filter((_, i) => rest >> i & 1); /* spare jokers can join any group that is not the only pure sequence */
    for (const j of over.filter(c => wild(c, w))) { const pures = groups.filter(g => type(g, w) === 'pure').length; const t = groups.find(g => { const a = type(g, w), b = type([...g, j], w); return b && (a !== 'pure' || b === 'pure' || pures > 1 && groups.length > 1); }); if (t) { t.push(j); over = over.filter(c => c !== j); } }
    return { v, groups, over, ok: v === 0 && !over.length };
  };
  const tidy = (g, w) => { const nat = g.filter(c => !joker(c)), t = type(g, w); if (t !== 'seq') return [...g].sort((a, b) => joker(a) - joker(b) || (t === 'pure' && g.some(c => rank(c) === 12) ? (rank(a) || 13) - (rank(b) || 13) : rank(a) - rank(b)) || suit(a) - suit(b)); const js = g.filter(c => wild(c, w)), ns = g.filter(c => !wild(c, w)); if (!ns.length) return g; const hi = ns.some(c => rank(c) === 0) && ns.some(c => rank(c) > 6), R = c => rank(c) === 0 && hi ? 13 : rank(c); ns.sort((a, b) => R(a) - R(b)); const out = [ns[0]]; for (let i = 1; i < ns.length; i++) { for (let k = R(ns[i - 1]) + 1; k < R(ns[i]); k++) if (js.length) out.push(js.shift()); out.push(ns[i]); } return R(ns[ns.length - 1]) < 13 ? [...out, ...js] : [...js, ...out]; };
  /* how close loose cards are to a group: used to choose a discard */
  const links = (c, h, w) => { if (wild(c, w)) return 9; let n = 0; for (const o of h) { if (o === c || joker(o)) continue; const d = Math.abs(rank(o) - rank(c)), e = Math.min(d, 13 - d); if (suit(o) === suit(c)) { if (e === 1) n += 2; else if (e === 2) n += 1.2; } else if (d === 0) n += 1.3; } return n; };
  const bestDrop = (h, w, seen, hard, no = -1) => { let best = null; for (const c of h) { if (c === no) continue; const rest = h.filter(x => x !== c), a = arrange(rest, w); let v = a.v * 10 + (wild(c, w) ? 400 : 0) + links(c, rest, w) * 7 - points(c, w) * 1.2; if (hard && seen.length && !joker(c)) v += seen.some(o => !joker(o) && (rank(o) === rank(c) || suit(o) === suit(c) && Math.abs(rank(o) - rank(c)) < 3)) ? 16 : 0; if (!best || v < best.v) best = { c, v, a }; } return best; };
  const LEVEL = { easy: { open: .3, slip: .45 }, medium: { open: 1, slip: .16 }, hard: { open: 1, slip: 0, hard: true } };
  /* first call: take the open card? second call: which card goes, and can the hand be shown? */
  const answer = m => {
    const L = LEVEL[m.level] || LEVEL.hard; if (m.do === 'arrange') return arrange(m.h, m.w);
    if (m.do === 'draw') { if (m.top === undefined || joker(m.top) && !m.first) return false; if (rank(m.top) === m.w && !joker(m.top)) return true; if (Math.random() > L.open) return false; const now = arrange(m.h, m.w).v, b = bestDrop([...m.h, m.top], m.w, [], false, m.top); return b.a.v < now - (L.hard ? 0 : 2); }
    const b = bestDrop(m.h, m.w, m.seen || [], L.hard, m.no); if (b.a.ok) return { c: b.c, show: true, groups: b.a.groups }; if (Math.random() < L.slip) { const loose = m.h.filter(c => c !== m.no && !wild(c, m.w)); return { c: loose[Math.floor(Math.random() * loose.length)] ?? b.c }; } return { c: b.c };
  };
  root.ApneRummy = { face, joker, rank, suit, wild, points, deal, type, count, arrange, tidy, bestDrop, shuffle, answer };
  if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => postMessage({ id: e.data.id, r: answer(e.data) });
})(typeof self !== 'undefined' ? self : globalThis);
