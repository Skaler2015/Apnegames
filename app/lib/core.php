<?php
declare(strict_types=1);
defined('APNE') || exit;

const APP = __DIR__ . '/..';
const ROOT = __DIR__ . '/../..';
const SITE = 'Apne Games';
const VERSION = '1.0.0';

/* Everything the live site creates (config, logins, uploaded games) is kept in a folder beside public_html,
   so a new deploy from GitHub cannot remove it. If the server does not allow that, app/ and storage/ are used. */
define('DATA', (function (): string {
    $in = realpath(ROOT); $out = dirname($in) . '/apnegames-data';
    if ((@is_dir($out) || @mkdir($out, 0700)) && @is_writable($out)) return $out;
    return $in . '/storage';
})());
define('OUTSIDE', !str_starts_with(DATA, realpath(ROOT) . '/'));
define('CONFIG', OUTSIDE ? DATA . '/config.php' : ROOT . '/app/config.php');
if (OUTSIDE && !is_file(CONFIG) && is_file(ROOT . '/app/config.php') && @copy(ROOT . '/app/config.php', CONFIG)) @chmod(CONFIG, 0600);

date_default_timezone_set('Asia/Kolkata');
mb_internal_encoding('UTF-8');
error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors', '1');
ini_set('error_log', DATA . '/error.log');
set_exception_handler(function (Throwable $e) {
    error_log((string)$e);
    if (!headers_sent()) http_response_code($e instanceof PDOException ? 503 : 500);
    if (str_starts_with(path(), '/api/')) { header('Content-Type: application/json'); exit('{"ok":false,"error":"Something went wrong. Please try again."}'); }
    exit('<!DOCTYPE html><meta name="viewport" content="width=device-width"><title>Apne Games</title><body style="margin:0;background:#14221f;color:#fff;font:18px/1.6 sans-serif;display:grid;place-content:center;min-height:100vh;text-align:center;padding:20px"><h1>We hit a problem</h1><p>Please try again in a few minutes.</p><p><a style="color:#ffc93c" href="/">Go to the home page</a></p>');
});
set_error_handler(function ($no, $msg, $file, $line) { if (error_reporting() & $no) throw new ErrorException($msg, 0, $no, $file, $line); return true; });

/* ---------- request ---------- */
function path(): string { $p = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/'; return $p === '/' ? '/' : rtrim(rawurldecode($p), '/'); }
function is_post(): bool { return ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST'; }
function is_https(): bool { return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https' || ($_SERVER['SERVER_PORT'] ?? '') === '443'; }
function ip(): string { return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'; }
function post(string $k, int $max = 500): string { $v = $_POST[$k] ?? ''; return is_string($v) ? mb_substr(trim(str_replace("\0", '', mb_scrub($v))), 0, $max) : ''; }
function secret_post(string $k): string { $v = $_POST[$k] ?? ''; return is_string($v) ? substr($v, 0, 200) : ''; }
function e(mixed $v): string { return htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function redirect(string $to, int $code = 303): never { header('Location: ' . $to, true, $code); exit; }
function json_out(array $d, int $code = 200): never {
    http_response_code($code); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store');
    exit(json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE));
}
/** JSON that is safe inside a <script> element. */
function js(mixed $v): string { return json_encode($v, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); }

/* ---------- config + database ---------- */
function config(?string $k = null): mixed {
    static $c = null;
    if ($c === null) $c = is_file(CONFIG) ? require CONFIG : [];
    return $k === null ? $c : ($c[$k] ?? null);
}
function installed(): bool { return is_file(CONFIG); }
function connect(array $c): PDO {
    $pdo = new PDO("mysql:host={$c['db_host']};dbname={$c['db_name']};charset=utf8mb4", $c['db_user'], $c['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_TIMEOUT => 8]);
    $pdo->exec("SET time_zone = '+05:30', sql_mode = 'STRICT_ALL_TABLES,NO_ENGINE_SUBSTITUTION'");
    return $pdo;
}
function db(): PDO {
    static $p = null; if ($p) return $p;
    /* shared hosting allows only so many connections at once; in a rush, wait for a free one instead of failing */
    for ($end = microtime(true) + 6; ; usleep(random_int(40000, 160000))) {
        try { return $p = connect(config()); }
        catch (PDOException $e) { if (!in_array((int)$e->getCode(), [1040, 1203, 1226, 2002], true) || microtime(true) > $end) throw $e; }
    }
}
function q(string $sql, array $args = []): PDOStatement { $s = db()->prepare($sql); $s->execute($args); return $s; }
function row(string $sql, array $args = []): ?array { return q($sql, $args)->fetch() ?: null; }
function rows(string $sql, array $args = []): array { return q($sql, $args)->fetchAll(); }
function val(string $sql, array $args = []): mixed { return q($sql, $args)->fetchColumn(); }

/* ---------- settings (secrets are encrypted with the key from config.php) ---------- */
function setting(string $k, ?string $set = null): string {
    static $all = null;
    if ($all === null) $all = db()->query('SELECT k, v FROM settings')->fetchAll(PDO::FETCH_KEY_PAIR);
    if ($set !== null) { q('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', [$k, $set]); $all[$k] = $set; }
    return (string)($all[$k] ?? '');
}
function seal(string $plain, ?string $key = null): string {
    $iv = random_bytes(12); $tag = '';
    $c = openssl_encrypt($plain, 'aes-256-gcm', hash('sha256', $key ?? config('app_key'), true), OPENSSL_RAW_DATA, $iv, $tag);
    return base64_encode($iv . $tag . $c);
}
function unseal(string $s): string {
    $b = base64_decode($s, true); if ($b === false || strlen($b) < 28) return '';
    $p = openssl_decrypt(substr($b, 28), 'aes-256-gcm', hash('sha256', config('app_key'), true), OPENSSL_RAW_DATA, substr($b, 0, 12), substr($b, 12, 16));
    return $p === false ? '' : $p;
}

/* ---------- sessions + CSRF ---------- */
function session_open(string $name = 'apne_sid'): void {
    if (session_status() === PHP_SESSION_ACTIVE) { if (session_name() === $name) return; session_write_close(); }
    ini_set('session.use_strict_mode', '1'); ini_set('session.use_only_cookies', '1'); ini_set('session.gc_maxlifetime', '2592000'); ini_set('session.gc_probability', '1'); ini_set('session.gc_divisor', '200');
    $dir = DATA . '/sessions'; if (!is_dir($dir)) @mkdir($dir, 0700, true); if (is_writable($dir)) session_save_path($dir);
    session_name($name);
    session_set_cookie_params(['lifetime' => $name === 'apne_sid' ? 2592000 : 0, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => $name === 'apne_sid' ? 'Lax' : 'Strict']);
    if (isset($_COOKIE[$name]) && preg_match('/^[a-zA-Z0-9,-]{20,}$/', (string)$_COOKIE[$name])) session_id($_COOKIE[$name]); else session_id(session_create_id());
    session_start();
}
function csrf(): string { return $_SESSION['csrf'] ??= bin2hex(random_bytes(24)); }
function csrf_field(): string { return '<input type="hidden" name="csrf" value="' . csrf() . '">'; }
function csrf_check(): void {
    $t = $_POST['csrf'] ?? $_SERVER['HTTP_X_CSRF'] ?? '';
    if (is_string($t) && !empty($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $t)) return;
    if (str_starts_with(path(), '/api/')) json_out(['ok' => false, 'error' => 'Session expired', 'code' => 'csrf'], 403);
    flash('Your session expired. Please try again.', 'bad'); redirect(path());
}
function flash(?string $msg = null, string $type = 'good'): ?array {
    if ($msg !== null) { $_SESSION['flash'] = [$msg, $type]; return null; }
    if (session_status() !== PHP_SESSION_ACTIVE) return null;
    $f = $_SESSION['flash'] ?? null; unset($_SESSION['flash']); return $f;
}

/* ---------- rate limit: true while under the limit ---------- */
function allow(string $what, int $max, int $seconds): bool {
    $k = hash('sha256', $what);
    q('INSERT INTO rate_limits (k, hits, reset_at) VALUES (?, 1, NOW() + INTERVAL ? SECOND)
       ON DUPLICATE KEY UPDATE hits = IF(reset_at < NOW(), 1, hits + 1), reset_at = IF(reset_at < NOW(), VALUES(reset_at), reset_at)', [$k, $seconds]);
    if (random_int(1, 200) === 1) { q('DELETE FROM rate_limits WHERE reset_at < NOW()'); q('DELETE FROM otps WHERE expires_at < NOW() - INTERVAL 1 DAY'); }
    return (int)val('SELECT hits FROM rate_limits WHERE k = ?', [$k]) <= $max;
}
function unlimit(string $what): void { q('DELETE FROM rate_limits WHERE k = ?', [hash('sha256', $what)]); }

/* ---------- player ---------- */
function user(): ?array {
    static $u = false;
    if ($u !== false) return $u;
    if (empty($_COOKIE['apne_sid'])) return $u = null;
    session_open();
    if (empty($_SESSION['uid'])) return $u = null;
    $r = row('SELECT * FROM users WHERE id = ?', [$_SESSION['uid']]);
    if (!$r || $r['status'] !== 'active' || (int)$r['sess_ver'] !== (int)($_SESSION['ver'] ?? -1)) { unset($_SESSION['uid'], $_SESSION['ver']); return $u = null; }
    return $u = $r;
}
function login_user(array $r): void {
    session_regenerate_id(true);
    $_SESSION['uid'] = (int)$r['id']; $_SESSION['ver'] = (int)$r['sess_ver']; $_SESSION['csrf'] = bin2hex(random_bytes(24)); unset($_SESSION['otp']);
    q('UPDATE users SET last_login = NOW() WHERE id = ?', [$r['id']]);
}
function valid_email(string $m): bool { return strlen($m) <= 190 && (bool)filter_var($m, FILTER_VALIDATE_EMAIL); }
function password_problem(string $p, string $p2): ?string {
    if (strlen($p) < 8) return 'Use at least 8 characters for the password.';
    if (strlen($p) > 72) return 'Use at most 72 characters for the password.';
    if (preg_match('/^(.)\1*$/', $p) || in_array(strtolower($p), ['password', 'password1', '12345678', '123456789', '1234567890', 'qwertyui', 'qwerty123', 'iloveyou'], true)) return 'That password is too easy to guess.';
    return $p === $p2 ? null : 'The two passwords do not match.';
}

/* ---------- content helpers ---------- */
function asset(string $p): string { static $c = []; return $c[$p] ??= '/' . $p . '?v=' . base_convert((string)(@filemtime(ROOT . '/' . $p) ?: 0), 10, 36); }
/** The scripts of one game in loading order. A game only has some of them, so missing files are left out. */
function game_scripts(string $dir, array $more): array { return array_values(array_filter(array_map(fn($n) => "$dir/$n.js", ['engine', ...$more]), fn($f) => is_file(ROOT . '/' . $f))); }
function url(string $p = '/'): string { return rtrim((string)(config('site_url') ?: 'https://apnegames.com'), '/') . $p; }
/** Small safe formatter: "## heading", "- item", "1. item", **bold**, [text](link), blank line = paragraph. */
function md(string $t): string {
    $inline = function (string $s): string {
        $s = e($s);
        $s = preg_replace('/\*\*(.+?)\*\*/u', '<strong>$1</strong>', $s);
        return preg_replace_callback('/\[([^\]]+)\]\(([^)\s]+)\)/u', fn($m) => preg_match('#^(https?://|/|mailto:)#', $m[2]) ? "<a href=\"{$m[2]}\">{$m[1]}</a>" : $m[1], $s);
    };
    $out = ''; $list = ''; $para = [];
    $flush = function () use (&$out, &$para, &$list) { if ($para) { $out .= '<p>' . implode('<br>', $para) . '</p>'; $para = []; } if ($list) { $out .= "</$list>"; $list = ''; } };
    foreach (preg_split('/\R/u', $t) as $l) {
        $l = trim($l);
        if ($l === '') { $flush(); continue; }
        if (preg_match('/^##+\s+(.+)/u', $l, $m)) { $flush(); $out .= '<h2>' . $inline($m[1]) . '</h2>'; continue; }
        if (preg_match('/^(-|\d+\.)\s+(.+)/u', $l, $m)) {
            $tag = $m[1] === '-' ? 'ul' : 'ol';
            if ($para || ($list && $list !== $tag)) $flush();
            if (!$list) { $out .= "<$tag>"; $list = $tag; }
            $out .= '<li>' . $inline($m[2]) . '</li>'; continue;
        }
        if ($list) $flush();
        $para[] = $inline($l);
    }
    $flush(); return $out;
}
function faq_items(string $t): array { /* "Q: ..." then "A: ..." */
    preg_match_all('/^Q:\s*(.+?)\R+A:\s*(.+?)(?=\R+Q:|\s*\z)/msu', trim($t), $m, PREG_SET_ORDER);
    return array_map(fn($x) => [trim($x[1]), trim($x[2])], $m);
}
function clock(int $s): string { return $s >= 3600 ? sprintf('%d:%02d:%02d', $s / 3600, $s / 60 % 60, $s % 60) : sprintf('%d:%02d', $s / 60, $s % 60); }
function span(int $s): string { return $s >= 3600 ? floor($s / 3600) . 'h ' . floor($s / 60 % 60) . 'm' : floor($s / 60) . 'm'; }

/* ---------- uploaded games: a second copy is kept in DATA and put back if a deploy removed the first ---------- */
function copy_tree(string $from, string $to): void {
    if (is_file($from)) { if (!is_dir(dirname($to))) mkdir(dirname($to), 0755, true); copy($from, $to); return; }
    if (!is_dir($to)) mkdir($to, 0755, true);
    foreach (scandir($from) as $x) if ($x !== '.' && $x !== '..') copy_tree("$from/$x", "$to/$x");
}
function restore_games(): void {
    $mark = ROOT . '/gamefiles/.restored'; if (!OUTSIDE || is_file($mark) || !is_dir(DATA . '/games')) return;
    $lock = fopen(DATA . '/restore.lock', 'c'); flock($lock, LOCK_EX); clearstatcache();
    if (!is_file($mark)) {
        foreach (scandir(DATA . '/games') as $g) { if ($g[0] === '.') continue; if ($g === '_thumbs') { foreach (scandir(DATA . '/games/_thumbs') as $f) if ($f[0] !== '.' && !is_file(ROOT . "/gamefiles/_thumbs/$f")) copy_tree(DATA . "/games/_thumbs/$f", ROOT . "/gamefiles/_thumbs/$f"); } elseif (!is_dir(ROOT . "/gamefiles/$g")) copy_tree(DATA . "/games/$g", ROOT . "/gamefiles/$g"); }
        touch($mark);
    }
    fclose($lock);
}
