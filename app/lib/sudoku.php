<?php defined('APNE') || exit;
/* Sudoku race rooms: two to four people solve the same puzzle at the same time, each on their own device.
   The server keeps the puzzle and the time, and counts the right squares itself. Rooms need no account and there is no chat. */
const RACE_CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', RACE_MAX = 4, RACE_ROOMS = 150;
function sudoku_ready(): bool { return setting('sudoku_online') === '1'; }
function race_name(mixed $n, int $k): string { $n = is_string($n) ? trim(mb_substr((string)preg_replace(['/[^\p{L}\p{M}\p{N} .\'-]/u', '/\s+/u'], ['', ' '], mb_scrub($n)), 0, 12)) : ''; return $n !== '' ? $n : 'Player ' . ($k + 1); }
/** [level, puzzle, solution] when the puzzle is a real one with a single solution */
function race_puzzle(array $in): ?array {
    $l = $in['level'] ?? ''; $p = $in['puzzle'] ?? ''; if (!in_array($l, ['easy', 'medium', 'hard'], true) || !is_string($p) || !preg_match('/^\d{81}$/', $p)) return null;
    $g = array_map('intval', str_split($p)); $n = count(array_filter($g)); if ($n < 22 || $n > 60) return null; $sol = null; return (new SudokuMaker())->solve($g, 2, $sol) === 1 ? [$l, $p, implode('', $sol)] : null;
}
function race_out(string $code, int $ver, array $s, int $me): never {
    foreach ($s['pl'] as &$p) unset($p['key'], $p['g']); unset($p, $s['sol']); json_out(['ok' => true, 'code' => $code, 'ver' => $ver, 'me' => $me, 'now' => time(), 'room' => $s]);
}
function race_over(array &$s): void { if ($s['stage'] === 'play' && !array_filter($s['pl'], fn($p) => !$p['fin'] && !$p['gone'])) $s['stage'] = 'over'; }
function race_begin(array &$s, array $z): void { [$s['level'], $s['p'], $s['sol']] = $z; $s['stage'] = 'play'; $s['round']++; $s['t0'] = time() + 5; foreach ($s['pl'] as &$p) { $p['done'] = $p['miss'] = $p['fin'] = 0; unset($p['g']); } }
function sudoku_api(array $in): never {
    if (!sudoku_ready()) json_out(['ok' => false, 'error' => 'Online races are not open right now.'], 503); require_once __DIR__ . '/play.php';
    $do = $in['do'] ?? ''; $key = is_string($in['key'] ?? null) && preg_match('/^[a-f0-9]{32}$/', $in['key']) ? $in['key'] : ''; $hash = $key !== '' ? hash('sha256', $key) : '';
    $new = function (int $k) use ($in): array { $key = bin2hex(random_bytes(16)); return [$key, ['name' => race_name($in['name'] ?? '', $k), 'key' => hash('sha256', $key), 'done' => 0, 'miss' => 0, 'fin' => 0, 'gone' => false]]; };
    if ($do === 'make') {
        if (!allow('race-make:' . ip(), 20, 3600)) json_out(['ok' => false, 'error' => 'You have opened many rooms. Please try again in an hour.'], 429);
        q('DELETE FROM sudoku_rooms WHERE updated_at < NOW() - INTERVAL 1 DAY');
        if ((int)val('SELECT COUNT(*) FROM sudoku_rooms WHERE updated_at > NOW() - INTERVAL 10 MINUTE') >= RACE_ROOMS) json_out(['ok' => false, 'error' => 'All rooms are in use at the moment. Please try again in a few minutes.'], 503);
        $l = in_array($in['level'] ?? '', ['easy', 'medium', 'hard'], true) ? $in['level'] : 'easy'; [$key, $p] = $new(0); $s = ['stage' => 'lobby', 'level' => $l, 'round' => 0, 't0' => 0, 'pl' => [$p]];
        for ($try = 0; $try < 6; $try++) { $code = ''; for ($i = 0; $i < 6; $i++) $code .= RACE_CODE[random_int(0, 31)]; if (q('INSERT IGNORE INTO sudoku_rooms (code, state) VALUES (?, ?)', [$code, json_encode($s, JSON_UNESCAPED_UNICODE)])->rowCount()) json_out(['ok' => true, 'code' => $code, 'key' => $key]); }
        json_out(['ok' => false, 'error' => 'Please try again.'], 503);
    }
    $code = is_string($in['code'] ?? null) ? strtoupper(trim($in['code'])) : ''; $gone = fn() => json_out(['ok' => false, 'error' => 'This room does not exist any more.', 'code' => 'none'], 404); if (!preg_match('/^[A-HJ-NP-Z2-9]{6}$/', $code)) json_out(['ok' => false, 'error' => 'A room code has 6 letters and numbers.', 'code' => 'none'], 404);
    if ($do === 'join' && !allow('race-join:' . ip(), 40, 900)) json_out(['ok' => false, 'error' => 'Too many tries. Please wait a few minutes.'], 429);
    $seat = function (array $s) use ($hash): ?int { if ($hash !== '') foreach ($s['pl'] as $k => $p) if (!$p['gone'] && hash_equals($p['key'], $hash)) return $k; return null; };
    if ($do === 'get') { /* asked every two seconds, so nothing is locked */
        $x = row('SELECT ver, state FROM sudoku_rooms WHERE code = ?', [$code]); if (!$x) $gone(); $s = json_decode($x['state'], true); $me = $seat($s); if ($me === null) $gone();
        if ((int)$x['ver'] === ($in['ver'] ?? -1)) json_out(['ok' => true, 'ver' => (int)$x['ver'], 'now' => time()]); race_out($code, (int)$x['ver'], $s, $me);
    }
    $z = in_array($do, ['start', 'again'], true) ? race_puzzle($in) : null; if (in_array($do, ['start', 'again'], true) && !$z) json_out(['ok' => false, 'error' => 'This puzzle cannot be used.'], 400);
    db()->beginTransaction(); $x = row('SELECT ver, state FROM sudoku_rooms WHERE code = ? FOR UPDATE', [$code]); if (!$x) { db()->rollBack(); $gone(); } $s = json_decode($x['state'], true); $ver = (int)$x['ver']; $me = $seat($s);
    $fail = function (string $m) { db()->rollBack(); json_out(['ok' => false, 'error' => $m], 409); };
    $save = function (array $s) use ($code) { q('UPDATE sudoku_rooms SET state = ?, ver = ver + 1, updated_at = NOW() WHERE code = ?', [json_encode($s, JSON_UNESCAPED_UNICODE), $code]); db()->commit(); };
    if ($do === 'join') {
        if ($me !== null) { db()->rollBack(); json_out(['ok' => true, 'code' => $code, 'key' => $key]); }
        if ($s['stage'] !== 'lobby') $fail('This race has already started.'); if (count($s['pl']) >= RACE_MAX) $fail('This room is full.'); [$key, $p] = $new(count($s['pl'])); $s['pl'][] = $p; $save($s); json_out(['ok' => true, 'code' => $code, 'key' => $key]);
    }
    if ($me === null) { db()->rollBack(); $gone(); }
    if ($do === 'leave') {
        if ($s['stage'] === 'lobby') { array_splice($s['pl'], $me, 1); if ($me === 0) $s['pl'] = []; } else { $s['pl'][$me]['gone'] = true; race_over($s); }
        if (!array_filter($s['pl'], fn($p) => !$p['gone'])) { q('DELETE FROM sudoku_rooms WHERE code = ?', [$code]); db()->commit(); } else $save($s); json_out(['ok' => true]);
    }
    $here = array_keys(array_filter($s['pl'], fn($p) => !$p['gone']));
    if ($do === 'start') { if ($s['stage'] !== 'lobby' || $me !== $here[0]) $fail('Only the person who opened the room can start.'); if (count($here) < 2) $fail('Wait until a friend has joined.'); race_begin($s, $z); $save($s); race_out($code, $ver + 1, $s, $me); }
    if ($do === 'again') { if ($s['stage'] !== 'over') $fail('The race is still running.'); if (count($here) < 2) $fail('Your friends have left this room.'); $s['pl'] = array_values(array_filter($s['pl'], fn($p) => !$p['gone'])); race_begin($s, $z); $save($s); race_out($code, $ver + 1, $s, (int)$seat($s)); }
    if ($do === 'move') {
        $g = $in['grid'] ?? ''; if ($s['stage'] !== 'play' || $s['pl'][$me]['fin'] || ($in['round'] ?? 0) !== $s['round']) { db()->rollBack(); race_out($code, $ver, $s, $me); } if (!is_string($g) || !preg_match('/^\d{81}$/', $g) || time() < $s['t0']) $fail('This move cannot be used.');
        $n = 0; for ($i = 0; $i < 81; $i++) { if ($s['p'][$i] !== '0' && $g[$i] !== $s['p'][$i]) $fail('This move cannot be used.'); if ($s['p'][$i] === '0' && $g[$i] === $s['sol'][$i]) $n++; }
        $p = &$s['pl'][$me]; $p['done'] = $n; $p['g'] = $g; $p['miss'] = is_int($in['miss'] ?? null) ? max($p['miss'], min(99, $in['miss'])) : $p['miss']; if ($g === $s['sol']) $p['fin'] = max(1, time() - $s['t0']); unset($p); race_over($s); $save($s); race_out($code, $ver + 1, $s, $me);
    }
    $fail('Please try again.');
}
