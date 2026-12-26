<?php defined('APNE') || exit;
/* Minesweeper rooms for two to four people: a race on the same board, or one board together with three hearts.
   The server keeps the board, the time and the open squares. Rooms need no account and there is no chat. */
require_once __DIR__ . '/sudoku.php'; /* race_name() and RACE_CODE */
const MINES_LEVEL = ['easy' => [9, 9, 10], 'medium' => [11, 13, 23], 'hard' => [13, 16, 40]], MINES_MAX = 4, MINES_ROOMS = 150;
function mines_ready(): bool { return setting('minesweeper_online') === '1'; }
function mines_near(int $i, int $w, int $h): array { $r = []; $x = $i % $w; $y = intdiv($i, $w); for ($b = -1; $b < 2; $b++) for ($a = -1; $a < 2; $a++) if (($a || $b) && $x + $a >= 0 && $x + $a < $w && $y + $b >= 0 && $y + $b < $h) $r[] = ($y + $b) * $w + $x + $a; return $r; }
/** The board the host sends: right size, right number of mines, and a first square that touches none. */
function mines_board(array $in, string $level): ?array {
    [$w, $h, $m] = MINES_LEVEL[$level]; $b = $in['mine'] ?? ''; $f = $in['first'] ?? -1; if (!is_string($b) || strlen($b) !== $w * $h || strspn($b, '01') !== $w * $h || substr_count($b, '1') !== $m || !is_int($f) || $f < 0 || $f >= $w * $h || $b[$f] === '1') return null;
    foreach (mines_near($f, $w, $h) as $k) if ($b[$k] === '1') return null; return [$b, $f];
}
/** Opens a square and everything next to an empty one. $who is written into $own for the new squares. */
function mines_flood(array &$s, int $i, string $who): void {
    [$w, $h] = MINES_LEVEL[$s['level']]; $st = [$i]; $s['open'][$i] = '1'; $s['own'][$i] = $who; $s['flag'][$i] = '0';
    while ($st) { $k = array_pop($st); $near = mines_near($k, $w, $h); foreach ($near as $j) if ($s['mine'][$j] === '1') continue 2; foreach ($near as $j) if ($s['open'][$j] === '0') { $s['open'][$j] = '1'; $s['own'][$j] = $who; $s['flag'][$j] = '0'; $st[] = $j; } }
}
function mines_left(array $s): int { $n = 0; for ($i = 0, $l = strlen($s['mine']); $i < $l; $i++) if ($s['mine'][$i] === '0' && $s['open'][$i] === '0') $n++; return $n; }
function mines_out(string $code, int $ver, array $s, int $me): never { foreach ($s['pl'] as &$p) unset($p['key']); unset($p); json_out(['ok' => true, 'code' => $code, 'ver' => $ver, 'me' => $me, 'now' => time(), 'room' => $s]); }
function mines_over(array &$s): void { if ($s['stage'] === 'play' && !array_filter($s['pl'], fn($p) => !$p['gone'] && ($s['mode'] === 'coop' || !$p['fin']))) $s['stage'] = 'over'; }
function mines_begin(array &$s, array $z): void {
    [$s['mine'], $s['first']] = $z; $s['stage'] = 'play'; $s['round']++; $s['t0'] = time() + 5; $s['won'] = 0; $s['secs'] = 0; foreach ($s['pl'] as &$p) $p['done'] = $p['hits'] = $p['fin'] = 0; unset($p);
    if ($s['mode'] === 'coop') { $s['hearts'] = 3; $s['open'] = $s['own'] = $s['flag'] = str_repeat('0', strlen($s['mine'])); mines_flood($s, $s['first'], '0'); }
}
function mines_api(array $in): never {
    if (!mines_ready()) json_out(['ok' => false, 'error' => 'Online games are not open right now.'], 503);
    $do = $in['do'] ?? ''; $key = is_string($in['key'] ?? null) && preg_match('/^[a-f0-9]{32}$/', $in['key']) ? $in['key'] : ''; $hash = $key !== '' ? hash('sha256', $key) : '';
    $new = function (int $k) use ($in): array { $key = bin2hex(random_bytes(16)); return [$key, ['name' => race_name($in['name'] ?? '', $k), 'key' => hash('sha256', $key), 'done' => 0, 'hits' => 0, 'fin' => 0, 'gone' => false]]; };
    if ($do === 'make') {
        if (!allow('mines-make:' . ip(), 20, 3600)) json_out(['ok' => false, 'error' => 'You have opened many rooms. Please try again in an hour.'], 429);
        q('DELETE FROM mines_rooms WHERE updated_at < NOW() - INTERVAL 1 DAY');
        if ((int)val('SELECT COUNT(*) FROM mines_rooms WHERE updated_at > NOW() - INTERVAL 10 MINUTE') >= MINES_ROOMS) json_out(['ok' => false, 'error' => 'All rooms are in use at the moment. Please try again in a few minutes.'], 503);
        $l = is_string($in['level'] ?? null) && isset(MINES_LEVEL[$in['level']]) ? $in['level'] : 'easy'; [$key, $p] = $new(0); $s = ['stage' => 'lobby', 'mode' => ($in['mode'] ?? '') === 'coop' ? 'coop' : 'race', 'level' => $l, 'round' => 0, 't0' => 0, 'pl' => [$p]];
        for ($try = 0; $try < 6; $try++) { $code = ''; for ($i = 0; $i < 6; $i++) $code .= RACE_CODE[random_int(0, 31)]; if (q('INSERT IGNORE INTO mines_rooms (code, state) VALUES (?, ?)', [$code, json_encode($s, JSON_UNESCAPED_UNICODE)])->rowCount()) json_out(['ok' => true, 'code' => $code, 'key' => $key]); }
        json_out(['ok' => false, 'error' => 'Please try again.'], 503);
    }
    $code = is_string($in['code'] ?? null) ? strtoupper(trim($in['code'])) : ''; $gone = fn() => json_out(['ok' => false, 'error' => 'This room does not exist any more.', 'code' => 'none'], 404); if (!preg_match('/^[A-HJ-NP-Z2-9]{6}$/', $code)) json_out(['ok' => false, 'error' => 'A room code has 6 letters and numbers.', 'code' => 'none'], 404);
    if ($do === 'join' && !allow('mines-join:' . ip(), 40, 900)) json_out(['ok' => false, 'error' => 'Too many tries. Please wait a few minutes.'], 429);
    $seat = function (array $s) use ($hash): ?int { if ($hash !== '') foreach ($s['pl'] as $k => $p) if (!$p['gone'] && hash_equals($p['key'], $hash)) return $k; return null; };
    if ($do === 'get') { /* asked every second or two, so nothing is locked */
        $x = row('SELECT ver, state FROM mines_rooms WHERE code = ?', [$code]); if (!$x) $gone(); $s = json_decode($x['state'], true); $me = $seat($s); if ($me === null) $gone();
        if ((int)$x['ver'] === ($in['ver'] ?? -1)) json_out(['ok' => true, 'ver' => (int)$x['ver'], 'now' => time()]); mines_out($code, (int)$x['ver'], $s, $me);
    }
    db()->beginTransaction(); $x = row('SELECT ver, state FROM mines_rooms WHERE code = ? FOR UPDATE', [$code]); if (!$x) { db()->rollBack(); $gone(); } $s = json_decode($x['state'], true); $ver = (int)$x['ver']; $me = $seat($s);
    $fail = function (string $m, int $c = 409) { db()->rollBack(); json_out(['ok' => false, 'error' => $m], $c); };
    $save = function (array $s) use ($code) { q('UPDATE mines_rooms SET state = ?, ver = ver + 1, updated_at = NOW() WHERE code = ?', [json_encode($s, JSON_UNESCAPED_UNICODE), $code]); db()->commit(); };
    if ($do === 'join') {
        if ($me !== null) { db()->rollBack(); json_out(['ok' => true, 'code' => $code, 'key' => $key]); }
        if ($s['stage'] !== 'lobby') $fail('This game has already started.'); if (count($s['pl']) >= MINES_MAX) $fail('This room is full.'); [$key, $p] = $new(count($s['pl'])); $s['pl'][] = $p; $save($s); json_out(['ok' => true, 'code' => $code, 'key' => $key]);
    }
    if ($me === null) { db()->rollBack(); $gone(); }
    if ($do === 'leave') {
        if ($s['stage'] === 'lobby') { array_splice($s['pl'], $me, 1); if ($me === 0) $s['pl'] = []; } else { $s['pl'][$me]['gone'] = true; mines_over($s); }
        if (!array_filter($s['pl'], fn($p) => !$p['gone'])) { q('DELETE FROM mines_rooms WHERE code = ?', [$code]); db()->commit(); } else $save($s); json_out(['ok' => true]);
    }
    $here = array_keys(array_filter($s['pl'], fn($p) => !$p['gone']));
    if ($do === 'start' || $do === 'again') {
        if ($do === 'start' && ($s['stage'] !== 'lobby' || $me !== $here[0])) $fail('Only the person who opened the room can start.'); if ($do === 'again' && $s['stage'] !== 'over') $fail('The game is still running.');
        if (count($here) < 2) $fail($do === 'start' ? 'Wait until a friend has joined.' : 'Your friends have left this room.'); $z = mines_board($in, $s['level']); if (!$z) $fail('This board cannot be used.', 400);
        $s['pl'] = array_values(array_filter($s['pl'], fn($p) => !$p['gone'])); mines_begin($s, $z); $save($s); mines_out($code, $ver + 1, $s, (int)$seat($s));
    }
    if ($do === 'move' || $do === 'act') {
        if ($s['stage'] !== 'play' || ($in['round'] ?? 0) !== $s['round'] || $s['mode'] !== ($do === 'move' ? 'race' : 'coop')) { db()->rollBack(); mines_out($code, $ver, $s, $me); } if (time() < $s['t0']) $fail('The game has not started yet.');
    }
    if ($do === 'move') { /* race: 0 covered, 1 open, 2 a mine that went off */
        $g = $in['open'] ?? ''; $n = strlen($s['mine']); $p = &$s['pl'][$me]; if ($p['fin']) { db()->rollBack(); mines_out($code, $ver, $s, $me); } if (!is_string($g) || strlen($g) !== $n || strspn($g, '012') !== $n) $fail('This move cannot be used.', 400);
        $done = $hits = 0; for ($i = 0; $i < $n; $i++) { if ($g[$i] === '0') continue; if (($g[$i] === '2') !== ($s['mine'][$i] === '1')) $fail('This move cannot be used.', 400); $g[$i] === '2' ? $hits++ : $done++; }
        $p['done'] = max($p['done'], $done); $p['hits'] = max($p['hits'], $hits); if ($done === $n - substr_count($s['mine'], '1')) $p['fin'] = max(1, time() - $s['t0']) + $p['hits'] * 10; unset($p); mines_over($s); $save($s); mines_out($code, $ver + 1, $s, $me);
    }
    if ($do === 'act') { /* together: a list of taps and flags */
        $l = $in['acts'] ?? null; if (!is_array($l) || !$l || count($l) > 20) $fail('This move cannot be used.', 400); $n = strlen($s['mine']);
        foreach ($l as $a) {
            if (!is_array($a) || !in_array($a[0] ?? '', ['o', 'f'], true) || !is_int($a[1] ?? null) || $a[1] < 0 || $a[1] >= $n) $fail('This move cannot be used.', 400); $i = $a[1]; if ($s['open'][$i] !== '0' || $s['stage'] !== 'play') continue;
            if ($a[0] === 'f') { $s['flag'][$i] = in_array($a[2] ?? 0, [1, 9], true) ? (string)$a[2] : '0'; continue; }
            if ($s['mine'][$i] === '1') { $s['open'][$i] = '2'; $s['flag'][$i] = '0'; $s['pl'][$me]['hits']++; if (--$s['hearts'] < 1) $s['stage'] = 'over'; } else mines_flood($s, $i, (string)($me + 1));
            if ($s['stage'] === 'play' && !mines_left($s)) { $s['won'] = 1; $s['stage'] = 'over'; } if ($s['stage'] === 'over') $s['secs'] = max(1, time() - $s['t0']);
        }
        $save($s); mines_out($code, $ver + 1, $s, $me);
    }
    $fail('Please try again.');
}
