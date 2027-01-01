<?php
declare(strict_types=1);
defined('APNE') || exit;
require APP . '/lib/play.php';

$what = substr(path(), 5);
if ($what === 'me') {
    $u = user();
    if ($u) json_out(['ok' => true, 'uid' => 'u' . $u['id'], 'csrf' => csrf(), 'today' => today()]);
    json_out(['ok' => true, 'uid' => null, 'today' => today()]);
}
if (!is_post()) json_out(['ok' => false, 'error' => 'Not found'], 404);
if (($_SERVER['HTTP_X_APNE'] ?? '') !== '1') json_out(['ok' => false, 'error' => 'Bad request'], 400);
$raw = file_get_contents('php://input', false, null, 0, 1500001);
if (strlen($raw) > 1500000) json_out(['ok' => false, 'error' => 'Too large'], 413);
$in = json_decode($raw, true, 24); if (!is_array($in)) json_out(['ok' => false, 'error' => 'Bad request'], 400);

if ($what === 'play') { /* anonymous counter behind "Popular" and the admin dashboard */
    $g = $in['game'] ?? '';
    if (is_string($g) && allow('play:' . ip(), 200, 3600) && val('SELECT 1 FROM games WHERE slug = ?', [$g])) {
        q('INSERT INTO plays (day, game, n) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE n = n + 1', [today(), $g]); q('UPDATE games SET plays = plays + 1, updated_at = updated_at WHERE slug = ?', [$g]);
    }
    json_out(['ok' => true]);
}
if ($what === 'chess') { require APP . '/lib/chess.php'; chess_api($in); }
if ($what === 'minesweeper') { require APP . '/lib/mines.php'; mines_api($in); }
if ($what === 'carrom') { require APP . '/lib/carrom.php'; carrom_api($in); }
if ($what === 'nonogram') { require_once APP . '/lib/nonogram.php'; nono_api($in); }
if ($what === 'sudoku') { require APP . '/lib/sudoku.php'; sudoku_api($in); }
if ($what === 'ludo') { require APP . '/lib/ludo.php'; ludo_api($in); } /* rooms work without an account: the key given to each seat is the proof */
$u = user(); if (!$u) json_out(['ok' => false, 'error' => 'Please log in', 'code' => 'login'], 401);
csrf_check(); $uid = (int)$u['id']; session_write_close();
if (!allow("api:$uid", 1200, 3600)) json_out(['ok' => false, 'error' => 'Too many requests'], 429);

if ($what === 'sand') { require APP . '/lib/sand.php'; sand_api($uid, $in); }

$more = function (array $in, int $max = 40) use ($uid) { /* Daily Nonogram and Daily Solitaire */
    foreach (['nonogram', 'solitaire'] as $k) foreach (array_slice(is_array($in['dailies'][$k] ?? null) ? $in['dailies'][$k] : [], 0, $max, true) as $d => $s) if (is_array($s)) put_result($uid, $k, (string)$d, $s['g'] ?? '', $s['s'] ?? 0, $s['h'] ?? 0);
};
if ($what === 'push') { /* events, saves and daily results from a signed-in browser */
    $bad = 0; db()->beginTransaction();
    foreach (array_slice(is_array($in['events'] ?? null) ? $in['events'] : [], 0, 100) as $ev) if (!is_array($ev) || !apply_event($uid, $ev)) $bad++;
    foreach (array_slice(is_array($in['saves'] ?? null) ? $in['saves'] : [], 0, 40, true) as $g => $s) if (is_array($s)) put_save($uid, (string)$g, $s['data'] ?? null, $s['at'] ?? 0);
    foreach (array_slice(is_array($in['daily'] ?? null) ? $in['daily'] : [], 0, 40, true) as $d => $s) if (is_array($s)) put_daily($uid, (string)$d, $s['g'] ?? '', $s['s'] ?? 0, $s['h'] ?? 0);
    $more($in); db()->commit(); json_out(['ok' => true, 'rejected' => $bad, 'more' => board_ready()]);
}
if ($what === 'pull') json_out(['ok' => true] + account_data($uid));
if ($what === 'merge') { /* guest progress joins the account; the batch id makes a repeat harmless */
    $id = $in['id'] ?? ''; if (!is_string($id) || !preg_match('/^[a-z0-9]{16}$/', $id)) json_out(['ok' => false, 'error' => 'Bad request'], 400);
    if (!allow("merge:$uid", 10, 86400)) json_out(['ok' => true, 'skipped' => true] + account_data($uid));
    db()->beginTransaction();
    if (q('INSERT IGNORE INTO events (user_id, uid) VALUES (?, ?)', [$uid, $id])->rowCount()) {
        merge_stats($uid, is_array($in['stats'] ?? null) ? $in['stats'] : []);
        foreach (array_slice(is_array($in['saves'] ?? null) ? $in['saves'] : [], 0, 40, true) as $g => $s) if (is_array($s)) put_save($uid, (string)$g, $s['data'] ?? null, $s['at'] ?? 0);
        foreach (array_slice(is_array($in['daily'] ?? null) ? $in['daily'] : [], 0, 400, true) as $d => $s) if (is_array($s)) put_daily($uid, (string)$d, $s['g'] ?? '', $s['s'] ?? 0, $s['h'] ?? 0);
        $more($in, 400);
    }
    db()->commit(); json_out(['ok' => true] + account_data($uid));
}
json_out(['ok' => false, 'error' => 'Not found'], 404);
