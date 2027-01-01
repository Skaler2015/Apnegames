<?php
/* Sand Rangoli: the checked daily result, and how two copies of one player's progress become one. */
declare(strict_types=1);
defined('APNE') || exit;

/** The day number of the game: days since 1970 in India. */
function sand_day(): int { return intdiv(time() + 19800, 86400); }
/** Reads the scratches of one game. Null when anything in them is not possible. */
function sand_log(mixed $log): ?array {
    if (!is_array($log) || !array_is_list($log) || !$log || count($log) > 15000) return null; $last = 0;
    foreach ($log as $a) { if (!is_array($a) || count($a) !== 4 || !array_is_list($a)) return null; foreach ($a as $v) if (!is_int($v)) return null; if ($a[0] < $last || $a[0] > 54000 || abs($a[1]) > 800 || abs($a[2]) > 800 || $a[3] < 0 || $a[3] > 2) return null; $last = $a[0]; }
    return $log;
}
/** Plays the game again and puts the score on the board of this week. */
function sand_api(int $uid, array $in): never {
    $bad = fn() => json_out(['ok' => false, 'error' => 'Not accepted', 'code' => 'bad'], 422); $day = $in['day'] ?? 0; $log = sand_log($in['log'] ?? null);
    if (!is_int($day) || $day > sand_day() || $day < sand_day() - 1 || !$log) $bad();
    if (!allow("sand:$uid", 15, 3600)) json_out(['ok' => false, 'error' => 'Too many requests'], 429);
    require_once APP . '/lib/sand/core.php'; @set_time_limit(40);
    try { $x = SandRangoli\ranked(SandRangoli\dailyLevel($day), $log); } catch (Throwable) { $bad(); }
    if (!$x->win) $bad(); week_result($uid, 'sand-rangoli', 'daily', true, (int)$x->score, max(1, intdiv((int)$x->ticks, 60)));
    json_out(['ok' => true, 'score' => (int)$x->score]);
}

/** $a is what the server has, $b what has just arrived. When $b has grown out of $a it simply replaces it.
    Otherwise they were played apart: the one with more progress leads, and everything the other has won is added. */
function sand_merge(array $a, array $b): array {
    $n = fn($x) => is_int($x) || is_float($x) ? $x : 0; $arr = fn($o, $k) => is_array($o[$k] ?? null) ? $o[$k] : [];
    $ea = $n($a['era'] ?? 0); $eb = $n($b['era'] ?? 0); if ($ea != $eb) return $eb > $ea ? $b : $a; /* the player erased or restored the progress */
    $lv = fn($o) => $n($arr($o, 'stats')['levels'] ?? 0);
    if ($n($b['max'] ?? 1) >= $n($a['max'] ?? 1) && $lv($b) >= $lv($a) && !array_diff_key($arr($a, 'tx'), $arr($b, 'tx'))) return $b;
    [$r, $o] = $lv($a) > $lv($b) || $lv($a) == $lv($b) && $n($a['max'] ?? 1) > $n($b['max'] ?? 1) ? [$a, $b] : [$b, $a];
    foreach (['st', 'best', 'done'] as $k) { $x = $arr($r, $k); foreach ($arr($o, $k) as $i => $v) $x[$i] = max($n($x[$i] ?? 0), $n($v)); $r[$k] = $x; }
    foreach (['tx', 'tips', 'cats', 'fav', 'friend', 'gold'] as $k) $r[$k] = $arr($r, $k) + $arr($o, $k);
    foreach ($arr($o, 'gold') as $i => $v) { $x = is_string($r['gold'][$i]) ? $r['gold'][$i] : ''; $v = is_string($v) ? $v : ''; for ($j = 0; $j < min(10, strlen($x), strlen($v)); $j++) if ($v[$j] === '1') $x[$j] = '1'; $r['gold'][$i] = $x; }
    foreach ($arr($o, 'stats') as $k => $v) $r['stats'][$k] = max($n($r['stats'][$k] ?? 0), $n($v));
    foreach ($arr($o, 'per') as $p => $l) foreach (is_array($l) ? $l : [] as $k => $v) $r['per'][$p][$k] = max($n($r['per'][$p][$k] ?? 0), $n($v));
    foreach (['max', 'story', 'chest', 'rev'] as $k) $r[$k] = max($n($r[$k] ?? 0), $n($o[$k] ?? 0));
    foreach ([0, 1, 2] as $i) $r['up'][$i] = max($n($r['up'][$i] ?? 0), $n($arr($o, 'up')[$i] ?? 0));
    $mine = $arr($r, 'mine') + $arr($o, 'mine'); $r['mine'] = array_slice($mine, 0, 12, true); if (empty($r['run'])) $r['run'] = $o['run'] ?? null;
    return $r;
}
function sand_join(int $uid, array $data, int &$at): array {
    $was = row("SELECT data, saved_at FROM saves WHERE user_id = ? AND game = 'sand-rangoli' FOR UPDATE", [$uid]); $o = $was ? json_decode($was['data'], true) : null;
    if (!is_array($o['s'] ?? null)) return $data;
    try { $s = sand_merge($o['s'], $data['s']); } catch (Throwable) { $at = (int)$was['saved_at']; return $o; } /* a damaged copy changes nothing */
    $at = max($at, (int)$was['saved_at']); $big = strlen((string)json_encode($s, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE)) > 640000;
    $r = $big ? $data : ['s' => $s] + $data; $r['label'] = 'Level ' . max(1, (int)($r['s']['lv'] ?? 1)); return $r;
}
