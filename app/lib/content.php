<?php
declare(strict_types=1);
defined('APNE') || exit;

const CATS = [
    'card' => ['name' => 'Card', 'c' => '#d92f50', 'd' => '#a81a40', 'art' => 'M50 2C60 24 97 42 97 66 97 87 68 91 56 75 58 86 64 93 71 97H29C36 93 42 86 44 75 32 91 3 87 3 66 3 42 40 24 50 2Z',
        'title' => 'Free online card games', 'meta' => 'Play free card games in your browser: Klondike Solitaire with Draw 1 or Draw 3, and 13-card Rummy against the computer. Hints, saved games, no download.', 'text' => 'Calm card games for a short break or a long evening. Shuffle, plan a few moves ahead, and pick up later where you left off.'],
    'puzzle' => ['name' => 'Puzzle', 'c' => '#c4480a', 'd' => '#a8380a', 'art' => 'M10 34H34C24 8 62 8 54 34H84V58C108 48 108 88 84 78V98H10Z',
        'title' => 'Free online puzzle games', 'meta' => 'Free puzzle games online: Sudoku, 2048, Nonogram, Minesweeper, Word Search, Block Puzzle and Water Sort. Play on any phone or computer, with saved progress.', 'text' => 'Numbers and pictures to work out one step at a time. Every puzzle here can be solved by thinking, and there is always another one waiting.'],
    'board' => ['name' => 'Board', 'c' => '#0b7f60', 'd' => '#075942', 'art' => 'M50 4A20 20 0 0 1 61 41C62 62 82 72 84 97H16C18 72 38 62 39 41A20 20 0 0 1 50 4Z',
        'title' => 'Free online board games', 'meta' => 'Free board games in your browser: Ludo, Carrom, Chess, Checkers, Snakes & Ladders and Four in a Row. Play the computer or share one phone with friends.', 'text' => 'Family favourites without the box. Play the computer on your own, or pass one phone around the table.'],
    'brain' => ['name' => 'Brain', 'c' => '#8f22b3', 'd' => '#6a1487', 'art' => 'M50 4C22 4 8 26 14 46 18 58 30 62 32 74H68C70 62 82 58 86 46 92 26 78 4 50 4ZM34 80H66V88H34ZM40 92H60V99H40Z',
        'title' => 'Free online brain games', 'meta' => 'Free brain games online: Sudoku, Chess, Nonogram, Minesweeper, Memory Match and more, from gentle to expert. No account and no download needed.', 'text' => 'Logic and planning games that reward careful thinking. Start gently, then turn the level up when you are ready.'],
];
const ICONS = [
    'home' => 'M3 11 12 4l9 7M6 9v11h12V9M10 20v-6h4v6', 'games' => 'M7 7h10a5 5 0 0 1 5 5v3a3.5 3.5 0 0 1-6.3 2H8.3A3.5 3.5 0 0 1 2 15v-3a5 5 0 0 1 5-5ZM7 10.5v4M5 12.5h4M16 11h.01M18 14h.01',
    'daily' => 'M4 6h16v14H4ZM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4', 'profile' => 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.5-6 8-6s8 2 8 6', 'search' => 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 21 21', 'back' => 'M15 5l-7 7 7 7', 'close' => 'M6 6l12 12M18 6 6 18', 'check' => 'M4 12l5 5L20 6',
    'look' => 'M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0', 'help' => 'M9 9a3 3 0 1 1 4.2 2.8C12.4 12.2 12 13 12 14M12 17.5v.5M12 3a9 9 0 1 0 .01 0',
    'sun' => 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4', 'moon' => 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z'];
/* how many people can play, and other words people search for. Uploaded games simply go without. */
const PLAYERS = ['solitaire' => '1 player', 'ludo' => '1 to 4 players', 'sudoku' => '1 to 4 players', '2048' => '1 player', 'chess' => '1 or 2 players', 'nonogram' => '1 player',
    'carrom' => '1 to 4 players', 'snakes-ladders' => '1 to 4 players, one device', 'minesweeper' => '1 to 4 players', 'memory-match' => '1 player', 'word-search' => '1 player', 'rummy' => '1 player vs computer', 'checkers' => '1 or 2 players, one device', 'four-in-a-row' => '1 or 2 players, one device', 'block-puzzle' => '1 player', 'water-sort' => '1 player', 'sand-rangoli' => '1 player'];
const WORDS = ['solitaire' => 'klondike patience cards taash tash single spider freecell pyramid tripeaks peaks thirteen', 'ludo' => 'pachisi parchisi dice pasa loodo family friends multiplayer online room team teams puzzles', 'sudoku' => 'number numbers logic grid soduku daily killer jigsaw diagonal kids 4x4 6x6 race friends online', '2048' => 'tiles merge numbers slide swipe', 'chess' => 'shatranj king queen checkmate strategy 960 puzzles mate openings multiplayer online room lessons', 'nonogram' => 'picross hanjie griddler picture cross logic paint',
    'carrom' => 'carom karrom carrum striker queen coins pool friends multiplayer online room team 2v2 point freestyle trick shots puzzles daily practice lessons cup', 'snakes-ladders' => 'saanp seedhi sidi snake ladder chutes dice pasa kids friends multiplayer', 'minesweeper' => 'mines mine bomb sweeper flags logic hexagon honeycomb daily friends multiplayer online room race lessons', 'memory-match' => 'pairs matching concentration flip remember kids', 'word-search' => 'words letters find puzzle vocabulary spelling english', 'rummy' => 'rami remi indian 13 card cards taash tash sequence', 'checkers' => 'draughts draft dama king jump friends multiplayer', 'four-in-a-row' => 'connect 4 four line discs drop friends multiplayer', 'block-puzzle' => 'blocks bricks shapes fit lines', 'water-sort' => 'colour color tubes pour liquid bottle sorting', 'sand-rangoli' => 'ret rangoli sand sort art colour color scratch boxes belt picture pictures relaxing asmr zen daily india'];
function icon(string $n): string { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' . ICONS[$n] . '"/></svg>'; }

function games(bool $all = false): array { static $g = null; $g ??= rows('SELECT * FROM games ORDER BY sort, id'); return $all ? $g : array_values(array_filter($g, fn($x) => $x['visible'])); }
function game(string $slug): ?array { foreach (games(true) as $g) if ($g['slug'] === $slug) return $g; return null; }
function in_cat(string $c): array { return array_values(array_filter(games(), fn($g) => in_array($c, explode(',', $g['cats']), true))); }
function thumb(array $g): string { return asset($g['thumb']); }
function cat_names(array $g): string { return implode(', ', array_map(fn($c) => CATS[$c]['name'], array_filter(explode(',', $g['cats']), fn($c) => isset(CATS[$c])))); }
/** Guides of the visible games: game => [address, title, search title, search description, card line, date, text]. */
function guides(): array { static $g = null; return $g ??= array_filter(require APP . '/data/guides.php', fn($k) => ($x = game((string)$k)) && $x['visible'], ARRAY_FILTER_USE_KEY); }
function guide_card(string $k, array $x): string { return '<a class="gcard" href="/guides/' . $x[0] . '"><img src="' . e(thumb(game($k))) . '" alt="" width="92" height="92" loading="lazy"><div><h3>' . e($x[1]) . '</h3><span>' . e($x[4]) . '</span></div></a>'; }
function find_words(array $g): string { return mb_strtolower($g['name'] . ' ' . cat_names($g) . ' ' . $g['tagline'] . ' ' . (WORDS[$g['slug']] ?? '')); }
function game_card(array $g, bool $lazy = true, bool $big = false): string {
    $play = "gamefiles/{$g['slug']}/play.svg"; $who = PLAYERS[$g['slug']] ?? '';
    return '<a class="game" href="/games/' . e($g['slug']) . '" data-find="' . e(find_words($g)) . '" style="--c:' . e($g['color']) . ';--d:' . e($g['dark'] ?: '#1e312c') . '"><div class="art"' . (is_file(ROOT . "/$play") ? ' data-play="' . e(asset($play)) . '"' : '') . '><img src="' . e(thumb($g)) . '" alt="" width="400" height="400"' . ($lazy ? ' loading="lazy"' : '') . '></div><div class="txt">' . ($big ? '<b class="tag">Featured</b>' : '') . '<h3>' . e($g['name']) . '</h3><span>' . e($g['tagline']) . '</span><small>' . e(cat_names($g)) . ($who ? '<br>' . $who : '') . '</small>' . ($big ? '<b class="btn go">Play</b>' : '') . '</div></a>';
}
const PLAY = '<b class="play"><svg viewBox="0 0 20 22" aria-hidden="true"><path d="M2 2.5v17a1.5 1.5 0 0 0 2.3 1.3l13-8.5a1.5 1.5 0 0 0 0-2.6l-13-8.5A1.5 1.5 0 0 0 2 2.5Z"/></svg></b>';
function game_slim(array $g, bool $lazy = true): string { return '<a class="slim" href="/games/' . e($g['slug']) . '" style="--c:' . e($g['color']) . '"><img src="' . e(thumb($g)) . '" alt="" width="92" height="92"' . ($lazy ? ' loading="lazy"' : '') . '><div><h3>' . e($g['name']) . '</h3><span>' . e($g['tagline']) . '</span></div>' . PLAY . '</a>'; }

/** Is an admin signed in? Used to look at the site during maintenance. */
function admin_peek(): bool {
    if (empty($_COOKIE['apne_admin'])) return false;
    session_open('apne_admin'); $ok = !empty($_SESSION['admin']) && !empty($_SESSION['ok2']); session_write_close(); $_SESSION = []; return $ok;
}
function ads_on(): bool { return setting('ads_on') === '1'; }
function apnecolor(): bool { return is_file(ROOT . '/apnecolor/storage/private/installed.lock'); }
function ad(string $slot): string { $c = ads_on() ? trim(setting("ad_$slot")) : ''; return $c === '' ? '' : '<aside class="ad" aria-label="Advertisement"><small>Advertisement</small>' . $c . '</aside>'; }
function nonce(): string { static $n = null; return $n ??= base64_encode(random_bytes(12)); }
function count_visit(): void {
    if (preg_match('/bot|crawl|spider|slurp|preview|facebookexternal|curl|wget|python|headlesschrome-lighthouse/i', $_SERVER['HTTP_USER_AGENT'] ?? 'bot')) return;
    $v = substr(hash_hmac('sha256', ip() . '|' . $_SERVER['HTTP_USER_AGENT'] . '|' . date('Y-m-d'), (string)config('app_key'), true), 0, 16);
    q('INSERT INTO visits (day, visitor) VALUES (?, ?) ON DUPLICATE KEY UPDATE views = views + 1', [date('Y-m-d'), $v]);
}

/** Prints a full page and stops. meta: title, desc, noindex, ld (array), css[], js[], data (array), ads (bool), bare, image, nav, private */
function render(array $m, string $body): never {
    $live = installed(); $u = $live && empty($m['bare']) ? user() : null; $p = path(); $n = nonce(); $ads = !empty($m['ads']) && $live && ads_on();
    if ($live && !is_post() && http_response_code() === 200) count_visit();
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: ' . (!empty($m['private']) || $u ? 'private, no-store' : 'no-cache'));
    header('X-Frame-Options: SAMEORIGIN');
    if (is_https()) header('Strict-Transport-Security: max-age=31536000');
    header("Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; style-src 'self' 'unsafe-inline'" . ($ads ? " https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; img-src 'self' data: blob: https:; frame-src 'self' https:; connect-src 'self' https:; font-src 'self' data: https:" : "; script-src 'self' 'nonce-$n'; img-src 'self' data: blob:; frame-src 'self'; connect-src 'self'"));
    $title = $m['title'] === SITE || !empty($m['full']) ? $m['title'] : $m['title'] . ' | ' . SITE;
    $canon = url($m['canon'] ?? $p); $img = url($m['image'] ?? '/assets/og/home.png'); $desc = $m['desc'] ?? '';
    $nav = [['/', 'home', 'Home'], ['/games', 'games', 'Games'], ['/daily', 'daily', 'Daily'], ['/profile', 'profile', 'Profile']];
    $on = $m['nav'] ?? '';
    $data = ($m['data'] ?? []) + ['uid' => $u ? 'u' . $u['id'] : null, 'fresh' => time()];
    if ($live && empty($m['bare'])) $data['all'] = array_map(fn($g) => ['s' => $g['slug'], 'n' => $g['name'], 'd' => $g['tagline'], 'c' => cat_names($g), 't' => thumb($g), 'w' => find_words($g)], games());
    ?><!DOCTYPE html>
<html lang="<?= $lg = $m['lang'] ?? 'en' ?>">
<head>
<meta charset="utf-8">
<title><?= e($title) ?></title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<?php if ($desc): ?><meta name="description" content="<?= e($desc) ?>">
<?php endif; if (!empty($m['noindex'])): ?><meta name="robots" content="noindex">
<?php else: ?><link rel="canonical" href="<?= e($canon) ?>">
<?php foreach ($m['langs'] ?? [] as $k => $h): ?><link rel="alternate" hreflang="<?= $k ?>" href="<?= e(url($h)) ?>">
<?php endforeach; ?><meta property="og:site_name" content="<?= SITE ?>"><meta property="og:type" content="<?= $m['og'] ?? 'website' ?>"><meta property="og:locale" content="<?= $lg ?>_IN"><meta property="og:title" content="<?= e($title) ?>"><meta property="og:description" content="<?= e($desc) ?>"><meta property="og:url" content="<?= e($canon) ?>"><meta property="og:image" content="<?= e($img) ?>"><?php if (str_contains($img, '/assets/og/')): ?><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><?php endif; ?><meta property="og:image:alt" content="<?= e($m['title']) ?>"><meta name="twitter:card" content="summary_large_image">
<?php endif; ?>
<meta name="theme-color" content="#0E1916">
<script nonce="<?= $n ?>">(d=>{d.classList.add('js');try{const t=JSON.parse(localStorage.getItem('apne.theme'));if(t==='light'||t==='dark')d.dataset.theme=t}catch{}const l=d.dataset.theme?d.dataset.theme==='light':matchMedia('(prefers-color-scheme:light)').matches;if(l)document.querySelector('[name=theme-color]').content='#FFFFFF'})(document.documentElement)</script>
<link rel="icon" href="<?= asset('assets/logo.svg') ?>" type="image/svg+xml"><link rel="icon" href="<?= asset('assets/icons/icon-48.png') ?>" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="<?= asset('assets/icons/icon-180.png') ?>">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/assets/fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="<?= asset('assets/site.css') ?>">
<?php foreach ($m['css'] ?? [] as $c): ?><link rel="stylesheet" href="<?= asset($c) ?>">
<?php endforeach; foreach ($m['ld'] ?? [] as $ld): ?><script type="application/ld+json" nonce="<?= $n ?>"><?= js(['@context' => 'https://schema.org'] + $ld) ?></script>
<?php endforeach;
    if ($live && $p === '/' && ($gv = setting('google_verify'))): ?><meta name="google-site-verification" content="<?= e($gv) ?>">
<?php endif; if ($ads) echo setting('ad_head'), "\n"; ?>
</head>
<body class="<?= e(trim(($m['class'] ?? '') . ($u ? '' : ' guest'))) ?>">
<a class="skip" href="#main">Skip to content</a>
<?php if (empty($m['bare'])):
    if ($live && setting('notice_on') === '1' && setting('notice_text') !== '' && empty($m['play'])): ?><p class="note"><?= setting('notice_link') !== '' ? '<a href="' . e(setting('notice_link')) . '">' . e(setting('notice_text')) . '</a>' : e(setting('notice_text')) ?></p>
<?php endif; ?>
<header<?= $lg === 'en' ? '' : ' lang="en"' ?>><div class="wrap">
  <a class="brand" href="/" aria-label="Apne Games, home"><img src="<?= asset('assets/logo.svg') ?>" alt="" width="38" height="38"><span><?= SITE ?></span></a>
  <nav class="toplinks" aria-label="Main"><a href="/games"<?= $on === 'games' ? ' aria-current="page"' : '' ?>>Games</a><a href="/daily"<?= $on === 'daily' ? ' aria-current="page"' : '' ?>>Daily</a><?php if ($live && (int)setting('schema') >= 3): ?><a href="/leaderboard"<?= $on === 'board' ? ' aria-current="page"' : '' ?>>Leaderboard</a><?php endif; ?></nav>
  <a class="round" id="opensearch" href="/games" aria-label="Search games"><?= icon('search') ?></a>
  <button class="round needjs" id="theme" type="button" aria-label="Change between light and dark theme"><span class="td"><?= icon('sun') ?></span><span class="tl"><?= icon('moon') ?></span></button>
  <?php if ($u): ?><a class="btn alt" href="/profile">Profile</a><?php else: ?><a class="btn login" href="/login">Log in</a><a class="btn" href="/signup">Sign up</a><?php endif; ?>
</div></header>
<?php endif; ?>
<main id="main"><?php if ($f = flash()): ?><div class="wrap"><p class="msg <?= e($f[1]) ?>" role="status"><?= e($f[0]) ?></p></div><?php endif; ?><?= $body ?></main>
<?php if (empty($m['bare'])): ?>
<footer<?= $lg === 'en' ? '' : ' lang="en"' ?>><div class="wrap">
  <a class="brand" href="/"><img src="<?= asset('assets/logo.svg') ?>" alt="" width="38" height="38" loading="lazy"><?= SITE ?></a>
  <nav aria-label="Footer"><a href="/games">All games</a><a href="/daily">Daily puzzles</a><a href="/guides">Guides</a><?php if ($live && (int)setting('schema') >= 3): ?><a href="/leaderboard">Leaderboard</a><?php endif; ?><a href="/profile">Your progress</a><a href="/about">About</a><a href="/contact">Contact</a><a href="/privacy">Privacy Policy</a><a href="/terms">Terms</a><a href="/disclaimer">Disclaimer</a><button type="button" id="install" hidden>Add to Home Screen</button></nav>
  <p>Always free. No payments, no betting, no cash prizes.</p>
</div></footer>
<nav<?= $lg === 'en' ? '' : ' lang="en"' ?> class="menu" aria-label="Main menu"><?php foreach ($nav as [$h, $i, $t]): ?><a href="<?= $h ?>"<?= $on === $i ? ' aria-current="page"' : '' ?>><?= icon($i) . $t ?></a><?php endforeach; ?></nav>
<dialog id="finder" aria-label="Search games"><div class="findtop"><form class="search" action="/games" role="search"><?= icon('search') ?><input name="q" type="search" placeholder="Name, category or word" aria-label="Search games" autocomplete="off" maxlength="60"></form><button class="round" type="button" aria-label="Close search"><?= icon('close') ?></button></div><p role="status"></p><div class="wide"></div></dialog>
<?php endif; ?>
<div id="toast" role="status"></div>
<?php if (empty($m['nojs'])): ?>
<script nonce="<?= $n ?>">window.APNE=<?= js($data) ?>;</script>
<script src="<?= asset('assets/apne.js') ?>"></script>
<?php foreach ($m['js'] ?? [] as $s): ?><script src="<?= asset($s) ?>"></script>
<?php endforeach; endif; ?>
</body>
</html><?php
    exit;
}
function not_found(): never { http_response_code(404); render(['title' => 'Page not found', 'noindex' => true], '<div class="wrap narrow center"><img src="' . asset('assets/404.svg') . '" alt="" width="300" height="200"><h1>This page is off the board</h1><p>The link may be old, or the address has a typing mistake.</p><div class="row mid"><a class="btn" href="/">Go to Home</a><a class="btn alt" href="/games">See all games</a></div></div>'); }
function crumbs(array $items): array { $l = []; foreach ($items as $i => [$n, $h]) $l[] = ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $n, 'item' => url($h)]; return ['@type' => 'BreadcrumbList', 'itemListElement' => $l]; }
