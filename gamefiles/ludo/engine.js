/* Ludo rules and computer players for Apne Games. Colours 0 red, 1 green, 2 yellow, 3 blue.
   A token's place p: -1 yard, 0-50 lap, 51-55 own lane, 56 home, 99 the square before the start (only when a capture is still needed to go home).
   A match is a setup and a log: digits are rolls, letters a-d are the token that moved. app/lib/ludo.php follows the same rules for online rooms. */
(() => {
  'use strict';
  const START = [0, 13, 26, 39], SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]), TRACK = [], line = (r, c, dr, dc, k) => { for (let i = 0; i < k; i++) TRACK.push([r + dr * i, c + dc * i]); };
  line(6, 1, 0, 1, 5); line(5, 6, -1, 0, 6); line(0, 7, 0, 1, 1); line(0, 8, 1, 0, 6); line(6, 9, 0, 1, 6); line(7, 14, 0, 1, 1); line(8, 14, 0, -1, 6); line(9, 8, 1, 0, 6); line(14, 7, 0, 1, 1); line(14, 6, -1, 0, 6); line(8, 5, 0, -1, 6); line(7, 0, 0, 1, 1); line(6, 0, 0, 1, 1);
  const RULES = { n: 4, need: 4, one: false, cut: false, wall: false, three: true, team: false };
  const SEATS = { 2: [3, 1], 3: [3, 0, 1], 4: [3, 0, 1, 2] };
  const sq = (c, p) => p === 99 ? (START[c] + 51) % 52 : p >= 0 && p <= 50 ? (START[c] + p) % 52 : -1;
  /* seats: four entries, null for an empty one, otherwise {cpu, lvl, style, name, face} */
  const setup = (seats, rules = {}, turn = 3) => { const r = { ...RULES, ...rules }, s = { v: 2, r, pl: [0, 1, 2, 3].map(c => ({ on: !!seats[c], cpu: false, ...seats[c], t: Array(r.n).fill(-1), rank: 0, cut: 0, lost: 0, dice: [0, 0, 0, 0, 0, 0], last: 0 })), turn, die: 0, phase: 'roll', six: 0, rolls: 0, over: false, log: '' }; while (!s.pl[s.turn].on) s.turn = (s.turn + 1) % 4; return s; };
  const mate = c => (c + 2) % 4, foe = (s, a, b) => a !== b && !(s.r.team && mate(a) === b), hand = s => s.r.team && s.pl[s.turn].rank ? mate(s.turn) : s.turn;
  const wall = (s, c, p) => { const k = sq(c, p); return k >= 0 && s.pl.some((o, oc) => o.on && foe(s, c, oc) && o.t.filter(q => sq(oc, q) === k).length > 1); };
  /* the squares a token walks over, or null when it cannot use this number */
  const path = (s, c, p, d) => {
    if (p === 56) return null; if (p < 0) return d === 6 || s.r.one && d === 1 ? s.r.wall && wall(s, c, 0) ? null : [0] : null;
    const out = [], free = !s.r.cut || s.pl[c].cut > 0; let q = p; for (let k = 0; k < d; k++) { if (q === 56) return null; q = q === 99 ? 0 : q === 50 ? free ? 51 : 99 : q + 1; if (s.r.wall && wall(s, c, q)) return null; out.push(q); } return out;
  };
  const target = (s, c, p, d) => { const w = path(s, c, p, d); return w ? w[w.length - 1] : null; };
  const moves = (s, d = s.die) => { const c = hand(s); return s.pl[c].t.flatMap((p, i) => target(s, c, p, d) === null ? [] : [i]); };
  const victims = (s, c, q) => { const k = sq(c, q); if (k < 0 || SAFE.has(k)) return []; const v = []; s.pl.forEach((o, oc) => { if (!o.on || !foe(s, c, oc)) return; const at = o.t.flatMap((p, i) => sq(oc, p) === k ? [i] : []); if (at.length === 1) v.push([oc, at[0]]); }); return v; };
  const next = s => { s.six = 0; s.die = 0; s.phase = 'roll'; do s.turn = (s.turn + 1) % 4; while (!s.pl[s.turn].on || s.pl[s.turn].rank && !s.r.team); };
  /* 'three' three sixes, 'none' no move: both end the turn. 'move' a token has to be chosen */
  const roll = (s, d) => { const p = s.pl[s.turn]; s.log += d; s.die = d; s.rolls++; p.last = d; p.dice[d - 1]++; s.six = d === 6 ? s.six + 1 : 0; const what = s.six === 3 && s.r.three ? 'three' : moves(s).length ? 'move' : 'none'; if (what === 'move') s.phase = 'move'; else next(s); return what; };
  const play = (s, i) => {
    const by = s.turn, c = hand(s), me = s.pl[c], from = me.t[i], walk = path(s, c, from, s.die), to = walk[walk.length - 1], hit = victims(s, c, to), six = s.die === 6; s.log += 'abcd'[i]; me.t[i] = to; const back = hit.map(([o, k]) => { const p = s.pl[o].t[k]; s.pl[o].t[k] = -1; s.pl[o].lost++; me.cut++; return [o, k, p]; });
    const home = to === 56, done = home && !me.rank && me.t.filter(p => p === 56).length >= s.r.need; if (done) me.rank = 1 + s.pl.filter(p => p.rank).length;
    if (done) { const left = s.pl.filter(p => p.on && !p.rank), people = s.pl.some(p => p.on && !p.cpu); s.over = s.r.team ? !!s.pl[mate(c)].rank : left.length < 2 || s.r.need < s.r.n || people && left.every(p => p.cpu); }
    const again = !s.over && !done && (six || hit.length > 0 || home); if (!s.over) { if (again) { s.phase = 'roll'; s.die = 0; } else next(s); }
    return { by, c, i, from, to, walk, hit: back, home, done, again };
  };
  const apply = (s, ch) => ch >= '1' && ch <= '6' ? roll(s, +ch) : play(s, 'abcd'.indexOf(ch));
  /* how many rival tokens could land on this place with one roll */
  const danger = (s, c, p) => { const k = sq(c, p); if (k < 0 || SAFE.has(k) || s.pl[c].t.filter(x => x === p).length > 1) return 0; let n = 0; s.pl.forEach((o, oc) => { if (o.on && foe(s, c, oc)) for (const q of o.t) if (q >= 0 && q <= 50) { const gap = (k - sq(oc, q) + 52) % 52; if (gap > 0 && gap < 7 && q + gap <= 50) n++; } }); return n; };

  /* ---------- computer players: the level decides how far they think, the style what they like. The die is the same for everyone. ---------- */
  const STYLE = { hunter: { hit: 1.9, risk: .55, safe: .8, run: .3 }, careful: { hit: .8, risk: 1.6, safe: 1.8, run: .2 }, runner: { hit: .75, risk: .8, safe: .8, run: .55 }, balanced: { hit: 1, risk: 1, safe: 1, run: .25 } };
  const copy = s => ({ ...s, log: '', pl: s.pl.map(p => ({ ...p, t: [...p.t], dice: [...p.dice] })) });
  const quick = (s, i, w = STYLE.balanced) => { /* one look at the board */
    const c = hand(s), p = s.pl[c].t[i], q = target(s, c, p, s.die); let v = (q === 99 ? 0 : q) * w.run; v += victims(s, c, q).reduce((a, [o, k]) => a + (45 + s.pl[o].t[k]) * w.hit, 0); if (q === 56) v += 40; if (p < 0) v += 32; if (p <= 50 && q > 50 && q < 56) v += 24; if (SAFE.has(sq(c, q))) v += 14 * w.safe; if (q <= 50 && s.pl[c].t.includes(q)) v += 10 * w.safe;
    v += danger(s, c, p) * (8 + p * .4) * w.risk; const a = copy(s); a.pl[c].t[i] = q; return v - danger(a, c, q) * (7 + q * .4) * w.risk;
  };
  const worth = (s, c) => { const o = s.pl[c]; let v = o.cut && s.r.cut ? 25 : 0; const best = [...o.t].sort((a, b) => b - a).slice(0, s.r.need); for (const p of o.t) { if (p < 0) continue; if (p === 56) { v += 105; continue; } if (p > 50 && p < 56) { v += 84; continue; } const q = p === 99 ? 0 : p, k = 14 + q * (best.includes(p) ? 1.05 : .8), near = danger(s, c, p); v += k + (SAFE.has(sq(c, p)) ? 5 : 0) - near * (k + 12) * .17; } return v; };
  const total = (s, c) => { let v = 0, n = 0, bad = 0, top = 0; s.pl.forEach((o, oc) => { if (!o.on) return; const w = worth(s, oc); if (foe(s, c, oc)) { bad += w; n++; top = Math.max(top, w); } else if (oc === c || s.r.team) v += w; }); return v - (n ? bad / n * .55 + top * .35 : 0); };
  const after = (s, i) => { const a = copy(s); play(a, i); return a; };
  const deep = (s, i) => { const c = hand(s), a = after(s, i); if (a.over) return s.pl[c].rank ? 0 : 900; let sum = 0; for (let d = 1; d < 7; d++) { const b = copy(a), who = hand(b), mine = !foe(b, c, who) || who === c; if (roll(b, d) !== 'move') { sum += total(b, c); continue; } let best = null; for (const k of moves(b)) { const v = total(after(b, k), who); if (!best || v > best[0]) best = [v, k]; } const e = after(b, best[1]); sum += total(e, c) + (mine ? 2 : 0); } return sum / 6; };
  const pick = (s, f) => { let best = null; for (const i of moves(s)) { const v = f(i); if (!best || v > best[0]) best = [v, i]; } return best[1]; };
  const choose = s => {
    const o = s.pl[s.turn], m = moves(s), lvl = o.lvl || 'medium', w = STYLE[o.style] || STYLE.balanced; if (m.length === 1) return m[0];
    if (lvl === 'easy') return Math.random() < .55 ? m[Math.random() * m.length | 0] : pick(s, i => quick(s, i, w) + Math.random() * 45);
    if (lvl === 'hard') return pick(s, i => deep(s, i) + (o.style && o.style !== 'balanced' ? quick(s, i, w) * .06 : 0));
    return pick(s, i => quick(s, i, w) + Math.random() * 2);
  };
  const best = s => pick(s, i => deep(s, i));
  /* why a move is good, as short facts for the hint */
  const facts = (s, i) => { const c = hand(s), p = s.pl[c].t[i], q = target(s, c, p, s.die), a = copy(s); a.pl[c].t[i] = q; const hit = victims(s, c, q); hit.forEach(([o, k]) => a.pl[o].t[k] = -1); return { c, p, q, hit, out: p < 0, home: q === 56, lane: q > 50 && q < 56 && p <= 50, star: SAFE.has(sq(c, q)) && p >= 0, pair: q <= 50 && s.pl[c].t.some((x, j) => j !== i && x === q), was: danger(s, c, p), now: danger(a, c, q) }; };
  const E = { TRACK, START, SAFE, RULES, SEATS, STYLE, sq, setup, mate, foe, hand, path, target, moves, victims, roll, play, apply, danger, choose, best, deep, facts, copy };
  if (typeof module === 'object') module.exports = E; else window.ApneLudo = E;
})();
