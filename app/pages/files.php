<?php defined('APNE') || exit;
switch ($p) {
case '/robots.txt':
    header('Content-Type: text/plain; charset=utf-8');
    exit("User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /settings\nDisallow: /verify\n\nSitemap: " . url('/sitemap.xml') . "\n" . (apnecolor() ? 'Sitemap: ' . url('/apnecolor/sitemap.xml') . "\n" : ''));
case '/ads.txt':
    $t = trim(setting('ads_txt')); if ($t === '') not_found(); header('Content-Type: text/plain; charset=utf-8'); exit($t . "\n");
case '/sitemap.xml':
    header('Content-Type: application/xml; charset=utf-8'); $g = games(); $last = $g ? max(array_column($g, 'updated_at')) : date('Y-m-d'); $u = [['/', $last], ['/games', $last]]; require_once APP . '/lib/play.php'; foreach (daily_kinds() as $x) $u[] = [$x[1], date('Y-m-d')];
    foreach (CATS as $k => $_) if (in_cat($k)) $u[] = ["/category/$k", $last]; foreach ($g as $x) $u[] = ['/games/' . $x['slug'], $x['updated_at']];
    if (($n = game('nonogram')) && $n['visible']) { require_once APP . '/lib/nonopages.php'; $u[] = ['/hi/games/nonogram', $n['updated_at']]; foreach (nono_pages() as $k => $_) $u[] = ["/games/nonogram/$k", $n['updated_at']]; }
    foreach (rows('SELECT slug, updated_at FROM pages') as $x) $u[] = ['/' . $x['slug'], $x['updated_at']]; $u[] = ['/contact', null]; if (guides()) { $u[] = ['/guides', max(array_column(guides(), 5))]; foreach (guides() as $x) $u[] = ['/guides/' . $x[0], $x[5]]; }
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'; foreach ($u as [$l, $d]) echo '<url><loc>', e(url($l)), '</loc>', $d ? '<lastmod>' . substr($d, 0, 10) . '</lastmod>' : '', '</url>'; exit('</urlset>');
case '/manifest.webmanifest':
    header('Content-Type: application/manifest+json'); $i = fn($s, $m = 'any') => ['src' => asset('assets/icons/' . ($m === 'any' ? "icon-$s" : "mask-$s") . '.png'), 'sizes' => "{$s}x$s", 'type' => 'image/png', 'purpose' => $m];
    exit(json_encode(['id' => '/', 'name' => SITE, 'short_name' => SITE, 'description' => 'Free card, puzzle, board and brain games.', 'start_url' => '/', 'scope' => '/', 'display' => 'standalone', 'background_color' => '#14221F', 'theme_color' => '#0E1916', 'categories' => ['games'], 'screenshots' => [['src' => asset('assets/shots/phone-home.png'), 'sizes' => '720x1280', 'type' => 'image/png', 'form_factor' => 'narrow', 'label' => 'Home page with games'], ['src' => asset('assets/shots/phone-daily.png'), 'sizes' => '720x1280', 'type' => 'image/png', 'form_factor' => 'narrow', 'label' => 'Daily Solitaire'], ['src' => asset('assets/shots/wide.png'), 'sizes' => '1280x720', 'type' => 'image/png', 'form_factor' => 'wide', 'label' => 'Apne Games on a computer']], 'icons' => [$i(192), $i(512), $i(512, 'maskable')],
        'shortcuts' => [['name' => 'Daily Sudoku', 'url' => '/daily'], ['name' => 'Daily Nonogram', 'url' => '/daily/nonogram'], ['name' => 'Daily Solitaire', 'url' => '/daily/solitaire'], ['name' => 'All games', 'url' => '/games']]], JSON_UNESCAPED_SLASHES));
case '/offline':
    render(['title' => 'You are offline', 'noindex' => true], '<div class="wrap narrow center"><img src="' . asset('assets/404.svg') . '" alt="" width="300" height="200"><h1>You are offline</h1><p>This page is not saved on your device yet. These games are ready to play:</p><div class="row mid" id="offlist"></div></div>');
case '/sw.js':
    header('Content-Type: application/javascript; charset=utf-8'); header('Cache-Control: no-cache');
    $shell = ['/offline']; foreach (['assets/site.css', 'assets/apne.js', 'assets/wide.js', 'assets/shell.js', 'assets/plus.js', 'assets/home.js', 'assets/logo.svg', 'assets/404.svg'] as $f) $shell[] = asset($f); array_push($shell, '/assets/fonts/bricolage.woff2', '/assets/fonts/figtree.woff2', '/manifest.webmanifest');
    exit('const SHELL=' . json_encode($shell, JSON_UNESCAPED_SLASHES) . ";\n" . file_get_contents(APP . '/data/sw.js'));
}
