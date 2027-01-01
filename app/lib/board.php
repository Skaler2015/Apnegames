<?php
/* The three daily puzzles, checks of their solutions, and the leaderboard. Loaded by play.php. */
declare(strict_types=1);
defined('APNE') || exit;

const DAILY = [ /* kind => name, address, seconds until the speed bonus is gone, fastest believable time */
    'sudoku' => ['Daily Sudoku', '/daily', 1500, 25], 'nonogram' => ['Daily Nonogram', '/daily/nonogram', 900, 15], 'solitaire' => ['Daily Solitaire', '/daily/solitaire', 900, 25],
];
const DAILY_FROM = '2026-12-01'; /* no Daily Nonogram or Solitaire before this day */
/** The new tables exist once tools/migrations/stage3.sql has been run. Until then the site works without them. */
function board_ready(): bool { return (int)setting('schema') >= 3; }
function daily_kinds(): array { return array_filter(DAILY, fn($k) => ($g = game($k)) && $g['visible'], ARRAY_FILTER_USE_KEY); }

/** The same numbers for the same day, but nobody can work them out in advance without the key in config.php. */
final class DayRandom {
    private array $pool = []; private int $n = 0;
    public function __construct(private string $name) {}
    public function next(): float { if (!$this->pool) $this->pool = array_values(unpack('N8', hash_hmac('sha256', $this->name . '|' . $this->n++, (string)config('app_key'), true))); return array_pop($this->pool) / 4294967296; }
}

/* ---------- nonogram ---------- */
final class NonogramMaker {
    public static function runs(array $line): array { $r = []; $k = 0; foreach ($line as $v) { if ($v === 1) $k++; elseif ($k) { $r[] = $k; $k = 0; } } if ($k) $r[] = $k; return $r ?: [0]; }
    public static function clues(array $g, int $n): array {
        $r = $c = []; for ($i = 0; $i < $n; $i++) { $r[] = self::runs(array_slice($g, $i * $n, $n)); $l = []; for ($j = 0; $j < $n; $j++) $l[] = $g[$j * $n + $i]; $c[] = self::runs($l); } return ['r' => $r, 'c' => $c];
    }
    /** Cells that are the same in every arrangement of one line. 0 unknown, 1 filled, 2 empty; null when impossible. */
    private static function line(array $clue, array $known): ?array {
        $n = count($known); $c = $clue[0] === 0 ? [] : $clue; $m = count($c); $memo = []; $one = $two = array_fill(0, $n, false);
        $go = function (int $i, int $j) use (&$go, $n, $m, $c, $known, &$memo, &$one, &$two): bool {
            if ($i >= $n) return $j === $m; $key = $i * ($m + 1) + $j; if (isset($memo[$key])) return $memo[$key]; $ok = false;
            if ($known[$i] !== 1 && $go($i + 1, $j)) { $ok = true; $two[$i] = true; }
            if ($j < $m && $known[$i] !== 2 && $i + $c[$j] <= $n) {
                $e = $i + $c[$j]; $fit = $e >= $n || $known[$e] !== 1; for ($k = $i; $fit && $k < $e; $k++) $fit = $known[$k] !== 2;
                if ($fit && $go($e + 1, $j + 1)) { $ok = true; for ($k = $i; $k < $e; $k++) $one[$k] = true; if ($e < $n) $two[$e] = true; }
            }
            return $memo[$key] = $ok;
        };
        if (!$go(0, 0)) return null; foreach ($known as $i => $v) if (!$v) $known[$i] = $one[$i] && !$two[$i] ? 1 : ($two[$i] && !$one[$i] ? 2 : 0); return $known;
    }
    public static function solvable(array $cl, int $n): bool {
        $g = array_fill(0, $n * $n, 0);
        do { $again = false; for ($k = 0; $k < 2 * $n; $k++) {
            $old = []; for ($i = 0; $i < $n; $i++) $old[] = $g[$k < $n ? $k * $n + $i : $i * $n + $k - $n]; if (!in_array(0, $old, true)) continue;
            $now = self::line($k < $n ? $cl['r'][$k] : $cl['c'][$k - $n], $old); if (!$now) return false;
            foreach ($now as $i => $v) if ($v !== $old[$i]) { $g[$k < $n ? $k * $n + $i : $i * $n + $k - $n] = $v; $again = true; }
        } } while ($again);
        return !in_array(0, $g, true);
    }
    /** A 10 by 10 picture that line logic alone can solve. */
    public static function make(string $day, int $n = 10): array {
        $R = new DayRandom("nonogram|$day");
        for (;;) {
            $sym = $R->next() < .72; $w = $sym ? (int)ceil($n / 2) : $n; $g = array_fill(0, $n * $n, 0);
            $put = function (int $r, int $c, int $v) use (&$g, $n, $sym) { $g[$r * $n + $c] = $v; if ($sym) $g[$r * $n + $n - 1 - $c] = $v; };
            for ($r = 0; $r < $n; $r++) for ($c = 0; $c < $w; $c++) $put($r, $c, $R->next() < .5 ? 1 : 0);
            for ($pass = 0; $pass < 2; $pass++) {
                $o = $g; for ($r = 0; $r < $n; $r++) for ($c = 0; $c < $n; $c++) { $k = 0; for ($y = max(0, $r - 1); $y <= min($n - 1, $r + 1); $y++) for ($x = max(0, $c - 1); $x <= min($n - 1, $c + 1); $x++) if ($y !== $r || $x !== $c) $k += $o[$y * $n + $x]; $g[$r * $n + $c] = $k >= 5 ? 1 : ($k <= 2 ? 0 : $o[$r * $n + $c]); }
                if (!$pass) for ($k = 0; $k < $n * 1.3; $k++) { $r = (int)($R->next() * $n); $c = (int)($R->next() * $w); $put($r, $c, 1 - $g[$r * $n + $c]); }
            }
            $fill = array_sum($g) / ($n * $n); if ($fill < .4 || $fill > .72) continue;
            $cl = self::clues($g, $n); if (count(array_filter([...$cl['r'], ...$cl['c']], fn($x) => !$x[0])) > 1) continue;
            if (self::solvable($cl, $n)) return ['sol' => implode('', $g), 'cl' => $cl];
        }
    }
}

/* ---------- solitaire ---------- */
const CARD_CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
/** One of 1000 deals that are known to have a solution. A deal comes back only after 1000 days. */
function daily_deck(string $day): string {
    $f = APP . '/data/deals.txt'; $n = intdiv(filesize($f), 53); $k = unpack('N2', hash_hmac('sha256', 'solitaire', (string)config('app_key'), true));
    $a = $k[1] % $n; while (common_factor($a, $n) !== 1) $a = ($a + 1) % $n; $d = intdiv((int)strtotime("$day 12:00:00 UTC"), 86400);
    $h = fopen($f, 'rb'); fseek($h, (($d * $a + $k[2]) % $n) * 53); $s = fread($h, 52); fclose($h); return $s;
}
function common_factor(int $a, int $b): int { while ($b) [$a, $b] = [$b, $a % $b]; return $a; }
/** Plays a list of moves on a deck by the real rules, one card drawn at a time. True when all 52 cards are home at the end.
    '.' draws; any other move is a card letter and a column 0 to 6, or f for the foundation. */
function solitaire_won(string $deck, string $log): bool {
    $d = array_map(fn($c) => strpos(CARD_CODE, $c), str_split($deck)); $down = $up = []; $waste = []; $f = [0, 0, 0, 0];
    for ($i = 0; $i < 7; $i++) { $down[$i] = array_splice($d, 0, $i); $up[$i] = array_splice($d, 0, 1); }
    $len = strlen($log); if ($len > 12000) return false; $red = fn($c) => intdiv($c, 13) % 2;
    for ($p = 0; $p < $len;) {
        if ($log[$p] === '.') { $p++; if ($d) $waste[] = array_pop($d); elseif ($waste) { $d = array_reverse($waste); $waste = []; } else return false; continue; }
        $c = strpos(CARD_CODE, $log[$p]); $to = $log[$p + 1] ?? ''; $p += 2; if ($c === false || $to === '' || !str_contains('0123456f', $to)) return false;
        $s = intdiv($c, 13); $r = $c % 13; $from = null; $run = [$c];
        if ($waste && end($waste) === $c) $from = 'w'; elseif ($f[$s] === $r + 1) $from = 'f'; else for ($i = 0; $i < 7; $i++) if (($k = array_search($c, $up[$i], true)) !== false) { $from = $i; $run = array_slice($up[$i], $k); break; }
        if ($from === null) return false;
        if ($to === 'f') { if (count($run) > 1 || $from === 'f' || $f[$s] !== $r) return false; }
        else { $to = (int)$to; $top = $up[$to] ? end($up[$to]) : null; if ($from === $to || ($top === null ? $r !== 12 : $red($top) === $red($c) || $top % 13 !== $r + 1)) return false; }
        if ($from === 'w') array_pop($waste); elseif ($from === 'f') $f[$s]--; else { array_splice($up[$from], -count($run)); if (!$up[$from] && $down[$from]) $up[$from][] = array_pop($down[$from]); }
        if ($to === 'f') $f[$s]++; else array_push($up[$to], ...$run);
    }
    return $f === [13, 13, 13, 13];
}

/* ---------- daily results ---------- */
/** 100 for solving, up to 50 for speed, 10 less for each hint, never under 20. The same sum is in apne.js. */
function daily_points(string $kind, int $sec, int $hints): int { return max(20, 100 + (int)floor(50 * max(0, 1 - $sec / DAILY[$kind][2])) - 10 * $hints); }
/** Checks a solved daily puzzle and keeps it. The proof is the finished grid, or the moves for Solitaire. */
function put_result(int $uid, string $kind, mixed $day, mixed $proof, mixed $sec, mixed $hints): bool {
    if (!isset(DAILY[$kind]) || !is_string($day) || !preg_match('/^\d{4}-\d\d-\d\d$/', $day) || $day > today() || $day < DAILY_FROM || !is_string($proof) || int_in($sec, DAILY[$kind][3], 86400) === null) return false;
    $ok = match ($kind) {
        'sudoku' => ($s = val('SELECT solution FROM daily WHERE day = ?', [$day])) && hash_equals($s, $proof),
        'nonogram' => hash_equals(NonogramMaker::make($day)['sol'], $proof),
        'solitaire' => solitaire_won(daily_deck($day), $proof),
    };
    if ($ok && board_ready()) q('INSERT IGNORE INTO daily_results (user_id, day, kind, seconds, points) VALUES (?, ?, ?, ?, ?)', [$uid, $day, $kind, $sec, daily_points($kind, $sec, int_in($hints, 0, 999) ?? 0)]);
    return $ok;
}

/* ---------- leaderboard ---------- */
const WIN_POINTS = ['easy' => 1, 'casual' => 1, 'medium' => 2, 'club' => 2, 'hard' => 3, 'expert' => 4, 'master' => 5, 'cpu' => 1]; /* for games that have no score */
const WIN_GAMES = ['ludo', 'chess', 'carrom', 'checkers', 'four-in-a-row', 'rummy', 'snakes-ladders'];
const LEVELS3 = ['easy' => 'Easy', 'medium' => 'Medium', 'hard' => 'Hard'];
const BOARDS = ['solitaire' => ['draw1' => 'Draw 1', 'draw3' => 'Draw 3'], 'sudoku' => LEVELS3 + ['expert' => 'Expert', 'master' => 'Master', 'killer' => 'Killer'], 'nonogram' => ['5' => '5×5', '10' => '10×10', '15' => '15×15', '20' => '20×20', '25' => '25×25', '30' => '30×30', 'picture' => 'Pictures'], '2048' => ['' => ''], 'block-puzzle' => ['' => ''], 'minesweeper' => LEVELS3 + ['expert' => 'Expert', 'master' => 'Master'], 'memory-match' => LEVELS3, 'word-search' => LEVELS3, 'water-sort' => LEVELS3, 'sand-rangoli' => ['daily' => 'Daily challenge']];
function week_of(string $day): string { return date('Y-m-d', strtotime($day . ' -' . ((int)date('N', strtotime($day)) - 1) . ' days')); }
/** Called for every accepted result of a signed-in player. Nothing is shown to others unless the player joins the board. */
function week_result(int $uid, string $game, string $v, bool $won, int $score, int $sec): void {
    if (!board_ready()) return; $win = in_array($game, WIN_GAMES, true); if ($win ? !$won || !isset(WIN_POINTS[$v]) : !$score || !isset(BOARDS[$game][$v])) return;
    q('INSERT INTO week_results (user_id, week, game, variant, wins, score, seconds) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE wins = wins + VALUES(wins), seconds = IF(VALUES(score) > score OR VALUES(score) = score AND VALUES(seconds) < seconds, VALUES(seconds), seconds), score = GREATEST(score, VALUES(score))',
      [$uid, week_of(today()), $game, $v, (int)$won, $win ? 0 : $score, $sec]);
}
/** Daily puzzles, and Nonogram once its table is there, also have boards for today and for this month. */
function board_times(string $game): array { return $game === 'daily' || $game === 'nonogram' && setting('nonogram_solves') === '1' ? ['day' => 'Today', 'week' => 'This week', 'month' => 'This month', 'all' => 'All time'] : ['week' => 'This week', 'all' => 'All time']; }
/** All rows of one board, best first: user_id, name, avatar, points, extra, place. Only players who chose to be shown. $time is a key of board_times(). */
function board_rows(string $game, string $v, string $time, int $me = 0): array {
    $week = $time !== 'all'; $from = match ($time) { 'day' => today(), 'month' => substr(today(), 0, 8) . '01', default => week_of(today()) }; $who = "JOIN users u ON u.id = r.user_id AND u.status = 'active' JOIN board_players b ON b.user_id = u.id AND b.hidden = 0";
    if ($game === 'nonogram' && in_array($time, ['day', 'month'], true)) { require_once APP . '/lib/nonogram.php'; $l = nono_rows($v, $from); }
    elseif ($game === 'daily') $l = rows("SELECT b.user_id, b.name, u.avatar, SUM(r.points) points, COUNT(*) extra FROM daily_results r $who" . ($week ? ' WHERE r.day >= ?' : '') . ' GROUP BY b.user_id, b.name, u.avatar ORDER BY points DESC, extra DESC, MAX(r.created_at) LIMIT 1000', $week ? [$from] : []);
    elseif (in_array($game, WIN_GAMES, true)) $l = rows("SELECT b.user_id, b.name, u.avatar, SUM(r.wins * CASE r.variant WHEN 'master' THEN 5 WHEN 'expert' THEN 4 WHEN 'hard' THEN 3 WHEN 'medium' THEN 2 WHEN 'club' THEN 2 ELSE 1 END) points, SUM(r.wins) extra FROM week_results r $who WHERE r.game = ?" . ($week ? ' AND r.week = ?' : '') . ' GROUP BY b.user_id, b.name, u.avatar ORDER BY points DESC, extra, MAX(r.updated_at) LIMIT 1000', $week ? [$game, $from] : [$game]);
    else $l = rows("SELECT b.user_id, b.name, u.avatar, MAX(r.score) points, CAST(SUBSTRING_INDEX(GROUP_CONCAT(r.seconds ORDER BY r.score DESC, r.seconds), ',', 1) AS UNSIGNED) extra FROM week_results r $who WHERE r.game = ? AND r.variant = ?" . ($week ? ' AND r.week = ?' : '') . ' GROUP BY b.user_id, b.name, u.avatar ORDER BY points DESC, extra LIMIT 1000', $week ? [$game, $v, $from] : [$game, $v]);
    $p = 0; $last = null; foreach ($l as $i => &$r) { if ($r['points'] !== $last) { $p = $i + 1; $last = $r['points']; } $r['place'] = $p; } unset($r);
    return array_values(array_filter($l, fn($r) => $r['place'] <= 50 || (int)$r['user_id'] === $me));
}
function board_player(int $uid): ?array { return board_ready() ? row('SELECT * FROM board_players WHERE user_id = ?', [$uid]) : null; }
/** Joins the board or changes the shown name. Returns an error text, or null. */
function board_join(int $uid, string $name): ?string {
    $name = trim(preg_replace('/\s+/u', ' ', $name)); $flat = strtr(mb_strtolower($name), ['0' => 'o', '1' => 'i', '3' => 'e', '4' => 'a', '5' => 's', '7' => 't', '@' => 'a', '$' => 's', ' ' => '', '-' => '', '_' => '', '.' => '']);
    if (mb_strlen($name) < 2 || mb_strlen($name) > 20) return 'Please choose a name with 2 to 20 characters.';
    if (!preg_match('/^[\p{L}\p{M}\p{N} ._-]+$/u', $name) || !preg_match('/\p{L}/u', $name)) return 'Please use letters, numbers and spaces only.';
    if (preg_match('/\d{5,}/', $name) || preg_match('/(www|http|\.com|\.in\b|\.net)/i', $name)) return 'Please leave out phone numbers and web addresses.';
    if (preg_match('/admin|apnegames|support|moderator|official|fuck|shit|bitch|cunt|nigg|faggot|rapist|porn|chutiya|madarchod|behenchod|bhenchod|bhosd|randi|gaand|lauda|harami/', $flat)) return 'That name cannot be used. Please choose another one.';
    $b = board_player($uid); if ($b && $b['hidden']) return 'Your name was removed from the leaderboard. Please contact us if you think this is a mistake.';
    if (val('SELECT 1 FROM board_players WHERE name = ? AND user_id <> ?', [$name, $uid])) return 'Another player already uses that name. Please choose another one.';
    try { q('INSERT INTO board_players (user_id, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)', [$uid, $name]); } catch (PDOException) { return 'Another player already uses that name. Please choose another one.'; }
    return null;
}
