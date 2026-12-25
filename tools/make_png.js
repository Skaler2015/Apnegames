/* Renders app icons and share pictures. Developer tool: node make_png.js <site dir> */
const { chromium } = require('playwright'), fs = require('fs'), d = process.argv[2];
const u = f => 'data:image/svg+xml;base64,' + fs.readFileSync(d + '/' + f).toString('base64'), font = 'data:font/woff2;base64,' + fs.readFileSync(d + '/assets/fonts/bricolage.woff2').toString('base64');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, html, out, t = false) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>@font-face{font-family:B;src:url(${font});font-weight:500 800}*{margin:0;box-sizing:border-box}body{font-family:B;overflow:hidden}</style>` + html); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: d + '/' + out, omitBackground: t }); };
  for (const s of [48, 192, 512]) await shot(s, s, `<img src="${u('assets/logo.svg')}" width=${s} style="display:block">`, `assets/icons/icon-${s}.png`, true);
  await shot(180, 180, `<body style="background:#ffb52e"><img src="${u('assets/logo.svg')}" width=180 style="display:block">`, 'assets/icons/icon-180.png');
  await shot(512, 512, `<body style="background:#ffb52e"><img src="${u('assets/logo.svg')}" width=400 style="display:block;margin:56px">`, 'assets/icons/mask-512.png');
  const brand = `<div style="display:flex;align-items:center;gap:18px;font-size:44px;font-weight:800"><img src="${u('assets/logo.svg')}" width=72>Apne Games</div>`;
  await shot(1200, 630, `<body style="background:#14221f url(${u('assets/hero.svg')}) 50% 100%/cover;color:#fff;padding:60px 70px">${brand}<h1 style="font-size:78px;line-height:1.02;margin-top:100px;width:500px">Free games, ready to play</h1>`, 'assets/og/home.png');
  const G = { solitaire: ['Solitaire', '#ec3f5c'], ludo: ['Ludo', '#c47a08'], sudoku: ['Sudoku', '#2473f5'], nonogram: ['Nonogram', '#a42bc9'], 2048: ['2048', '#f8691f'], chess: ['Chess', '#0f8d69'] };
  for (const [k, [n, c]] of Object.entries(G)) await shot(1200, 630, `<body style="background:${c};color:#fff"><img src="${u(`gamefiles/${k}/thumb.svg`)}" height=630 style="position:absolute;right:0"><div style="padding:60px 70px;width:600px">${brand}<h1 style="font-size:108px;line-height:1;margin-top:120px">${n}</h1><p style="font-size:42px;font-weight:600">Play free online</p></div>`, `assets/og/${k}.png`);
  await p.setViewportSize({ width: 900, height: 420 }); await p.setContent('<body style="background:#14221f">' + ['w', 'b'].map(s => [...'kqrbnp'].map(k => `<img width=110 style="background:${s == 'w' ? '#19a67f' : '#e9fff6'}" src="${u(`gamefiles/chess/${s}${k}.svg`)}">`).join('')).join('<br>') + '<br>' + ['pawn', 'knight', 'heart', 'die', 'tile', 'moon'].map(a => `<img width=90 src="${u(`assets/avatars/${a}.svg`)}">`).join(' ') + `<img height=120 src="${u('assets/404.svg')}">`); await p.screenshot({ path: process.argv[3] });
  await b.close();
})();
