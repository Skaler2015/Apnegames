<?php defined('APNE') || exit;
/* Carrom rooms: a match for two, a match two against two, or the same five shots for up to four people.
   A phone only sends how the striker was hit. The server plays the shot itself, with the same steps as gamefiles/carrom/engine.js, so nobody can move a piece by hand.
   Rooms need no account and there is no chat. */
require_once __DIR__ . '/sudoku.php'; /* race_name() and RACE_CODE */
const CARROM_ROOMS = 150, CARROM_V = ['classic', 'quick', 'point', 'free'], CARROM_OPEN = ['point' => ['w' => 20, 'b' => 10, 'q' => 50, 'cover' => 1, 'to' => 160, 'off' => 10], 'free' => ['w' => 1, 'b' => 1, 'q' => 1, 'cover' => 0, 'to' => 10, 'off' => 0], 'five' => ['w' => 20, 'b' => 10, 'q' => 50, 'cover' => 0, 'to' => 1e9, 'off' => 10]];
const CARROM_S = 740.0, CARROM_R = 15.5, CARROM_RS = 20.5, CARROM_HOLES = [[21.0, 21.0], [719.0, 21.0], [21.0, 719.0], [719.0, 719.0]];
function carrom_ready(): bool { return setting('carrom_online') === '1'; }
function carrom_r2(float $v): float { return floor($v * 100 + .5) / 100; }
/** One shot. $p: twenty times [x, y, on]. $h: [x, y, vx, vy] of the striker. Returns the new pieces and the order in which they fell. */
function carrom_shot(array $p, array $h): array {
    $S = CARROM_S; $DT = 1 / 240; $slow = 620 * $DT; $X = $Y = $VX = $VY = []; $on = []; $got = [];
    foreach ($p as $i => $o) { $X[$i] = (float)$o[0]; $Y[$i] = (float)$o[1]; $on[$i] = (bool)$o[2]; $VX[$i] = $VY[$i] = 0.0; } [$X[0], $Y[0], $VX[0], $VY[0]] = array_map('floatval', $h); $on[0] = true;
    for ($n = 1; $n <= 2880; $n++) {
        $live = false;
        for ($i = 0; $i < 20; $i++) {
            if (!$on[$i]) continue; $s = sqrt($VX[$i] * $VX[$i] + $VY[$i] * $VY[$i]); if (!($s > 0)) continue; $d = $s - $slow; $k = $d > 0 ? $d / $s : 0.0; $X[$i] += $VX[$i] * $DT; $Y[$i] += $VY[$i] * $DT; $VX[$i] *= $k; $VY[$i] *= $k; if ($k > 0) $live = true;
            foreach (CARROM_HOLES as $q) { $x = $X[$i] - $q[0]; $y = $Y[$i] - $q[1]; if ($x * $x + $y * $y < 576) { $on[$i] = false; $VX[$i] = $VY[$i] = 0.0; $got[] = $i; continue 2; } }
            $r = $i ? CARROM_R : CARROM_RS;
            if ($X[$i] < $r) { $X[$i] = $r; if ($VX[$i] < 0) $VX[$i] = -$VX[$i]; $VX[$i] *= .78; } elseif ($X[$i] > $S - $r) { $X[$i] = $S - $r; if ($VX[$i] > 0) $VX[$i] = -$VX[$i]; $VX[$i] *= .78; }
            if ($Y[$i] < $r) { $Y[$i] = $r; if ($VY[$i] < 0) $VY[$i] = -$VY[$i]; $VY[$i] *= .78; } elseif ($Y[$i] > $S - $r) { $Y[$i] = $S - $r; if ($VY[$i] > 0) $VY[$i] = -$VY[$i]; $VY[$i] *= .78; }
        }
        for ($i = 0; $i < 20; $i++) {
            if (!$on[$i]) continue; $ra = $i ? CARROM_R : CARROM_RS; $ma = $i ? 1 : 2.6; $M = $ma + 1; $d = $ra + CARROM_R;
            for ($j = $i + 1; $j < 20; $j++) {
                if (!$on[$j] || $VX[$i] == 0 && $VY[$i] == 0 && $VX[$j] == 0 && $VY[$j] == 0) continue; $dx = $X[$j] - $X[$i]; if ($dx > $d || $dx < -$d) continue; $dy = $Y[$j] - $Y[$i]; if ($dy > $d || $dy < -$d) continue; $l = sqrt($dx * $dx + $dy * $dy); if ($l >= $d) continue;
                $nx = $l > 0 ? $dx / $l : 1.0; $ny = $l > 0 ? $dy / $l : 0.0; $o = $d - $l; $X[$i] -= $nx * $o * 1 / $M; $Y[$i] -= $ny * $o * 1 / $M; $X[$j] += $nx * $o * $ma / $M; $Y[$j] += $ny * $o * $ma / $M;
                $rv = ($VX[$i] - $VX[$j]) * $nx + ($VY[$i] - $VY[$j]) * $ny; if ($rv <= 0) continue; $J = (1 + .93) * $rv / $M; $VX[$i] -= $J * 1 * $nx; $VY[$i] -= $J * 1 * $ny; $VX[$j] += $J * $ma * $nx; $VY[$j] += $J * $ma * $ny;
            }
        }
        if (!$live) break;
    }
    $e = []; for ($i = 0; $i < 20; $i++) $e[] = [carrom_r2($X[$i]), carrom_r2($Y[$i]), $on[$i] ? 1 : 0]; return [$e, $got];
}
function carrom_clear(array $p, float $x, float $y, float $r, int $skip = -1): bool { $d = ($r + CARROM_R) * ($r + CARROM_R); for ($i = 1; $i < 20; $i++) if ($i !== $skip && $p[$i][2] && ($p[$i][0] - $x) * ($p[$i][0] - $x) + ($p[$i][1] - $y) * ($p[$i][1] - $y) < $d) return false; return true; }
function carrom_centre(array &$p, int $i): void {
    static $D = null; if (!$D) for ($k = 0; $k < 16; $k++) $D[] = [carrom_r2(cos($k * M_PI / 8) * 100) / 100, carrom_r2(sin($k * M_PI / 8) * 100) / 100];
    for ($r = 0; $r < 300; $r += 6) for ($k = 0; $k < ($r ? 16 : 1); $k++) { $x = carrom_r2(370 + $D[$k][0] * $r); $y = carrom_r2(370 + $D[$k][1] * $r); if (carrom_clear($p, $x, $y, 15.8, $i)) { $p[$i] = [$x, $y, 1]; return; } }
}
function carrom_setup(int $k): array {
    $p = array_fill(0, 20, [0, 0, 0]); $D = 15.5 * 2 + .4; $w = 1; $b = 10; $put = function (int $i, float $a, float $r) use (&$p) { $p[$i] = [carrom_r2(370 + cos($a) * $r), carrom_r2(370 + sin($a) * $r), 1]; }; $put(19, 0, 0); for ($j = 0; $j < 6; $j++) $put($j % 2 ? $b++ : $w++, $j * M_PI / 3 + M_PI / 6, $D);
    if ($k === 5) for ($j = 0; $j < 4; $j++) $put($j % 2 ? $b++ : $w++, $j * M_PI / 2 + M_PI / 4, $D * 2); else for ($j = 0; $j < 12; $j++) $put($j % 2 ? $w++ : $b++, $j * M_PI / 6 + M_PI / 6, $j % 2 ? $D * 1.7321 : $D * 2); return $p;
}
function carrom_left(array $p, int $c): int { $n = 0; for ($i = $c > 0 ? 1 : 10; $i < ($c > 0 ? 10 : 19); $i++) $n += $p[$i][2]; return $n; }
/** The rules, step for step as in engine.js. $g: v, k, p, who, queen, sc */
function carrom_rule(array $g, array $p, array $got): array {
    $p[0][2] = 0; $me = $g['who']; $sc = $g['sc']; $foul = in_array(0, $got, true); $took = in_array(19, $got, true); $say = []; $queen = $g['queen']; $win = 0; $O = CARROM_OPEN[$g['v']] ?? null;
    if ($O) {
        $K = $me > 0 ? 0 : 1; $mine = array_values(array_filter($got, fn($i) => $i && $i < 19)); $again = $mine || $took; $v = 0; $rest = function () use (&$p) { $n = 0; for ($i = 1; $i < 19; $i++) $n += $p[$i][2]; return $n; };
        if ($foul) { $again = false; foreach ($mine as $i) carrom_centre($p, $i); if ($took || $queen === $me * 2) { carrom_centre($p, 19); $queen = 0; } $sc[$K] = max(0, $sc[$K] - $O['off']); $say[] = 'foul'; }
        else {
            foreach ($mine as $i) $v += $i < 10 ? $O['w'] : $O['b']; $cover = $mine || !$O['cover'] || !$rest(); if ($queen === $me * 2) { if ($cover) { $queen = $me; $v += $O['q']; $say[] = 'cover'; } else { carrom_centre($p, 19); $queen = 0; $say[] = 'uncovered'; } }
            if ($took) { if ($cover) { $queen = $me; $v += $O['q']; $say[] = $O['cover'] ? 'cover' : 'took'; } else { $queen = $me * 2; $say[] = 'queen'; } }
        }
        $sc[$K] += $v; if ($sc[$K] >= $O['to']) $win = $me; elseif (!$rest() && !$p[19][2] && abs($queen) !== 2) $win = $sc[0] === $sc[1] ? ($queen ?: $me) : ($sc[0] > $sc[1] ? 1 : -1);
        return ['p' => $p, 'queen' => $queen, 'sc' => $sc, 'who' => $win || $again ? $me : -$me, 'win' => $win, 'again' => $again, 'say' => $say, 'val' => $v];
    }
    $c = fn(int $i) => $i && $i < 10 ? 1 : ($i > 9 && $i < 19 ? -1 : 0); $mine = array_filter($got, fn($i) => $c($i) === $me); $again = (bool)$mine; $from = $me > 0 ? 1 : 10; $k = $g['k']; $before = carrom_left($g['p'], $me);
    if ($foul) { $again = false; for ($i = $from, $n = count($mine) + 1; $i < $from + $k && $n > 0; $i++) if (!$p[$i][2]) { carrom_centre($p, $i); $n--; } if ($took || $queen === $me * 2) { carrom_centre($p, 19); $queen = 0; } $say[] = 'foul'; }
    else {
        if ($queen === $me * 2) { if ($mine) { $queen = $me; $say[] = 'cover'; } else { carrom_centre($p, 19); $queen = 0; $say[] = 'uncovered'; } }
        if ($took) { if ($before === $k && !$mine) { carrom_centre($p, 19); $say[] = 'early'; } elseif ($mine) { $queen = $me; $say[] = 'cover'; } else { $queen = $me * 2; $again = true; $say[] = 'queen'; } }
    }
    foreach ([$me, -$me] as $s) if (!carrom_left($p, $s) && abs($queen) !== 1) { $i = 0; foreach ($got as $j) if ($c($j) === $s) $i = $j; if ($i) { carrom_centre($p, $i); $say[] = 'last'; $again = false; if ($queen === $me * 2) { carrom_centre($p, 19); $queen = 0; } } }
    if (!carrom_left($p, $me)) $win = $me; elseif (!carrom_left($p, -$me)) $win = -$me;
    return ['p' => $p, 'queen' => $queen, 'sc' => $sc, 'who' => $win || $again ? $me : -$me, 'win' => $win, 'again' => $again, 'say' => $say, 'val' => 0];
}
/** The striker as a phone sends it: [x on the own line, speed sideways, speed upwards], seen by its own player. */
function carrom_hit(mixed $h, int $seat): ?array {
    if (!is_array($h) || count($h) !== 3 || !array_is_list($h)) return null; foreach ($h as $v) if (!is_int($v) && !is_float($v) || !is_finite((float)$v)) return null; [$x, $a, $b] = array_map(fn($v) => carrom_r2((float)$v), $h); $w = $a * $a + $b * $b; if ($x < 124 || $x > 616 || $w > 1751 * 1751 || $w < 90 * 90) return null;
    $y = 636.0; return match ($seat) { 0 => [$x, $y, $a, $b], 1 => [$y, 740 - $x, $b, -$a], 2 => [740 - $x, 740 - $y, -$a, -$b], default => [740 - $y, $x, -$b, $a] };
}
/** Five boards for the shot contest, as text: five signs for each piece. */
function carrom_boards(mixed $l): ?array {
    if (!is_array($l) || count($l) !== 5 || !array_is_list($l)) return null; $r = [];
    foreach ($l as $t) { if (!is_string($t) || !preg_match('/^(?:[1-9a-j][0-9a-z]{4}){4,19}$/', $t)) return null; $p = array_fill(0, 20, [0, 0, 0]); foreach (str_split($t, 5) as $m) { $i = (int)base_convert($m[0], 36, 10); $x = (int)base_convert(substr($m, 1, 2), 36, 10); $y = (int)base_convert(substr($m, 3), 36, 10); if ($p[$i][2] || $x < 50 || $x > 690 || $y < 50 || $y > 560 || !carrom_clear($p, $x, $y, CARROM_R)) return null; $p[$i] = [$x, $y, 1]; } $r[] = $p; } return $r;
}
/* ---------- rooms ---------- */
function carrom_out(string $code, int $ver, array $s, int $me): never { foreach ($s['pl'] as &$p) unset($p['key']); unset($p); json_out(['ok' => true, 'ver' => $ver, 'now' => time(), 'code' => $code, 'me' => $me, 'room' => $s]); }
/** Seats of the players: two sit opposite each other, four sit around the board. Team 0 has seats 0 and 2 when there are four. */
function carrom_seat(array $s, int $k): int { return $s['size'] === 4 ? $k : $k * 2; }
function carrom_team(array $s, int $seat): int { return $s['size'] === 4 ? $seat % 2 : intdiv($seat, 2); }
/** Who shoots from this seat now: its player, or the partner when that player has left. */
function carrom_hand(array $s): int { $k = $s['size'] === 4 ? $s['turn'] : intdiv($s['turn'], 2); return $s['size'] === 4 && $s['pl'][$k]['gone'] ? ($k + 2) % 4 : $k; }
function carrom_board(array &$s): void { $s['no']++; $s['side'] = $s['no'] % 2 ? 1 : -1; $s['k'] = $s['v'] === 'quick' ? 5 : 9; $s['p'] = carrom_setup($s['k']); $s['who'] = 1; $s['queen'] = 0; $s['sc'] = [0, 0]; $s['win'] = 0; $s['last'] = null; $s['n']++; $s['at'] = time(); $s['stage'] = 'play'; $s['turn'] = $s['side'] > 0 ? 0 : ($s['size'] === 4 ? 1 : 2); }
function carrom_begin(array &$s, ?array $boards): void {
    $s['round']++; $s['n'] = 0; $s['no'] = 0; $s['match'] = [0, 0]; $s['left'] = -1; if ($s['kind'] === 'five') { $s['five'] = $boards; $s['stage'] = 'play'; $s['at'] = time(); foreach ($s['pl'] as &$p) $p['pts'] = []; unset($p); } else carrom_board($s);
}
/** Somebody left: a contest goes on for the others, a match ends when one side has nobody. */
function carrom_check(array &$s): void {
    if ($s['stage'] === 'lobby' || $s['stage'] === 'over') return; $here = array_filter($s['pl'], fn($p) => !$p['gone']);
    if ($s['kind'] === 'five') { foreach ($here as $p) if (count($p['pts']) < 5) return; $s['stage'] = 'over'; return; }
    foreach ([0, 1] as $t) if (!array_filter($here, fn($k) => carrom_team($s, carrom_seat($s, $k)) === $t, ARRAY_FILTER_USE_KEY)) { $s['stage'] = 'over'; $s['left'] = $t; }
}
function carrom_api(array $in): never {
    if (!carrom_ready()) json_out(['ok' => false, 'error' => 'Online games are not open right now.'], 503);
    $do = $in['do'] ?? ''; $key = is_string($in['key'] ?? null) && preg_match('/^[a-f0-9]{32}$/', $in['key']) ? $in['key'] : ''; $hash = $key !== '' ? hash('sha256', $key) : '';
    $new = function (int $k) use ($in): array { $key = bin2hex(random_bytes(16)); return [$key, ['name' => race_name($in['name'] ?? '', $k), 'key' => hash('sha256', $key), 'gone' => false, 'pts' => []]]; };
    if ($do === 'make') {
        if (!allow('carrom-make:' . ip(), 20, 3600)) json_out(['ok' => false, 'error' => 'You have opened many rooms. Please try again in an hour.'], 429);
        q('DELETE FROM carrom_rooms WHERE updated_at < NOW() - INTERVAL 1 DAY');
        if ((int)val('SELECT COUNT(*) FROM carrom_rooms WHERE updated_at > NOW() - INTERVAL 10 MINUTE') >= CARROM_ROOMS) json_out(['ok' => false, 'error' => 'All rooms are in use at the moment. Please try again in a few minutes.'], 503);
        $five = ($in['kind'] ?? '') === 'five'; $v = in_array($in['v'] ?? '', CARROM_V, true) ? $in['v'] : 'classic'; $len = in_array($in['len'] ?? 0, [1, 3, 25], true) ? $in['len'] : 1; if ($len === 25 && $v !== 'classic') $len = 3;
        [$key, $p] = $new(0); $s = ['stage' => 'lobby', 'kind' => $five ? 'five' : 'match', 'size' => $five || ($in['size'] ?? 2) === 4 ? 4 : 2, 'v' => $v, 'len' => $len, 'round' => 0, 'pl' => [$p]];
        for ($try = 0; $try < 6; $try++) { $code = ''; for ($i = 0; $i < 6; $i++) $code .= RACE_CODE[random_int(0, 31)]; if (q('INSERT IGNORE INTO carrom_rooms (code, state) VALUES (?, ?)', [$code, json_encode($s, JSON_UNESCAPED_UNICODE)])->rowCount()) json_out(['ok' => true, 'code' => $code, 'key' => $key]); }
        json_out(['ok' => false, 'error' => 'Please try again.'], 503);
    }
    $code = is_string($in['code'] ?? null) ? strtoupper(trim($in['code'])) : ''; $gone = fn() => json_out(['ok' => false, 'error' => 'This room does not exist any more.', 'code' => 'none'], 404); if (!preg_match('/^[A-HJ-NP-Z2-9]{6}$/', $code)) json_out(['ok' => false, 'error' => 'A room code has 6 letters and numbers.', 'code' => 'none'], 404);
    if ($do === 'join' && !allow('carrom-join:' . ip(), 40, 900)) json_out(['ok' => false, 'error' => 'Too many tries. Please wait a few minutes.'], 429);
    $seat = function (array $s) use ($hash): ?int { if ($hash !== '') foreach ($s['pl'] as $k => $p) if (!$p['gone'] && hash_equals($p['key'], $hash)) return $k; return null; };
    if ($do === 'get') { /* asked every second or two, so nothing is locked */
        $x = row('SELECT ver, state FROM carrom_rooms WHERE code = ?', [$code]); if (!$x) $gone(); $s = json_decode($x['state'], true); $me = $seat($s); if ($me === null) $gone();
        if ((int)$x['ver'] === ($in['ver'] ?? -1)) json_out(['ok' => true, 'ver' => (int)$x['ver'], 'now' => time()]); carrom_out($code, (int)$x['ver'], $s, $me);
    }
    db()->beginTransaction(); $x = row('SELECT ver, state FROM carrom_rooms WHERE code = ? FOR UPDATE', [$code]); if (!$x) { db()->rollBack(); $gone(); } $s = json_decode($x['state'], true); $ver = (int)$x['ver']; $me = $seat($s);
    $fail = function (string $m, int $c = 409) { db()->rollBack(); json_out(['ok' => false, 'error' => $m], $c); }; $same = function () use ($code, $ver, &$s, $me) { db()->rollBack(); carrom_out($code, $ver, $s, $me); };
    $save = function (array $s) use ($code) { q('UPDATE carrom_rooms SET state = ?, ver = ver + 1, updated_at = NOW() WHERE code = ?', [json_encode($s, JSON_UNESCAPED_UNICODE), $code]); db()->commit(); };
    if ($do === 'join') {
        if ($me !== null) { db()->rollBack(); json_out(['ok' => true, 'code' => $code, 'key' => $key]); }
        if ($s['stage'] !== 'lobby') $fail('This game has already started.'); if (count($s['pl']) >= $s['size']) $fail('This room is full.'); [$key, $p] = $new(count($s['pl'])); $s['pl'][] = $p; $save($s); json_out(['ok' => true, 'code' => $code, 'key' => $key]);
    }
    if ($me === null) { db()->rollBack(); $gone(); }
    if ($do === 'leave') {
        if ($s['stage'] === 'lobby') { array_splice($s['pl'], $me, 1); if ($me === 0) $s['pl'] = []; } else { $s['pl'][$me]['gone'] = true; carrom_check($s); }
        if (!array_filter($s['pl'], fn($p) => !$p['gone'])) { q('DELETE FROM carrom_rooms WHERE code = ?', [$code]); db()->commit(); } else $save($s); json_out(['ok' => true]);
    }
    if ($do === 'start' || $do === 'again') {
        if ($do === 'start' && ($s['stage'] !== 'lobby' || $me !== 0)) $fail('Only the person who opened the room can start.'); if ($do === 'again' && $s['stage'] !== 'over') $fail('The game is still running.');
        $here = count(array_filter($s['pl'], fn($p) => !$p['gone'])); if ($s['kind'] === 'five' ? $here < 2 : $here < $s['size']) $fail($do === 'start' ? ($s['kind'] === 'match' && $s['size'] === 4 ? 'Two against two needs four people.' : 'Wait until a friend has joined.') : ($here > 1 ? 'Somebody has left. Please open a new room.' : 'Your friends have left this room.'));
        $b = $s['kind'] === 'five' ? carrom_boards($in['boards'] ?? null) : null; if ($s['kind'] === 'five' && !$b) $fail('These shots cannot be used.', 400); $s['pl'] = array_values(array_filter($s['pl'], fn($p) => !$p['gone'])); carrom_begin($s, $b); $save($s); carrom_out($code, $ver + 1, $s, (int)$seat($s));
    }
    if ($do === 'next') { if ($s['stage'] !== 'board') $same(); carrom_board($s); $save($s); carrom_out($code, $ver + 1, $s, $me); }
    if ($do === 'skip') { /* a player who is away for a minute loses the turn */
        if ($s['stage'] !== 'play' || $s['kind'] !== 'match' || ($in['n'] ?? -1) !== $s['n'] || carrom_hand($s) === $me) $same(); if (time() - $s['at'] < 60) $fail('Please wait a little longer.');
        if ($s['queen'] === $s['who'] * 2) { carrom_centre($s['p'], 19); $s['queen'] = 0; } $s['who'] = -$s['who']; $s['turn'] = ($s['turn'] + ($s['size'] === 4 ? 1 : 2)) % 4; $s['last'] = null; $s['n']++; $s['at'] = time(); $save($s); carrom_out($code, $ver + 1, $s, $me);
    }
    if ($do === 'shoot') {
        if ($s['stage'] !== 'play' || ($in['round'] ?? 0) !== $s['round']) $same();
        if ($s['kind'] === 'five') {
            $n = count($s['pl'][$me]['pts']); if ($n > 4 || ($in['n'] ?? -1) !== $n) $same(); $h = carrom_hit($in['hit'] ?? null, 0); if (!$h || !carrom_clear($s['five'][$n], $h[0], $h[1], CARROM_RS)) $fail('This shot cannot be used.', 400);
            [$p, $got] = carrom_shot($s['five'][$n], $h); $r = carrom_rule(['v' => 'five', 'k' => 9, 'p' => $s['five'][$n], 'who' => 1, 'queen' => 0, 'sc' => [0, 0]], $p, $got); $s['pl'][$me]['pts'][] = $r['sc'][0]; carrom_check($s); $save($s); carrom_out($code, $ver + 1, $s, $me);
        }
        if (($in['n'] ?? -1) !== $s['n'] || carrom_hand($s) !== $me) $same(); $h = carrom_hit($in['hit'] ?? null, $s['turn']); if (!$h || !carrom_clear($s['p'], $h[0], $h[1], CARROM_RS)) $fail('This shot cannot be used.', 400);
        [$p, $got] = carrom_shot($s['p'], $h); $r = carrom_rule($s, $p, $got); $s['last'] = ['p' => $s['p'], 'h' => $h, 'turn' => $s['turn'], 'who' => $s['who'], 'queen' => $s['queen'], 'by' => $me, 'say' => $r['say']];
        if ($r['who'] !== $s['who']) $s['turn'] = ($s['turn'] + ($s['size'] === 4 ? 1 : 2)) % 4; foreach (['p', 'who', 'queen', 'sc', 'win'] as $k) $s[$k] = $r[$k]; $s['n']++; $s['at'] = time();
        if ($s['win']) { $t = $s['win'] === $s['side'] ? 0 : 1; $open = isset(CARROM_OPEN[$s['v']]); $a = $open ? 1 : carrom_left($s['p'], -$s['win']) + ($s['queen'] === $s['win'] && $s['match'][$t] < 22 ? 3 : 0); $s['add'] = $a; $s['match'][$t] += $s['len'] === 25 ? $a : 1; $s['stage'] = $s['match'][$t] >= ['1' => 1, '3' => 2, '25' => 25][$s['len']] ? 'over' : 'board'; }
        $save($s); carrom_out($code, $ver + 1, $s, $me);
    }
    $fail('Please try again.');
}
