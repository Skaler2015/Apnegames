<?php defined('APNE') || exit;
/* Nonogram on the server: earlier daily puzzles, the check of solved puzzles for the leaderboard, and the joining of saved progress from two devices. */

/** The first day that can still be played: the first of the month, eleven months back. */
function nono_first(): string { return date('Y-m-01', strtotime(substr(today(), 0, 8) . '01 -11 months')); }
function nono_day(mixed $d): bool { return is_string($d) && preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', $d, $m) && checkdate((int)$m[2], (int)$m[3], (int)$m[1]); }

/** POST /api/nonogram {do: 'day', day}: the clues of an earlier Daily Nonogram, never the solution and never a day that is still to come. */
function nono_api(array $in): never {
    if (($in['do'] ?? '') !== 'day') json_out(['ok' => false, 'error' => 'Bad request'], 400);
    if (!allow('nonoday:' . ip(), 300, 3600)) json_out(['ok' => false, 'error' => 'Too many requests'], 429);
    $d = $in['day'] ?? null; if (!nono_day($d) || $d >= today() || $d < nono_first()) json_out(['ok' => false, 'error' => 'No puzzle for this day'], 404);
    json_out(['ok' => true, 'day' => $d, 'clues' => NonogramMaker::make($d)['cl']]);
}

/* ---------- results ---------- */
/** The table exists once tools/migrations/nonogram-4.sql has been run. */
function nono_ready(): bool { return setting('nonogram_solves') === '1'; }
/** Is this the solution of that puzzle, and does the puzzle belong to this kind of round? Returns its difficulty 0 to 5, or null. */
function nono_check(mixed $p, string $v): ?int {
    if (!is_array($p) || !is_string($id = $p['p'] ?? null) || !is_string($g = $p['g'] ?? null) || strlen($g) > 900 || !preg_match('/^[01]+$/', $g) || !preg_match('/^(5|10|15|20|25|30|p|d|w)-([a-z0-9-]{1,20})$/', $id, $m)) return null;
    static $D = null; $D ??= require APP . '/data/nono_levels.php'; $h = substr(hash('sha256', $g), 0, 8); [, $k, $x] = $m; $at = fn(string $s, int $i) => $i >= 0 && ($q = substr($s, $i * 8, 8)) !== '' && hash_equals($q, $h);
    if ($k === 'p') return $v === 'picture' && isset($D['pics'][$x]) && hash_equals($D['pics'][$x], $h) ? (int)$D['pd'][$x] : null;
    if ($k === 'w') { if ($v !== '15' || !nono_day($x) || $x > today() || date('N', strtotime($x)) !== '1') return null; return $at($D['weeks'], (int)round((strtotime("$x 12:00:00 UTC") - strtotime('2025-12-29 12:00:00 UTC')) / 604800)) ? 5 : null; }
    if ($k === 'd') { if ($v !== '10' || !nono_day($x) || $x >= today() || $x < nono_first()) return null; return hash_equals(NonogramMaker::make($x)['sol'], $g) ? 5 : null; }
    $l = ctype_digit($x) ? (int)$x : 0; return $v === $k && $l > 0 && $at($D['sol'][$k], $l - 1) ? (int)$D['d'][$k][$l - 1] : null;
}
/** The score by the rules of the game: base, a tenth more for each step of difficulty, a bonus for time, a tenth less for each hint or mistake. */
function nono_score(string $v, int $d, int $sec, int $bad): int { [$b0, $l] = NONO_POINTS[$v]; $b = $b0 * (1 + $d * .1); return (int)max(10, $b + max(0, $l - $sec) - $bad * $b * .1); }
/** Keeps the first time a player solves a puzzle. Returns the score that counts on the boards, or 0. */
function nono_solve(int $uid, string $v, mixed $proof, int $score, int $sec): int {
    if ($v === 'daily' || ($d = nono_check($proof, $v)) === null || !in_array($proof['m'] ?? '', ['classic', 'race', 'three'], true) || ($bad = int_in($proof['h'] ?? null, 0, 9999)) === null) return 0;
    $s = min($score, nono_score($v, $d, $sec, $bad)); return q('INSERT IGNORE INTO nonogram_solves (user_id, puzzle, variant, score, seconds) VALUES (?, ?, ?, ?, ?)', [$uid, $proof['p'], $v, $s, $sec])->rowCount() ? $s : 0;
}
/** The rows of a board for today or for this month, in the same form as board_rows(). */
function nono_rows(string $v, string $from): array {
    return rows("SELECT b.user_id, b.name, u.avatar, MAX(r.score) points, CAST(SUBSTRING_INDEX(GROUP_CONCAT(r.seconds ORDER BY r.score DESC, r.seconds), ',', 1) AS UNSIGNED) extra FROM nonogram_solves r JOIN users u ON u.id = r.user_id AND u.status = 'active' JOIN board_players b ON b.user_id = u.id AND b.hidden = 0 WHERE r.variant = ? AND r.created_at >= ? GROUP BY b.user_id, b.name, u.avatar ORDER BY points DESC, extra LIMIT 1000", [$v, "$from 00:00:00"]);
}

/* ---------- saved progress ---------- */
/** Two copies of the progress of one player become one: the best of both, and nothing is lost. The same rules are in gamefiles/nonogram/store.js.
    $a is what the server has, $b what has just arrived. A browser with the old version of the game sends a copy without 'sv'. */
function nono_merge(array $a, array $b): array {
    $arr = fn($o, $k) => is_array($o[$k] ?? null) ? $o[$k] : []; $num = fn($x) => is_int($x) || is_float($x) ? $x : 0;
    $best = function (array $x, array $y) use ($num) { foreach ($y as $k => $v) $x[$k] = max($num($x[$k] ?? 0), $num($v)); return $x; };
    $old = ($b['sv'] ?? 0) < 3; $r = $old ? $a : $b; $r['levels'] = $best($arr($a, 'levels'), $arr($b, 'levels'));
    foreach ($arr($a, 'stars') + $arr($b, 'stars') as $k => $_) { $x = (string)($arr($a, 'stars')[$k] ?? ''); $y = (string)($arr($b, 'stars')[$k] ?? ''); $n = min(1000, max(strlen($x), strlen($y))); $s = ''; for ($i = 0; $i < $n; $i++) $s .= max((int)($x[$i] ?? 0), (int)($y[$i] ?? 0)); $r['stars'][$k] = $s; }
    foreach (['album', 'pieces', 'days'] as $k) $r[$k] = $best($arr($a, $k), $arr($b, $k)); $r['gold'] = $arr($a, 'gold') + $arr($b, 'gold');
    $ea = $arr($a, 'ev'); $eb = $arr($b, 'ev'); $ma = (string)($ea['m'] ?? ''); $mb = (string)($eb['m'] ?? ''); $r['ev'] = $ma === $mb ? ($ma === '' ? [] : ['m' => $ma, 'l' => array_values(array_unique([...$arr($ea, 'l'), ...$arr($eb, 'l')], SORT_REGULAR))]) : ($ma > $mb ? $ea : $eb);
    $del = $arr($a, 'del') + $arr($b, 'del'); $seen = $mine = []; foreach ([...$arr($b, 'mine'), ...$arr($a, 'mine')] as $m) if (is_array($m) && isset($m[0], $m[1]) && is_scalar($m[0]) && is_scalar($m[1])) { $k = $m[0] . $m[1]; if (!isset($del[$k]) && !isset($seen[$k]) && count($mine) < 40) { $seen[$k] = 1; $mine[] = $m; } } $r['mine'] = $mine;
    if ($old) return $r;
    $r['del'] = $del; $r['old'] = $best($arr($a, 'old'), $arr($b, 'old')); $done = $arr($a, 'done');
    foreach ($arr($b, 'done') as $id => $y) { $x = $done[$id] ?? null; if (!is_array($y)) continue; if (!is_array($x)) { $done[$id] = $y; continue; } $t = array_filter([$num($x[1] ?? 0), $num($y[1] ?? 0)]); $d = array_filter([$x[2] ?? '', $y[2] ?? ''], 'is_string'); $d = array_filter($d); sort($d); $done[$id] = [max($num($x[0] ?? 0), $num($y[0] ?? 0)), $t ? min($t) : 0, $d[0] ?? '', max($num($x[3] ?? 0), $num($y[3] ?? 0)), max($num($x[4] ?? 0), $num($y[4] ?? 0)), !empty($x[5]) || !empty($y[5]) ? 1 : 0]; } $r['done'] = $done;
    /* golden stars, what was bought with them, events, and rounds of the earlier colour levels */
    $gs = array_filter($arr($a, 'gs'), 'is_int'); foreach ($arr($b, 'gs') as $id => $m) if (is_int($m)) $gs[$id] = ($gs[$id] ?? 0) | $m; foreach ($gs as $id => $_) if (!empty($done[$id][5])) unset($gs[$id]);
    $r['gs'] = $gs; $r['sp'] = $best($arr($a, 'sp'), $arr($b, 'sp')); $r['un'] = $arr($a, 'un') + $arr($b, 'un'); $r['arc'] = $arr($b, 'arc') + $arr($a, 'arc'); $evt = $arr($b, 'evt'); foreach ($arr($a, 'evt') as $k => $d) if (!isset($evt[$k]) || (string)$d < (string)$evt[$k]) $evt[$k] = $d; $r['evt'] = $evt;
    $runs = $arr($a, 'runs'); foreach ($arr($b, 'runs') as $id => $y) if (!($num($runs[$id]['t'] ?? 0) > $num($y['t'] ?? 0))) $runs[$id] = $y; foreach ($runs as $id => $x) if ($num($done[$id][4] ?? 0) > $num($x['t'] ?? 0)) unset($runs[$id]);
    $r['runs'] = $runs; $sa = $arr($a, 'st'); $sb = $arr($b, 'st'); $st = ['days' => $arr($sa, 'days'), 'diff' => $best(array_values($arr($sa, 'diff')), array_values($arr($sb, 'diff'))), 'modes' => $best($arr($sa, 'modes'), $arr($sb, 'modes'))]; foreach (['lost', 'hints', 'slips', 'perfect', 'clean'] as $k) $st[$k] = max($num($sa[$k] ?? 0), $num($sb[$k] ?? 0));
    foreach ($arr($sb, 'days') as $d => $y) $st['days'][$d] = is_array($y) ? $best($arr($st['days'], $d), $y) : [0, 0]; $r['st'] = $st;
    $ach = $arr($b, 'ach'); foreach ($arr($a, 'ach') as $k => $d) if (!isset($ach[$k]) || (string)$d < (string)$ach[$k]) $ach[$k] = $d; $r['ach'] = $ach;
    $A = $arr($a, 'mis'); $B = $arr($b, 'mis'); $mis = ['n' => max($num($A['n'] ?? 0), $num($B['n'] ?? 0))]; foreach (['d' => 'dd', 'w' => 'ww'] as $k => $box) { $x = (string)($A[$k] ?? ''); $y = (string)($B[$k] ?? ''); $mis[$k] = max($x, $y); $mis[$box] = $x === $y ? $best($arr($A, $box), $arr($B, $box)) : $arr($x > $y ? $A : $B, $box); } $r['mis'] = $mis;
    $r['seen'] = !empty($a['seen']) || !empty($b['seen']); $r['les'] = max((int)$num($a['les'] ?? 0), (int)$num($b['les'] ?? 0)); $r['news'] = max((int)$num($a['news'] ?? 0), (int)$num($b['news'] ?? 0)); return $r;
}
/** Joins a new save with the one in the database. Rounds lose their undo steps first when the result would be too big. */
function nono_join(int $uid, array $data, int &$at): array {
    $was = row("SELECT data, saved_at FROM saves WHERE user_id = ? AND game = 'nonogram' FOR UPDATE", [$uid]); $o = $was ? json_decode($was['data'], true) : null;
    if (!is_array($o['s'] ?? null) || !is_array($data['s'] ?? null) || (int)($o['s']['sv'] ?? 0) < 3) return $data;
    $at = max($at, (int)$was['saved_at']); try { $data['s'] = nono_merge($o['s'], $data['s']); } catch (Throwable) { return $o; } /* a damaged copy changes nothing */
    $size = fn() => strlen((string)json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE)); if ($size() < 180000) return $data;
    foreach ($data['s']['runs'] as &$x) { $x['hi'] = $x['re'] = []; } unset($x); if ($size() < 180000) return $data;
    uasort($data['s']['runs'], fn($x, $y) => ($y['t'] ?? 0) <=> ($x['t'] ?? 0)); $data['s']['runs'] = array_slice($data['s']['runs'], 0, 40, true); return $data;
}
