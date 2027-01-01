<?php
declare(strict_types=1);
defined('APNE') || exit;

$p = path();
if (str_starts_with($p, '/index.php')) redirect('/', 301);
if (str_starts_with((string)($_SERVER['REQUEST_URI'] ?? ''), '//')) redirect('/', 301);
if (!installed()) { if ($p !== '/install') redirect('/install'); require APP . '/install.php'; exit; }
if ($p === '/install') { http_response_code(403); render(['title' => 'Already installed', 'noindex' => true], '<div class="wrap narrow"><h1>Already installed</h1><p>The installer is locked. Everything else is managed in the <a href="/admin">admin panel</a>.</p></div>'); }

/* addresses from the earlier site: moved pages answer 301 in one step, removed ones 410 */
if (!is_post() && preg_match('#^/([a-z0-9-]{2,60})(/index\.html?|\.html?)?$#i', $p, $m)) {
    $old = strtolower($m[1]); $to = ['index' => '/', 'home' => '/', 'about-us' => '/about', 'contact-us' => '/contact', 'privacy-policy' => '/privacy', 'terms-and-conditions' => '/terms', 'terms-of-use' => '/terms', 'snakes-and-ladders' => '/games/snakes-ladders', 'snake-and-ladder' => '/games/snakes-ladders'][$old] ?? null;
    $own = in_array($old, ['games', 'daily', 'guides', 'leaderboard', 'profile', 'settings', 'login', 'signup', 'verify', 'forgot', 'reset', 'logout', 'offline', 'admin', 'about', 'contact', 'privacy', 'terms', 'disclaimer'], true);
    if ($own && !empty($m[2])) $to = "/$old"; if (!$to && !$own && ($g = game($old)) && $g['visible']) $to = "/games/$old"; if ($to) redirect($to, 301);
}
if (in_array($p, preg_split('/\R/', setting('gone')), true) && $p !== '/' && !str_starts_with($p, '/admin')) { http_response_code(410); render(['title' => 'This page was removed', 'noindex' => true], '<div class="wrap narrow center"><img src="' . asset('assets/404.svg') . '" alt="" width="300" height="200"><h1>This page was removed</h1><p>It belonged to an earlier version of the site and has no replacement.</p><div class="row mid"><a class="btn" href="/">Go to Home</a><a class="btn alt" href="/games">See all games</a></div></div>'); }

/* one address per page: no trailing slash */
$rawPath = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
if ($rawPath !== '/' && str_ends_with($rawPath, '/') && !is_post()) redirect($p, 301);

if ($p === '/admin' || str_starts_with($p, '/admin/')) { require APP . '/admin/admin.php'; exit; }

if (setting('maintenance') === '1' && !admin_peek()) {
    if (str_starts_with($p, '/api/')) json_out(['ok' => false, 'error' => 'Maintenance'], 503);
    if (!in_array($p, ['/sw.js', '/manifest.webmanifest', '/robots.txt'], true)) {
        http_response_code(503); header('Retry-After: 3600');
        render(['title' => 'Back soon', 'noindex' => true, 'bare' => true], '<div class="wrap narrow center"><img src="' . asset('assets/logo.svg') . '" width="96" height="96" alt=""><h1>Back soon</h1><p>' . e(setting('maintenance_text') ?: 'We are making Apne Games better. Please come back in a little while.') . '</p></div>');
    }
}
if (str_starts_with($p, '/api/')) { require APP . '/api.php'; exit; }

$pages = ['/' => 'home', '/games' => 'games', '/daily' => 'daily', '/daily/nonogram' => 'daily', '/daily/solitaire' => 'daily', '/leaderboard' => 'leaderboard', '/guides' => 'guides', '/profile' => 'profile', '/contact' => 'contact', '/login' => 'auth', '/signup' => 'auth', '/verify' => 'auth', '/forgot' => 'auth', '/reset' => 'auth', '/logout' => 'auth', '/settings' => 'settings',
    '/sitemap.xml' => 'files', '/robots.txt' => 'files', '/ads.txt' => 'files', '/manifest.webmanifest' => 'files', '/sw.js' => 'files', '/offline' => 'files'];
if (isset($pages[$p])) { require APP . "/pages/{$pages[$p]}.php"; exit; }
if (preg_match('#^/games/([a-z0-9-]{1,40})$#', $p, $m) && ($game = game($m[1])) && $game['visible']) { require APP . '/pages/game.php'; exit; }
if ($p === '/games/nonogram/color') redirect('/games/nonogram', 301); /* the levels with several colours have ended */
if (preg_match('#^/games/nonogram/([a-z]{1,20})$#', $p, $m)) { require APP . '/pages/nonogram.php'; exit; }
if ($p === '/hi/games/nonogram' && ($game = game('nonogram')) && $game['visible']) { $lang = 'hi'; require APP . '/pages/game.php'; exit; }
if ($p === '/guides/nonogram') redirect('/guides/how-to-solve-nonograms', 301);
if ($p === '/games/sand-rangoli/play' && ($game = game('sand-rangoli')) && $game['visible']) { require APP . '/pages/sand.php'; exit; }
if (preg_match('#^/category/([a-z]+)$#', $p, $m) && isset(CATS[$m[1]])) { $cat = $m[1]; require APP . '/pages/games.php'; exit; }
if (preg_match('#^/guides/([a-z0-9-]{1,60})$#', $p, $m)) { require APP . '/pages/guides.php'; exit; }
if (preg_match('#^/(about|privacy|terms|disclaimer)$#', $p, $m)) { require APP . '/pages/info.php'; exit; }
not_found();
