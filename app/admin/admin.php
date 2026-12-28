<?php
declare(strict_types=1);
defined('APNE') || exit;
session_open('apne_admin'); header('X-Robots-Tag: noindex'); require APP . '/lib/mail.php';
$sub = trim(substr($p, 6), '/') ?: 'home'; $err = null;
$frame = function (string $title, string $body, bool $nav = true) use (&$err, $sub) {
    $links = ['home' => 'Dashboard', 'games' => 'Games', 'players' => 'Players', 'messages' => 'Messages', 'pages' => 'Pages', 'settings' => 'Settings', 'account' => 'My account'];
    $h = '<div class="wrap adm"><div class="ahead"><a class="brand" href="/admin"><img src="' . asset('assets/logo.svg') . '" alt="" width="38" height="38">Admin</a>' . ($nav ? '<form method="post" action="/admin/logout">' . csrf_field() . '<button class="btn alt small">Log out</button></form>' : '') . '</div>';
    if ($nav) { $h .= '<nav class="chips" aria-label="Admin">'; foreach ($links as $k => $t) $h .= '<a href="/admin' . ($k === 'home' ? '' : "/$k") . '"' . ($k === $sub ? ' aria-current="page"' : '') . '>' . $t . ($k === 'messages' && ($n = (int)val('SELECT COUNT(*) FROM messages WHERE is_read = 0')) ? " ($n)" : '') . '</a>'; $h .= '</nav>'; }
    if ($f = flash()) $h .= '<p class="msg ' . e($f[1]) . '" role="status">' . e($f[0]) . '</p>';
    render(['title' => $title, 'noindex' => true, 'private' => true, 'bare' => true, 'data' => ['sw' => false]], $h . "<h1>$title</h1>" . ($err ? '<p class="msg bad" role="alert">' . e($err) . '</p>' : '') . $body . '</div>');
};
$pw = fn(string $l, string $n, string $a) => "<label>$l<span class=\"pw\"><input type=\"password\" name=\"$n\" autocomplete=\"$a\" required maxlength=\"72\"><button type=\"button\" data-eye aria-label=\"Show password\">Show</button></span></label>";
$inp = fn(string $l, string $n, mixed $v = '', string $more = '', string $type = 'text') => "<label>$l<input name=\"$n\" type=\"$type\" value=\"" . e($v) . "\" $more></label>";
$area = fn(string $l, string $n, string $v, int $rows = 6, string $help = '') => "<label>$l<textarea name=\"$n\" rows=\"$rows\">" . e($v) . '</textarea></label>' . ($help ? "<small>$help</small>" : '');
$tick = fn(string $l, string $n, bool $on) => "<label class=\"tick\"><input type=\"checkbox\" name=\"$n\" value=\"1\"" . ($on ? ' checked' : '') . ">$l</label>";
$text = fn(string $k, int $max) => is_string($_POST[$k] ?? null) ? mb_substr(str_replace(["\0", "\r\n"], ['', "\n"], mb_scrub($_POST[$k])), 0, $max) : '';
if (is_post()) csrf_check();

/* ---------- sign in: password, then an email code ---------- */
$me = !empty($_SESSION['admin']) ? row('SELECT * FROM admins WHERE id = ?', [$_SESSION['admin']]) : null;
if ($me && ((int)$me['sess_ver'] !== (int)$_SESSION['ver'] || time() - (int)$_SESSION['seen'] > (empty($_SESSION['ok2']) ? 900 : 7200))) { $me = null; $_SESSION = []; }
if ($sub === 'logout') { if (is_post()) { $_SESSION = []; session_destroy(); setcookie('apne_admin', '', ['expires' => 1, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Strict']); } redirect('/admin'); }
if (!$me) {
    if (is_post() && $sub === 'home') {
        $m = strtolower(post('email', 190));
        if (!allow('admin-ip:' . ip(), 10, 900) || !allow("admin:$m|" . ip(), 6, 900) || !allow("admin-all:$m", 60, 3600)) $err = 'Too many tries. Please wait 15 minutes.';
        else {
            $a = row('SELECT * FROM admins WHERE email = ?', [$m]); $ok = password_verify(secret_post('password'), $a['pass_hash'] ?? password_hash('x', PASSWORD_DEFAULT));
            if (!$a || !$ok) $err = 'The email or password is not right.';
            else { session_regenerate_id(true); $_SESSION['admin'] = (int)$a['id']; $_SESSION['ver'] = (int)$a['sess_ver']; $_SESSION['seen'] = time(); $_SESSION['ok2'] = false; if ($x = otp_send('admin', $a['email'])) { $err = $x; unset($_SESSION['admin']); } else redirect('/admin/verify'); }
        }
    } elseif ($sub !== 'home') redirect('/admin');
    $frame('Admin login', '<form method="post" class="form narrow0">' . csrf_field() . $inp('Email', 'email', post('email'), 'required autocomplete="username"', 'email') . $pw('Password', 'password', 'current-password') . '<button class="btn">Continue</button></form>', false);
}
if (empty($_SESSION['ok2'])) {
    if (is_post() && $sub === 'verify') {
        if (post('do') === 'resend') { $err = otp_resend('admin'); if (!$err) { flash('A new code is on its way.'); redirect('/admin/verify'); } }
        else { $r = otp_verify('admin', preg_replace('/\D/', '', post('code', 12))); if ($r['ok']) { session_regenerate_id(true); $_SESSION['ok2'] = true; $_SESSION['seen'] = time(); $_SESSION['csrf'] = bin2hex(random_bytes(24)); unlimit('admin-ip:' . ip()); q('UPDATE admins SET last_login = NOW() WHERE id = ?', [$me['id']]); redirect('/admin'); } $err = $r['error']; }
    } elseif ($sub !== 'verify') redirect('/admin/verify');
    $w = max(0, 60 - (time() - (int)($_SESSION['otp']['sent'] ?? 0)));
    $frame('Enter your code', '<p class="lead">We sent a six-digit code to <b>' . e(mask_email($me['email'])) . '</b>.</p><form method="post" class="form narrow0" action="/admin/verify">' . csrf_field() . '<label>Six-digit code<input class="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required autofocus></label><button class="btn">Confirm</button></form><form method="post" class="form" action="/admin/verify">' . csrf_field() . '<input type="hidden" name="do" value="resend"><button class="btn alt" data-wait="' . $w . '">Send a new code</button></form>', false);
}
$_SESSION['seen'] = time(); $do = post('do');
$go = function (string $to, string $m, string $t = 'good') { flash($m, $t); redirect($to); };

switch ($sub) {
case 'verify': redirect('/admin');
case 'home':
    $n = fn(string $s) => number_format((int)val($s)); $t = date('Y-m-d');
    $tiles = [[$n('SELECT COUNT(*) FROM users'), 'Players'], [$n("SELECT COUNT(*) FROM visits WHERE day = '$t'"), 'Visitors today'], [$n("SELECT COALESCE(SUM(views),0) FROM visits WHERE day = '$t'"), 'Page views today'], [$n("SELECT COALESCE(SUM(n),0) FROM plays WHERE day = '$t'"), 'Games started today'], [$n('SELECT COUNT(*) FROM users WHERE created_at >= CURDATE()'), 'New players today'], [$n("SELECT COUNT(*) FROM visits WHERE day > '$t' - INTERVAL 7 DAY"), 'Daily visits, last 7 days'], [$n('SELECT COUNT(*) FROM daily_done WHERE day = CURDATE()') + ((int)setting('schema') >= 3 ? $n("SELECT COUNT(*) FROM daily_results WHERE day = CURDATE() AND kind <> 'sudoku'") : 0), 'Daily solved today, with account'], [$n('SELECT COUNT(*) FROM games WHERE visible = 1'), 'Visible games']];
    $h = '<div class="stats big">' . implode('', array_map(fn($x) => "<div><b>$x[0]</b>$x[1]</div>", $tiles)) . '</div><section><h2>Most played games</h2><div class="scroll"><table><thead><tr><th>Game</th><th>Today</th><th>7 days</th><th>All time</th></tr></thead><tbody>';
    foreach (rows('SELECT g.name, g.plays, COALESCE(SUM(IF(p.day = CURDATE(), p.n, 0)),0) a, COALESCE(SUM(p.n),0) w FROM games g LEFT JOIN plays p ON p.game = g.slug AND p.day > CURDATE() - INTERVAL 7 DAY GROUP BY g.id ORDER BY g.plays DESC, g.sort LIMIT 20') as $r) $h .= '<tr><th>' . e($r['name']) . '</th><td>' . number_format((int)$r['a']) . '</td><td>' . number_format((int)$r['w']) . '</td><td>' . number_format((int)$r['plays']) . '</td></tr>';
    $h .= '</tbody></table></div></section><section><h2>Last 7 days</h2><div class="scroll"><table><thead><tr><th>Date</th><th>Visitors</th><th>Page views</th><th>Games started</th></tr></thead><tbody>';
    $v = array_column(rows('SELECT day, COUNT(*) c, SUM(views) s FROM visits WHERE day > CURDATE() - INTERVAL 7 DAY GROUP BY day'), null, 'day'); $g = db()->query('SELECT day, SUM(n) FROM plays WHERE day > CURDATE() - INTERVAL 7 DAY GROUP BY day')->fetchAll(PDO::FETCH_KEY_PAIR);
    for ($i = 0; $i < 7; $i++) { $d = date('Y-m-d', strtotime("-$i day")); $h .= '<tr><th>' . date('j M', strtotime($d)) . '</th><td>' . (int)($v[$d]['c'] ?? 0) . '</td><td>' . (int)($v[$d]['s'] ?? 0) . '</td><td>' . (int)($g[$d] ?? 0) . '</td></tr>'; }
    $on = setting('maintenance') === '1'; $h .= '</tbody></table></div></section><section class="panel"><h2>Site status</h2><p>' . ($on ? 'Maintenance mode is <b>on</b>. Only you can see the site.' : 'The site is open to everyone.') . '</p><div class="row"><form method="post" action="/admin/settings">' . csrf_field() . '<input type="hidden" name="on" value="' . ($on ? 0 : 1) . '"><button class="btn alt" name="do" value="maint">' . ($on ? 'Open the site' : 'Turn on maintenance mode') . '</button></form><form method="post" action="/admin/backup">' . csrf_field() . '<button class="btn alt">Download database backup</button></form></div></section>';
    $frame('Dashboard', $h);

case 'games':
    if (is_post()) {
        $g = row('SELECT * FROM games WHERE id = ?', [(int)post('id')]) ?? $go('/admin/games', 'That game was not found.', 'bad');
        if ($do === 'show') { q('UPDATE games SET visible = 1 - visible WHERE id = ?', [$g['id']]); $go('/admin/games', $g['name'] . ($g['visible'] ? ' is now hidden.' : ' is now visible.')); }
        if ($do === 'up' || $do === 'down') {
            $ids = array_column(rows('SELECT id FROM games ORDER BY sort, id'), 'id'); $i = array_search($g['id'], $ids); $j = $do === 'up' ? $i - 1 : $i + 1;
            if (isset($ids[$j])) { [$ids[$i], $ids[$j]] = [$ids[$j], $ids[$i]]; foreach ($ids as $k => $x) q('UPDATE games SET sort = ? WHERE id = ?', [($k + 1) * 10, $x]); } redirect('/admin/games');
        }
        if ($do === 'delete' && $g['type'] === 'upload') {
            require APP . '/admin/zip.php'; if (post('sure') !== '1') $go('/admin/game?id=' . $g['id'], 'Tick the box to confirm.', 'bad');
            q('DELETE FROM games WHERE id = ?', [$g['id']]); foreach (['stats', 'saves', 'plays'] as $t) q("DELETE FROM $t WHERE game = ?", [$g['slug']]); drop_thumb($g['thumb']); if (preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/', $g['slug'])) { wipe_dir(ROOT . '/gamefiles/' . $g['slug']); wipe_dir(DATA . '/games/' . $g['slug']); } $go('/admin/games', $g['name'] . ' has been deleted.');
        }
        redirect('/admin/games');
    }
    $h = '<div class="row"><a class="btn" href="/admin/game">Add a game</a></div><div class="alist">'; $all = games(true);
    foreach ($all as $i => $g) { $b = fn($v, $l, $dis = false) => '<button class="btn alt small" name="do" value="' . $v . '"' . ($dis ? ' disabled' : '') . ">$l</button>"; $h .= '<form method="post" class="aitem' . ($g['visible'] ? '' : ' off') . '">' . csrf_field() . '<input type="hidden" name="id" value="' . $g['id'] . '"><img src="' . e(thumb($g)) . '" alt="" width="64" height="64"><div><h3>' . e($g['name']) . '</h3><p>' . e(implode(', ', array_map(fn($c) => CATS[$c]['name'], explode(',', $g['cats'])))) . ' · ' . ($g['visible'] ? 'Visible' : 'Hidden') . '</p></div><div class="row"><a class="btn small" href="/admin/game?id=' . $g['id'] . '">Edit</a>' . $b('show', $g['visible'] ? 'Hide' : 'Show') . $b('up', 'Up', $i === 0) . $b('down', 'Down', $i === count($all) - 1) . '</div></form>'; }
    $frame('Games', $h . '</div>');

case 'game':
    $id = (int)($_POST['id'] ?? $_GET['id'] ?? 0); $g = $id ? (row('SELECT * FROM games WHERE id = ?', [$id]) ?? $go('/admin/games', 'That game was not found.', 'bad')) : null;
    if (!is_post() && !$g && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) $err = 'The upload was too large for this server.';
    $f = $g ?? ['name' => '', 'slug' => '', 'cats' => 'puzzle', 'tagline' => '', 'meta' => '', 'intro' => '', 'howto' => '', 'tips' => '', 'faq' => '', 'color' => '#2473f5', 'dark' => '#0f42ab', 'type' => 'upload', 'visible' => 1];
    if (is_post()) {
        require APP . '/admin/zip.php'; $cats = array_values(array_intersect(array_keys(CATS), is_array($_POST['cats'] ?? null) ? $_POST['cats'] : [])); $tmp = null; $thumb = null;
        $f = ['name' => post('name', 60), 'tagline' => post('tagline', 80), 'meta' => post('meta', 200), 'cats' => implode(',', $cats), 'intro' => $text('intro', 5000), 'howto' => $text('howto', 8000), 'tips' => $text('tips', 8000), 'faq' => $text('faq', 12000), 'color' => post('color'), 'dark' => post('dark')] + $f;
        try {
            if ($f['name'] === '' || $f['tagline'] === '' || $f['meta'] === '' || trim($f['intro']) === '' || trim($f['howto']) === '') throw new RuntimeException('Please fill in the name, short line, search description, introduction and how to play.');
            if (!$cats) throw new RuntimeException('Choose at least one category.'); if (!preg_match('/^#[0-9a-f]{6}$/i', $f['color']) || !preg_match('/^#[0-9a-f]{6}$/i', $f['dark'])) throw new RuntimeException('Please choose both colours.');
            $slug = $g['slug'] ?? strtolower(post('slug', 40)); if (!$g) { if (!preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/', $slug)) throw new RuntimeException('The web address may only have small letters, numbers and single hyphens.'); if ($slug === 'daily' || val('SELECT 1 FROM games WHERE slug = ?', [$slug]) || is_dir(ROOT . "/gamefiles/$slug")) throw new RuntimeException('That web address is already used.'); }
            $f['slug'] = $slug; $has = fn($k) => ($_FILES[$k]['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE;
            if ($f['type'] === 'upload' && (!$g || $has('zip'))) $tmp = unpack_game($_FILES['zip'] ?? []); if (!$g || $has('thumb')) $thumb = save_thumb($_FILES['thumb'] ?? [], $slug);
            if ($tmp) { place_game($tmp, $slug); $tmp = null; }
            $v = [$f['name'], $f['cats'], $f['tagline'], $f['meta'], $f['intro'], $f['howto'], $f['tips'], $f['faq'], $f['color'], $f['dark']];
            if ($g) { q('UPDATE games SET name=?, cats=?, tagline=?, meta=?, intro=?, howto=?, tips=?, faq=?, color=?, dark=?, thumb=?, updated_at=NOW() WHERE id=?', [...$v, $thumb ?? $g['thumb'], $g['id']]); if ($thumb) drop_thumb($g['thumb']); $go('/admin/games', $f['name'] . ' has been saved.'); }
            q("INSERT INTO games (name, cats, tagline, meta, intro, howto, tips, faq, color, dark, thumb, slug, type, sort) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'upload',?)", [...$v, $thumb, $slug, 10 + (int)val('SELECT COALESCE(MAX(sort),0) FROM games')]); $go('/admin/games', $f['name'] . ' has been added.');
        } catch (RuntimeException $e) { if ($e instanceof PDOException) throw $e; if ($tmp) wipe_dir($tmp); if ($thumb) drop_thumb($thumb); $err = $e->getMessage(); }
    }
    $lim = ini_get('upload_max_filesize'); $h = '<form method="post" enctype="multipart/form-data" class="form panel">' . csrf_field() . '<input type="hidden" name="id" value="' . $id . '">' . $inp('Name', 'name', $f['name'], 'required maxlength="60"') . ($g ? '' : $inp('Web address, for example snake-run', 'slug', $f['slug'], 'required maxlength="40" pattern="[a-z0-9]+(-[a-z0-9]+)*" autocapitalize="none"'));
    if ($f['type'] === 'upload') $h .= '<label>Game ZIP' . ($g ? ' (leave empty to keep the current files)' : '') . '<input type="file" name="zip" accept=".zip,application/zip"' . ($g ? '' : ' required') . '></label><small>HTML5 games only, with index.html inside. PHP files are refused. This server accepts uploads up to ' . e($lim) . '.</small>';
    $h .= '<label>Thumbnail' . ($g ? ' (leave empty to keep the current one)' : '') . '<input type="file" name="thumb" accept="image/png,image/jpeg,image/webp"' . ($g ? '' : ' required') . '></label><small>A square PNG, JPG or WebP, at least 200 pixels wide.</small><fieldset><legend>Categories</legend>'; foreach (CATS as $k => $c) $h .= '<label class="tick"><input type="checkbox" name="cats[]" value="' . $k . '"' . (in_array($k, explode(',', $f['cats']), true) ? ' checked' : '') . '>' . $c['name'] . '</label>';
    $h .= '</fieldset><div class="row">' . $inp('Card colour', 'color', $f['color'], '', 'color') . $inp('Dark colour', 'dark', $f['dark'], '', 'color') . '</div>' . $inp('Short line on the card', 'tagline', $f['tagline'], 'required maxlength="80"') . $inp('Search description (up to 160 letters works best)', 'meta', $f['meta'], 'required maxlength="200"') . $area('Introduction', 'intro', $f['intro'], 5) . $area('How to play', 'howto', $f['howto'], 8, 'Start lines with 1. 2. 3. for steps, or - for points.') . $area('Tips', 'tips', $f['tips'], 6) . $area('Questions', 'faq', $f['faq'], 8, 'Write Q: before a question and A: before its answer. Leave an empty line between pairs.') . '<button class="btn">' . ($g ? 'Save changes' : 'Add game') . '</button></form>';
    if ($g && $g['type'] === 'upload') $h .= '<form method="post" action="/admin/games" class="form panel danger">' . csrf_field() . '<input type="hidden" name="id" value="' . $id . '"><h2>Delete this game</h2><p>The files, scores and saved games of this game are removed.</p>' . $tick('Yes, delete it', 'sure', false) . '<button class="btn red" name="do" value="delete">Delete game</button></form>';
    $frame($g ? 'Edit ' . e($g['name']) : 'Add a game', $h);

case 'players':
    $s = is_string($_GET['q'] ?? null) ? mb_substr(trim($_GET['q']), 0, 80) : ''; $pg = max(1, (int)($_GET['page'] ?? 1)); $like = '%' . addcslashes($s, '%_\\') . '%'; $w = 'WHERE name LIKE ? OR email LIKE ?'; $total = (int)val("SELECT COUNT(*) FROM users $w", [$like, $like]);
    $h = '<form class="search" role="search">' . icon('search') . '<input name="q" type="search" value="' . e($s) . '" placeholder="Search by name or email" aria-label="Search players"></form><p class="soft" style="margin-top:12px">' . number_format($total) . ($total === 1 ? ' player' : ' players') . '</p><div class="alist">';
    foreach (rows("SELECT u.*, (SELECT COALESCE(SUM(played),0) FROM stats WHERE user_id = u.id) pl FROM users u $w ORDER BY id DESC LIMIT 25 OFFSET " . ($pg - 1) * 25, [$like, $like]) as $r) $h .= '<a class="aitem' . ($r['status'] === 'blocked' ? ' off' : '') . '" href="/admin/player?id=' . $r['id'] . '"><img src="' . asset("assets/avatars/{$r['avatar']}.svg") . '" alt="" width="52" height="52"><div><h3>' . e($r['name']) . '</h3><p>' . e($r['email']) . '</p><p>' . (int)$r['pl'] . ' games · joined ' . date('j M Y', strtotime($r['created_at'])) . ($r['status'] === 'blocked' ? ' · <b>Blocked</b>' : '') . '</p></div></a>';
    $h .= '</div><div class="row">' . ($pg > 1 ? '<a class="btn alt small" href="?q=' . urlencode($s) . '&amp;page=' . ($pg - 1) . '">Newer</a>' : '') . ($total > $pg * 25 ? '<a class="btn alt small" href="?q=' . urlencode($s) . '&amp;page=' . ($pg + 1) . '">Older</a>' : '') . '</div>'; $frame('Players', $h);

case 'player':
    require APP . '/lib/play.php'; $r = row('SELECT * FROM users WHERE id = ?', [(int)($_POST['id'] ?? $_GET['id'] ?? 0)]) ?? $go('/admin/players', 'That player was not found.', 'bad'); $self = '/admin/player?id=' . $r['id'];
    if (is_post()) {
        if ($do === 'block') { $b = $r['status'] === 'active'; q('UPDATE users SET status = ?, sess_ver = sess_ver + 1 WHERE id = ?', [$b ? 'blocked' : 'active', $r['id']]); $go($self, $b ? 'The player is blocked and logged out.' : 'The player can log in again.'); }
        if ($do === 'unlist' && board_ready()) { q('UPDATE board_players SET hidden = 1 - hidden WHERE user_id = ?', [$r['id']]); $go($self, 'The leaderboard has been updated.'); }
        if ($do === 'delete') { if (post('sure') !== '1') $go($self, 'Tick the box to confirm.', 'bad'); q('DELETE FROM users WHERE id = ?', [$r['id']]); q('DELETE FROM otps WHERE email = ?', [$r['email']]); $go('/admin/players', 'The account and its data have been deleted.'); } redirect($self);
    }
    $names = array_column(games(true), 'name', 'slug'); $h = '<div class="phead"><img src="' . asset("assets/avatars/{$r['avatar']}.svg") . '" alt="" width="72" height="72"><div><p><b>' . e($r['email']) . '</b></p><p class="soft">Joined ' . date('j M Y', strtotime($r['created_at'])) . '. Last login ' . ($r['last_login'] ? date('j M Y, g:i a', strtotime($r['last_login'])) : 'never') . '. ' . ($r['status'] === 'blocked' ? 'Blocked.' : 'Active.') . '</p></div></div><section><h2>Statistics</h2><div class="scroll"><table><thead><tr><th>Game</th><th>Played</th><th>Won</th><th>Best score</th><th>Best time</th><th>Total time</th></tr></thead><tbody>'; $st = rows('SELECT * FROM stats WHERE user_id = ? ORDER BY game, variant', [$r['id']]);
    foreach ($st as $x) $h .= '<tr><th>' . e(($names[$x['game']] ?? $x['game']) . ($x['variant'] !== '' ? ', ' . $x['variant'] : '')) . "</th><td>{$x['played']}</td><td>{$x['won']}</td><td>" . number_format((int)$x['best_score']) . '</td><td>' . ($x['best_time'] ? clock((int)$x['best_time']) : 'None yet') . '</td><td>' . span((int)$x['total_time']) . '</td></tr>'; if (!$st) $h .= '<tr><td colspan="6">No games played yet.</td></tr>';
    $h .= '</tbody></table></div><p class="soft">Daily puzzles solved: ' . ((int)val('SELECT COUNT(*) FROM daily_done WHERE user_id = ?', [$r['id']]) + (board_ready() ? (int)val("SELECT COUNT(*) FROM daily_results WHERE user_id = ? AND kind <> 'sudoku'", [$r['id']]) : 0)) . '</p></section><section class="panel"><form method="post">' . csrf_field() . '<input type="hidden" name="id" value="' . $r['id'] . '"><button class="btn alt" name="do" value="block">' . ($r['status'] === 'active' ? 'Block player' : 'Unblock player') . '</button>' . (($bp = board_player((int)$r['id'])) ? '<p>Name on the leaderboard: <b>' . e($bp['name']) . '</b>' . ($bp['hidden'] ? ' (removed)' : '') . '</p><button class="btn alt" name="do" value="unlist">' . ($bp['hidden'] ? 'Show on leaderboard again' : 'Remove from leaderboard') . '</button>' : '') . '</form></section><form method="post" class="form panel danger">' . csrf_field() . '<input type="hidden" name="id" value="' . $r['id'] . '"><h2>Delete player</h2>' . $tick('Yes, delete this account and all its data', 'sure', false) . '<button class="btn red" name="do" value="delete">Delete player</button></form>'; $frame(e($r['name']), $h);

case 'messages':
    if (is_post()) { if ($do === 'delete') q('DELETE FROM messages WHERE id = ?', [(int)post('id')]); elseif ($do === 'read') q('UPDATE messages SET is_read = 1 WHERE id = ?', [(int)post('id')]); redirect('/admin/messages'); }
    $h = ''; foreach (rows('SELECT * FROM messages ORDER BY id DESC LIMIT 100') as $m) $h .= '<form method="post" class="panel mail">' . csrf_field() . '<input type="hidden" name="id" value="' . $m['id'] . '"><h3>' . e($m['name']) . ($m['is_read'] ? '' : ' <mark>New</mark>') . '</h3><p class="soft">' . e($m['email']) . ' · ' . date('j M Y, g:i a', strtotime($m['created_at'])) . '</p><p>' . nl2br(e($m['body'])) . '</p><div class="row"><a class="btn small" href="mailto:' . e(rawurlencode($m['email'])) . '?subject=Re%3A%20Apne%20Games">Reply</a>' . ($m['is_read'] ? '' : '<button class="btn alt small" name="do" value="read">Mark as read</button>') . '<button class="btn alt small" name="do" value="delete">Delete</button></div></form>'; $frame('Messages', $h ?: '<p class="empty">No messages yet.</p>');

case 'pages':
    if (is_post()) { $s = post('slug'); if (!val('SELECT 1 FROM pages WHERE slug = ?', [$s])) redirect('/admin/pages'); $t = post('title', 80); $b = $text('body', 60000); if ($t === '' || trim($b) === '') $go("/admin/pages?slug=$s", 'The title and text cannot be empty.', 'bad'); q('UPDATE pages SET title = ?, meta = ?, body = ? WHERE slug = ?', [$t, post('meta', 200), $b, $s]); $go("/admin/pages?slug=$s", 'The page has been saved.'); }
    $r = row('SELECT * FROM pages WHERE slug = ?', [(string)($_GET['slug'] ?? 'about')]) ?? row("SELECT * FROM pages WHERE slug = 'about'"); $h = '<nav class="chips">'; foreach (rows("SELECT slug, title FROM pages ORDER BY FIELD(slug,'about','privacy','terms','disclaimer')") as $x) $h .= '<a href="?slug=' . $x['slug'] . '"' . ($x['slug'] === $r['slug'] ? ' aria-current="page"' : '') . '>' . e($x['title']) . '</a>';
    $frame('Pages', $h . '</nav><form method="post" class="form panel">' . csrf_field() . '<input type="hidden" name="slug" value="' . $r['slug'] . '">' . $inp('Title', 'title', $r['title'], 'required maxlength="80"') . $inp('Search description', 'meta', $r['meta'], 'maxlength="200"') . $area('Text', 'body', $r['body'], 22, 'Use ## for a heading, - for a point, **bold**, and [words](https://link). Leave an empty line between paragraphs.') . '<div class="row"><button class="btn">Save page</button><a class="btn alt" href="/' . $r['slug'] . '" target="_blank" rel="noopener">View page</a></div></form>');

case 'settings':
    if (is_post()) {
        if ($do === 'maint') { setting('maintenance', post('on') === '1' ? '1' : '0'); if (isset($_POST['maintenance_text'])) setting('maintenance_text', post('maintenance_text', 300)); $go('/admin/settings', post('on') === '1' ? 'Maintenance mode is on. Only you can see the site.' : 'The site is open to everyone.'); }
        if ($do === 'seo') { if (post('home_title', 120) === '') $go('/admin/settings', 'The home page title cannot be empty.', 'bad'); setting('home_title', post('home_title', 120)); setting('home_desc', post('home_desc', 300)); $gv = post('google_verify', 300); if (preg_match('/content=["\']([^"\']+)/', $gv, $m)) $gv = $m[1]; setting('google_verify', $gv); $go('/admin/settings', 'The search settings have been saved.'); }
        if ($do === 'owner') { setting('owner_name', post('owner_name', 80)); setting('owner_city', post('owner_city', 80)); $go('/admin/settings', 'The About page has been updated.'); }
        if ($do === 'gone') { $l = []; foreach (preg_split('/\R/', $text('gone', 20000)) as $x) { $x = trim(preg_replace('#^https?://[^/]+#i', '', trim($x))); if ($x !== '' && $x !== '/' && $x[0] === '/') $l[] = rtrim($x, '/'); } setting('gone', implode("\n", array_slice(array_unique($l), 0, 300))); $go('/admin/settings', 'The list of old addresses has been saved.'); }
        if ($do === 'notice') { $l = post('notice_link', 300); if ($l !== '' && !preg_match('#^(https?://|/)#', $l)) $go('/admin/settings', 'The link must start with https:// or /.', 'bad'); setting('notice_text', post('notice_text', 200)); setting('notice_link', $l); setting('notice_on', post('notice_on') === '1' ? '1' : '0'); $go('/admin/settings', 'The notice bar has been saved.'); }
        if ($do === 'ads') { foreach (['ad_head', 'ad_home', 'ad_list', 'ad_game', 'ads_txt'] as $k) setting($k, $text($k, 20000)); setting('ads_on', post('ads_on') === '1' ? '1' : '0'); $go('/admin/settings', post('ads_on') === '1' ? 'Saved. Ads are on.' : 'Saved. Ads are off.'); }
        if ($do === 'smtp' || $do === 'testmail') {
            $pwd = secret_post('smtp_pass'); $s = ['host' => post('smtp_host', 190), 'port' => (int)post('smtp_port'), 'secure' => post('smtp_secure') === 'tls' ? 'tls' : 'ssl', 'user' => post('smtp_user', 190), 'pass' => $pwd !== '' ? $pwd : unseal(setting('smtp_pass')), 'from' => post('smtp_from', 190)];
            if ($s['host'] === '' || $s['port'] < 1 || $s['user'] === '' || !valid_email($s['from'])) $go('/admin/settings', 'Please fill in all the email settings.', 'bad');
            /* admin login depends on email, so settings are saved only when they really work */
            if ($x = send_mail($me['email'], 'Test email from Apne Games', 'This is a test. If you can read it, your email settings work.', null, $s)) $go('/admin/settings', 'Not saved, because the test email failed: ' . $x, 'bad'); if ($do === 'testmail') $go('/admin/settings', 'The test email was sent to ' . $me['email'] . '.');
            foreach (['host', 'secure', 'user', 'from'] as $k) setting("smtp_$k", $s[$k]); setting('smtp_port', (string)$s['port']); setting('smtp_pass', seal($s['pass'])); $go('/admin/settings', 'The email settings work and have been saved. A test email was sent to you.');
        } redirect('/admin/settings');
    }
    $o = fn(string $t, string $b, string $btn, string $do) => '<form method="post" class="form panel">' . csrf_field() . "<h2>$t</h2>$b<button class=\"btn\" name=\"do\" value=\"$do\">$btn</button></form>"; $on = setting('maintenance') === '1';
    $h = $o('Notice bar', $inp('Text', 'notice_text', setting('notice_text'), 'maxlength="200"') . $inp('Link (optional)', 'notice_link', setting('notice_link'), 'maxlength="300"') . $tick('Show the notice bar', 'notice_on', setting('notice_on') === '1'), 'Save notice', 'notice')
     . $o('Search and sharing', $inp('Home page title', 'home_title', setting('home_title'), 'required maxlength="120"') . $area('Home page description', 'home_desc', setting('home_desc'), 3, 'Each game has its own description under Games.') . $inp('Google Search Console code', 'google_verify', setting('google_verify'), 'maxlength="300"'), 'Save search settings', 'seo')
     . $o('Who runs the site', '<p>Shown on the About page. Leave the name empty to show nothing.</p>' . $inp('Name', 'owner_name', setting('owner_name'), 'maxlength="80"') . $inp('City', 'owner_city', setting('owner_city'), 'maxlength="80"'), 'Save', 'owner')
     . $o('Old addresses', $area('Removed pages', 'gone', setting('gone'), 4, 'One address per line, for example /old-page. Search engines are then told that the page is gone for good (410). Never list a page that still works.'), 'Save addresses', 'gone')
     . $o('Advertising', '<p>Paste the code from your ad company. Nothing is shown until you turn ads on. Ads never appear during a game or beside its buttons.</p>' . $tick('Show ads on the site', 'ads_on', setting('ads_on') === '1') . $area('Code for the page head', 'ad_head', setting('ad_head'), 4) . $area('Ad on the home page', 'ad_home', setting('ad_home'), 4) . $area('Ad below the game lists', 'ad_list', setting('ad_list'), 4) . $area('Ad below How to play', 'ad_game', setting('ad_game'), 4) . $area('ads.txt', 'ads_txt', setting('ads_txt'), 3), 'Save advertising', 'ads')
     . $o('Email sending (SMTP)', $inp('Host', 'smtp_host', setting('smtp_host'), 'required') . $inp('Port', 'smtp_port', setting('smtp_port'), 'required', 'number') . '<label>Security<select name="smtp_secure"><option value="ssl">SSL (port 465)</option><option value="tls"' . (setting('smtp_secure') === 'tls' ? ' selected' : '') . '>TLS (port 587)</option></select></label>' . $inp('Mailbox user', 'smtp_user', setting('smtp_user'), 'required autocomplete="off"') . $inp('Sender email', 'smtp_from', setting('smtp_from'), 'required', 'email') . $inp('Mailbox password (leave empty to keep it)', 'smtp_pass', '', 'autocomplete="new-password"', 'password') . '<button class="btn alt" name="do" value="testmail">Send test email</button>', 'Save email settings', 'smtp')
     . '<form method="post" class="form panel">' . csrf_field() . '<h2>Maintenance mode</h2><p>' . ($on ? 'It is on. Visitors see the text below.' : 'Visitors see a short text while you work. You can still open the site.') . '</p>' . $inp('Text for visitors', 'maintenance_text', setting('maintenance_text'), 'maxlength="300"') . '<input type="hidden" name="on" value="' . ($on ? 0 : 1) . '"><button class="btn" name="do" value="maint">' . ($on ? 'Open the site' : 'Turn on') . '</button></form><form method="post" action="/admin/backup" class="form panel">' . csrf_field() . '<h2>Database backup</h2><p>A file with all players, scores and settings. Keep it private.</p><button class="btn alt">Download backup</button></form>';
    $frame('Settings', $h);

case 'account':
    if (is_post()) {
        if (!allow('admin-pw:' . $me['id'], 8, 900)) $go('/admin/account', 'Too many tries. Please wait 15 minutes.', 'bad'); if (!password_verify(secret_post('current'), $me['pass_hash'])) $go('/admin/account', 'Your current password is not right.', 'bad');
        $n = post('name', 40); $new = secret_post('password'); if (mb_strlen($n) < 2) $go('/admin/account', 'Please enter your name.', 'bad');
        if ($new !== '') { if (strlen($new) < 10) $go('/admin/account', 'Use at least 10 characters for the new password.', 'bad'); if ($x = password_problem($new, secret_post('password2'))) $go('/admin/account', $x, 'bad'); q('UPDATE admins SET pass_hash = ?, sess_ver = sess_ver + 1 WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $me['id']]); $_SESSION['ver']++; session_regenerate_id(true); }
        q('UPDATE admins SET name = ? WHERE id = ?', [$n, $me['id']]); $go('/admin/account', 'Your account has been saved.');
    }
    $frame('My account', '<form method="post" class="form panel">' . csrf_field() . '<p>Email: <b>' . e($me['email']) . '</b></p>' . $inp('Name', 'name', $me['name'], 'required maxlength="40"') . $pw('Current password', 'current', 'current-password') . '<label>New password (leave empty to keep it)<input type="password" name="password" autocomplete="new-password" maxlength="72"></label><label>New password again<input type="password" name="password2" autocomplete="new-password" maxlength="72"></label><button class="btn">Save</button></form>');

case 'backup':
    if (!is_post()) redirect('/admin/settings'); session_write_close(); @set_time_limit(300); while (ob_get_level()) ob_end_clean();
    header('Content-Type: application/sql'); header('Cache-Control: no-store'); header('Content-Disposition: attachment; filename="apnegames-' . date('Y-m-d-Hi') . '.sql"');
    echo '-- Apne Games backup, ' . date('c') . "\nSET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\n"; $d = db();
    foreach ([...['users', 'admins', 'games', 'stats', 'saves', 'events', 'daily', 'daily_done'], ...((int)setting('schema') >= 3 ? ['daily_results', 'week_results', 'board_players'] : []), ...(setting('ludo_online') === '1' ? ['ludo_rooms'] : []), ...(setting('sudoku_online') === '1' ? ['sudoku_rooms'] : []), ...(setting('chess_online') === '1' ? ['chess_rooms'] : []), ...(setting('minesweeper_online') === '1' ? ['mines_rooms'] : []), ...(setting('carrom_online') === '1' ? ['carrom_rooms'] : []), ...(setting('nonogram_solves') === '1' ? ['nonogram_solves'] : []), ...['plays', 'visits', 'settings', 'pages', 'messages', 'otps', 'rate_limits']] as $t) {
        echo "\nDROP TABLE IF EXISTS `$t`;\n", $d->query("SHOW CREATE TABLE `$t`")->fetch(PDO::FETCH_NUM)[1], ";\n"; if (in_array($t, ['otps', 'rate_limits', 'ludo_rooms', 'sudoku_rooms', 'chess_rooms', 'mines_rooms', 'carrom_rooms'], true)) continue;
        $d->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY, false); $s = $d->query("SELECT * FROM `$t`"); $n = 0;
        while ($r = $s->fetch()) { $v = []; foreach ($r as $k => $x) $v[] = $x === null ? 'NULL' : ($t === 'visits' && $k === 'visitor' ? "X'" . bin2hex($x) . "'" : $d->quote((string)$x)); echo $n % 100 === 0 ? ($n ? ";\n" : '') . "INSERT INTO `$t` VALUES\n" : ",\n", '(', implode(',', $v), ')'; if (++$n % 500 === 0) flush(); }
        if ($n) echo ";\n"; $s->closeCursor(); $d->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY, true);
    }
    echo "\nSET FOREIGN_KEY_CHECKS=1;\n"; exit;
default: http_response_code(404); $frame('Not found', '<p>This admin page does not exist.</p>');
}
