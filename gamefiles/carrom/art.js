/* Pictures, sounds and lessons for Apne Games Carrom. Everything here is drawn and written for this site. */
(() => {
  'use strict';
  const C = ApneCarrom, S = C.S;
  const eye = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1b1430"/><circle cx="${x + 1}" cy="${y - 1.2}" r="1" fill="#fff"/>`, face = (bg, g) => `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="18" fill="${bg}"/>${g}</svg>`;
  /* say: start, missed, pocketed, lost, won */
  const FOES = [
    { k: 'pip', n: 'Pip the Chick', lv: 'beginner', st: {}, d: 'Still learning. Hits first and hopes later.', say: ['Is the red one mine?', 'Oops, wrong way.', 'It went in! Did you see?', 'You are really good at this!', 'I won? I really won?'], f: face('#bfe8ff', '<circle cx="32" cy="38" r="21" fill="#ffd34d"/><path d="M29 18q-5-8 1-11 1 5 4 1 1 6-2 10z" fill="#f2a81e"/><path d="M27 41l5-4 5 4-5 5z" fill="#ee7a1c"/><circle cx="19" cy="43" r="3.500" fill="#ffb1a0"/><circle cx="45" cy="43" r="3.500" fill="#ffb1a0"/>' + eye(24, 34) + eye(40, 34)) },
    { k: 'bolt', n: 'Bolt the Hare', lv: 'easy', st: { hard: 1.35 }, d: 'Hits everything as hard as possible.', say: ['Stand back, here I come!', 'Too fast, even for me.', 'Boom! Straight in.', 'You were quicker in the end.', 'Done already!'], f: face('#c8efd0', '<path d="M21 28Q10 4 20 4q8 3 8 23zM43 28Q54 4 44 4q-8 3-8 23z" fill="#b98c66"/><path d="M22 22q-5-13-1-14 4 3 4 14zM42 22q5-13 1-14-4 3-4 14z" fill="#f3c4b5"/><circle cx="32" cy="39" r="18" fill="#c99a72"/><ellipse cx="32" cy="46" rx="9" ry="7" fill="#fff3e4"/><path d="M29 42h6l-3 3.500z" fill="#d85c6b"/><path d="M29.500 49h5v5h-5z" fill="#fff" stroke="#8b6243"/>' + eye(24, 36) + eye(40, 36)) },
    { k: 'shelly', n: 'Shelly the Tortoise', lv: 'easy', st: { hard: .86 }, d: 'A soft touch and plenty of time.', say: ['No rush. Gently does it.', 'It stopped just in front.', 'Slow, but it arrives.', 'Well rolled. You win.', 'Slow and steady.'], f: face('#ffe3a8', '<path d="M6 56q2-30 26-30t26 30z" fill="#7a9a3f"/><path d="M20 56l4-16h16l4 16M24 40l-8-7M40 40l8-7" stroke="#4f6b22" stroke-width="3" fill="none"/><circle cx="32" cy="28" r="15" fill="#a9c56a"/><path d="M26 35q6 4 12 0" stroke="#4f6b22" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M19 22q4-3 8 0M37 22q4-3 8 0" stroke="#4f6b22" stroke-width="2" fill="none"/>' + eye(25, 27) + eye(39, 27)) },
    { k: 'gajju', n: 'Gajju the Elephant', lv: 'medium', st: { hard: 1.18 }, d: 'Opens the pack with one big push.', say: ['Let us make some room.', 'The table shook. Sorry!', 'That one had weight.', 'Well played. I bow my trunk.', 'Strength in straight lines.'], f: face('#ffd0c2', '<path d="M20 24Q2 14 4 36q3 16 18 12zM44 24q18-10 16 12-3 16-18 12z" fill="#8f9fb3"/><path d="M18 29q0-15 14-15t14 15q0 13-8 18v7q0 6 6 4-2 6-8 4-6-2-6-10v-5q-12-4-12-18z" fill="#aebccd"/><path d="M23 18q9-8 18 0l-9 10z" fill="#e5484d"/><circle cx="32" cy="20" r="2.500" fill="#ffcf5c"/>' + eye(25, 32) + eye(39, 32)) },
    { k: 'rusty', n: 'Rusty the Fox', lv: 'medium', st: { bank: .8 }, d: 'Loves the cushions. Watch the walls.', say: ['The wall is my friend.', 'That was not in my plan.', 'Off the wall and in!', 'Clever. Very clever.', 'All part of the plan.'], f: face('#cfe0ff', '<path d="M12 10l14 12h12l14-12-2 24q-3 14-18 22-15-8-18-22z" fill="#e8772e"/><path d="M16 17l7 7-6 4zM48 17l-7 7 6 4z" fill="#5a2b14"/><path d="M14 36q10-2 18 8 8-10 18-8-4 13-18 20-14-7-18-20z" fill="#fff5ea"/><circle cx="32" cy="50" r="3.500" fill="#1b1430"/>' + eye(23, 33) + eye(41, 33)) },
    { k: 'raja', n: 'Raja the Tiger', lv: 'hard', st: { queen: .8 }, d: 'Wants the queen before anything else.', say: ['The queen is mine.', 'That only makes me hungry.', 'One bite.', 'A worthy hunt. You win.', 'The hunt is over.'], f: face('#d9f2c9', '<circle cx="15" cy="17" r="8" fill="#ef9a33"/><circle cx="49" cy="17" r="8" fill="#ef9a33"/><circle cx="15" cy="17" r="4" fill="#fff0dc"/><circle cx="49" cy="17" r="4" fill="#fff0dc"/><circle cx="32" cy="35" r="22" fill="#f5a73c"/><path d="M32 13v9M25 14l2 7M39 14l-2 7M10 34h8M11 42l8-2M54 34h-8M53 42l-8-2" stroke="#3a1d0c" stroke-width="3.500" stroke-linecap="round"/><ellipse cx="32" cy="45" rx="11" ry="8" fill="#fff5ea"/><path d="M28 40h8l-4 4z" fill="#d2525e"/><path d="M27 48q5 3 5-2 0 5 5 2" stroke="#3a1d0c" stroke-width="2" fill="none"/>' + eye(23, 32) + eye(41, 32)) },
    { k: 'olive', n: 'Olive the Owl', lv: 'expert', st: {}, d: 'Counts every angle and plans the next shot.', say: ['I have measured this board.', 'Interesting. I must note that down.', 'As I calculated.', 'I shall study this game tonight.', 'It was all in the angles.'], f: face('#d8ccf5', '<path d="M12 12l12 7h16l12-7v26q0 20-20 20T12 38z" fill="#8a6748"/><path d="M20 44q12 10 24 0v8q-12 10-24 0z" fill="#d9b98f"/><circle cx="22" cy="31" r="10.500" fill="#fff5e0" stroke="#5b3f27" stroke-width="2.500"/><circle cx="42" cy="31" r="10.500" fill="#fff5e0" stroke="#5b3f27" stroke-width="2.500"/><path d="M28 38h8l-4 8z" fill="#f0a024"/>' + eye(23, 31, 4.6) + eye(41, 31, 4.6)) },
    { k: 'mayur', n: 'Mayur the Peacock', lv: 'master', st: { bank: .2 }, d: 'Good at everything, and well aware of it.', say: ['You may admire me while you aim.', 'You have ruffled a feather.', 'Elegant, was it not?', 'Magnificent. I mean you, this time.', 'Beauty wins again.'], f: face('#ffe0ec', '<g fill="#1f9d7c"><ellipse cx="32" cy="13" rx="7" ry="12"/><ellipse cx="14" cy="20" rx="7" ry="13" transform="rotate(-42 14 20)"/><ellipse cx="50" cy="20" rx="7" ry="13" transform="rotate(42 50 20)"/><ellipse cx="7" cy="38" rx="6" ry="12" transform="rotate(-78 7 38)"/><ellipse cx="57" cy="38" rx="6" ry="12" transform="rotate(78 57 38)"/></g><g fill="#ffcf5c"><circle cx="32" cy="8" r="4"/><circle cx="11" cy="16" r="4"/><circle cx="53" cy="16" r="4"/></g><path d="M22 64q-4-34 10-38 14 4 10 38z" fill="#2262c9"/><circle cx="32" cy="32" r="12" fill="#2f77e6"/><path d="M28 36h8l-4 7z" fill="#ffd98a"/><path d="M32 20v-5M27 21l-2-4M37 21l2-4" stroke="#123a86" stroke-width="2.500" stroke-linecap="round"/>' + eye(27, 31) + eye(37, 31)) }
  ];

  /* ---------- boards: [name, playing square light and dark, frame light and dark, lines, spots, petals] ---------- */
  const BOARDS = {
    maple: ['Maple', '#f6dfb0', '#e3bd7d', '#8d4f24', '#4a230d', '#3b1d0b', '#d7263d', '#1a8f84'],
    walnut: ['Walnut', '#c89262', '#99623a', '#4a2a18', '#1f0f07', '#24110a', '#a3182a', '#f3d9a4'],
    meadow: ['Meadow', '#57ab7e', '#2c7a53', '#7a4a24', '#40200c', '#f3f6e6', '#ffcf5c', '#d8efc9'],
    lagoon: ['Lagoon', '#5aa3d6', '#28659b', '#e6edf3', '#8fa1b3', '#f4fafe', '#ffd34f', '#cfe9fb'],
    night: ['Night', '#3a4570', '#1c2340', '#2a2350', '#0d0f22', '#ffcf5c', '#ff7a86', '#8fd8ff']
  };
  /* strikers: [name, light, dark, mark, drawing] */
  const STRIKERS = {
    sky: ['Sky', '#7fb0ff', '#2c5fd8', '#fff', 'cross'], sun: ['Sunflower', '#ffe08a', '#e08a00', '#5a2d00', 'flower'], ruby: ['Comet', '#ff9aa6', '#b81432', '#fff', 'comet'],
    leaf: ['Wheel', '#a8ecc0', '#0f7a4c', '#fff', 'wheel'], plum: ['Star', '#dcb6ff', '#6a2bb0', '#fff', 'star'], pearl: ['Pearl', '#ffffff', '#b7c4d0', '#24506e', 'ring']
  };
  const SETS = { rings: ['Rings'], gloss: ['Glossy'], bloom: ['Flower'] };
  const arc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };

  /* the empty board, FULL by FULL units with the playing square PAD away from the edge */
  function board(g, look, FULL, PAD) {
    const [, l1, l2, f1, f2, ink, spot, petal] = BOARDS[look] || BOARDS.maple, L = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }, lin = (a, b, c, d, ...k) => { const q = g.createLinearGradient(a, b, c, d); k.forEach((v, i) => q.addColorStop(i / (k.length - 1), v)); return q; };
    g.fillStyle = f2; g.beginPath(); g.roundRect(0, 0, FULL, FULL, 40); g.fill(); g.fillStyle = lin(0, 0, FULL, FULL, f1, f2, f1); g.beginPath(); g.roundRect(5, 5, FULL - 10, FULL - 10, 36); g.fill();
    g.save(); g.clip(); g.globalAlpha = .14; g.strokeStyle = f2; g.lineWidth = 3; for (let i = -FULL; i < FULL; i += 23) { g.beginPath(); g.moveTo(0, i); g.bezierCurveTo(FULL * .3, i + 40, FULL * .6, i + 90, FULL, i + 170); g.stroke(); } g.restore();
    for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = x > 0 ? 0 : FULL, Y = y > 0 ? 0 : FULL, m = Math.min(PAD * .5, 24); g.fillStyle = '#f2c14e'; arc(g, X + x * m, Y + y * m, 6); g.fill(); g.fillStyle = '#8a5a10'; arc(g, X + x * m, Y + y * m, 2.4); g.fill(); }
    g.translate(PAD, PAD); g.fillStyle = '#0007'; g.beginPath(); g.roundRect(-7, -7, S + 14, S + 14, 10); g.fill(); const w = g.createRadialGradient(S / 2, S / 2, 60, S / 2, S / 2, S * .74); w.addColorStop(0, l1); w.addColorStop(1, l2); g.fillStyle = w; g.fillRect(0, 0, S, S);
    g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip(); g.globalAlpha = .13; g.strokeStyle = f2; g.lineWidth = 1.6; for (let i = -30; i < S + 30; i += 17) { g.beginPath(); g.moveTo(0, i); g.bezierCurveTo(S * .25, i + Math.sin(i) * 14, S * .7, i - Math.cos(i * 2) * 12, S, i + Math.sin(i * 3) * 9); g.stroke(); } g.restore();
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 2.6;
    for (let k = 0; k < 4; k++) {
      g.save(); g.translate(S / 2, S / 2); g.rotate(k * Math.PI / 2); g.translate(-S / 2, -S / 2); const y = S - C.LINE; L(124, y - 16, S - 124, y - 16); g.lineWidth = 4.5; L(124, y + 16, S - 124, y + 16); g.lineWidth = 2.6;
      for (const x of [124, S - 124]) { g.fillStyle = spot; arc(g, x, y, 16); g.fill(); g.stroke(); g.fillStyle = l1; arc(g, x, y, 5); g.fill(); } g.fillStyle = petal; for (let i = 0; i < 9; i++) { g.save(); g.translate(S / 2 + (i - 4) * 44, y); g.rotate(Math.PI / 4); g.globalAlpha = .55; g.fillRect(-4, -4, 8, 8); g.restore(); }
      L(70, S - 70, 210, S - 210); g.beginPath(); g.arc(219, S - 219, 21, Math.PI * .85, Math.PI * 2.65); g.stroke(); g.fillStyle = ink; g.beginPath(); g.moveTo(62, S - 62); g.lineTo(84, S - 71); g.lineTo(71, S - 84); g.fill(); g.restore();
    }
    arc(g, S / 2, S / 2, 96); g.stroke(); g.lineWidth = 5; arc(g, S / 2, S / 2, 88); g.stroke(); g.lineWidth = 2.6;
    for (let k = 0; k < 12; k++) { g.save(); g.translate(S / 2, S / 2); g.rotate(k * Math.PI / 6); g.fillStyle = k % 2 ? petal : spot; g.beginPath(); g.moveTo(0, -84); g.quadraticCurveTo(k % 2 ? 19 : 13, -52, 0, -22); g.quadraticCurveTo(k % 2 ? -19 : -13, -52, 0, -84); g.fill(); g.restore(); } g.fillStyle = spot; arc(g, S / 2, S / 2, 17); g.fill(); g.stroke();
    for (const [x, y] of C.HOLES) { g.fillStyle = f2; arc(g, x, y, 31); g.fill(); const h = g.createRadialGradient(x, y - 5, 4, x, y, 27); h.addColorStop(0, '#000'); h.addColorStop(.75, '#140c07'); h.addColorStop(1, '#3a261a'); g.fillStyle = h; arc(g, x, y, 27); g.fill(); g.strokeStyle = '#ffffff2e'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 27, .3, 2.8); g.stroke(); }
  }

  /* one piece or striker around 0, 0. k: s w b q. marks: signs that need no colour */
  function piece(g, k, r, { striker = 'sky', set = 'rings', marks = false, cb = false } = {}) {
    const st = STRIKERS[striker] || STRIKERS.sky, col = { s: [st[1], st[2], st[3]], w: ['#fffdf6', '#c4a062', '#8b6426'], b: ['#5b4c46', '#17110f', '#d9bfae'], q: cb ? ['#4fb0ea', '#00558a', '#fff'] : ['#ff6b7b', '#a80f28', '#ffe08a'] }[k];
    g.fillStyle = '#0000004d'; arc(g, r * .1, r * .22, r); g.fill(); g.fillStyle = col[1]; arc(g, 0, 0, r); g.fill(); const f = g.createRadialGradient(-r * .35, -r * .45, r * .1, 0, 0, r); f.addColorStop(0, col[0]); f.addColorStop(set === 'gloss' ? .8 : .62, set === 'gloss' || k === 's' ? col[1] : col[0]); f.addColorStop(1, col[1]); g.fillStyle = f; arc(g, 0, 0, r * .95); g.fill(); g.strokeStyle = g.fillStyle = col[2]; g.lineCap = g.lineJoin = 'round'; g.lineWidth = r * .1;
    if (k === 's') {
      arc(g, 0, 0, r * .74); g.stroke(); const d = st[4];
      if (d === 'cross') { g.lineWidth = r * .14; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.moveTo(Math.cos(a) * r * .16, Math.sin(a) * r * .16); g.lineTo(Math.cos(a) * r * .5, Math.sin(a) * r * .5); } g.stroke(); }
      if (d === 'flower') { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.ellipse(0, -r * .4, r * .12, r * .22, 0, 0, 7); g.fill(); g.restore(); } arc(g, 0, 0, r * .16); g.fill(); }
      if (d === 'comet') { for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI * 2 / 3); g.beginPath(); g.moveTo(0, -r * .1); g.quadraticCurveTo(r * .5, -r * .5, r * .05, -r * .6); g.quadraticCurveTo(r * .2, -r * .35, 0, -r * .1); g.fill(); g.restore(); } }
      if (d === 'wheel') { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * .72, Math.sin(a) * r * .72); } g.stroke(); arc(g, 0, 0, r * .2); g.fill(); }
      if (d === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = r * (i % 2 ? .24 : .56); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); }
      if (d === 'ring') { arc(g, 0, 0, r * .46); g.stroke(); arc(g, 0, 0, r * .16); g.fill(); }
    } else {
      if (set === 'rings') { arc(g, 0, 0, r * .7); g.stroke(); if (!marks) { arc(g, 0, 0, r * .36); g.stroke(); } }
      if (set === 'bloom') { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.ellipse(0, -r * .5, r * .13, r * .24, 0, 0, 7); g.fill(); g.restore(); } }
      if (k === 'q' && !marks) { g.lineWidth = r * .14; g.beginPath(); g.moveTo(-r * .3, 0); g.lineTo(r * .3, 0); g.moveTo(0, -r * .3); g.lineTo(0, r * .3); g.stroke(); }
      if (marks) { g.lineWidth = r * .2; g.beginPath(); if (k === 'w') g.arc(0, 0, r * .22, 0, 7); if (k === 'b') { const t = r * .28; g.moveTo(-t, -t); g.lineTo(t, t); g.moveTo(t, -t); g.lineTo(-t, t); } if (k === 'q') { const t = r * .36; g.moveTo(-t, t * .8); g.lineTo(-t, -t * .6); g.lineTo(-t * .4, t * .05); g.lineTo(0, -t); g.lineTo(t * .4, t * .05); g.lineTo(t, -t * .6); g.lineTo(t, t * .8); g.closePath(); } g.stroke(); }
    }
    g.fillStyle = '#ffffff'; g.globalAlpha *= set === 'gloss' || k === 's' ? .5 : .22; g.beginPath(); g.ellipse(-r * .3, -r * .5, r * .34, r * .16, -.5, 0, 7); g.fill();
  }

  /* ---------- the sound of wood: a short knock, louder for a harder hit, and a deeper one for the pocket ---------- */
  let ctx = null, noise = null, last = 0;
  function knock(v, deep) {
    if (!Apne.sound || !deep && performance.now() - last < 32) return; last = performance.now();
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * .06, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4; }
      const t = ctx.currentTime, out = ctx.createGain(); out.gain.value = Math.min(1, v) * (deep ? .5 : .42); out.connect(ctx.destination); const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(); n.buffer = noise; f.type = 'bandpass'; f.frequency.value = deep ? 520 : 1700 + Math.random() * 900; f.Q.value = .9; n.connect(f).connect(out); n.start(t);
      for (const [q, len] of deep ? [[170, .16], [92, .2]] : [[880 + Math.random() * 160, .045]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(q, t); o.frequency.exponentialRampToValueAtTime(q * .7, t + len); a.gain.setValueAtTime(deep ? .8 : .35, t); a.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(a).connect(out); o.start(t); o.stop(t + len); }
    } catch {}
  }

  /* ---------- lessons: [name, [[text, set of exercises, number], ...]] ---------- */
  const LESSONS = [
    ['The striker', [['The blue round one is your <b>striker</b>. It always starts on your line. Slide it with <b>Position</b>, or drag along the line, until it sits in the green ring.', 'place', 0], ['Now to the other side. A red spot at each end is where the line stops.', 'place', 1]]],
    ['Aim and shoot', [['Pull back anywhere on the board, like a rubber band, and let go. The dotted line shows where the striker goes. Send the white piece into a corner.', 'straight', 0], ['Move the striker first, so that it stands in line with the piece and the pocket.', 'straight', 1]]],
    ['How hard?', [['The further you pull, the harder the shot. Push the white piece into the green ring, so that it <b>stops there</b>.', 'stop', 0], ['Again, with a softer touch.', 'stop', 1], ['Once more, between two black pieces.', 'stop', 2]]],
    ['The queen', [['The red piece is the <b>queen</b>. Pocket her, and then pocket one of your own pieces to <b>cover</b> her.', 'queen', 0], ['Without a cover she comes back. Look for the cover before you take her.', 'queen', 1]]]
  ];
  const SCHOOL = [
    ['Straight shot', 'Striker, piece and pocket in one line', 'straight', 'Put the striker, the piece and the pocket in one line. Half power is plenty.'],
    ['Cut shot', 'Hit the side of the piece', 'cut', 'Think of the point on the piece that is furthest from the pocket. Hit it there, and it runs into the pocket.'],
    ['Off the wall', 'Use the frame as a helper', 'bank', 'A piece or a striker leaves the wall at about the angle at which it came. A little speed is lost.'],
    ['Combination', 'One piece pushes the next', 'combo', 'Hit the black piece so that it pushes the white one. Look at the line from the white piece to the pocket.'],
    ['Open the pack', 'Free pieces that lie together', 'open', 'Aim at the edge of the pack, not at its middle, and hit hard. Loose pieces are easy pieces.']
  ];
  const PLACES = ['First pockets', 'Thin cuts', 'Off the wall', 'Teamwork', 'The queen\'s court'];
  window.ApneCarromArt = { FOES, BOARDS, STRIKERS, SETS, board, piece, knock, LESSONS, SCHOOL, PLACES, face };
})();
