<?php
declare(strict_types=1);
defined('APNE') || exit;

/* ---------- Daily Sudoku: one puzzle per date, made once and stored ---------- */
final class SudokuMaker {
    private array $peers = [];
    public function __construct() {
        for ($i = 0; $i < 81; $i++) { $r = intdiv($i, 9); $c = $i % 9; $p = [];
            for ($j = 0; $j < 81; $j++) { $R = intdiv($j, 9); $C = $j % 9; if ($i !== $j && ($r === $R || $c === $C || (intdiv($r, 3) === intdiv($R, 3) && intdiv($c, 3) === intdiv($C, 3)))) $p[] = $j; }
            $this->peers[$i] = $p; }
    }
    /** Counts solutions up to $limit; $first receives the first one. */
    public function solve(array $g, int $limit, ?array &$first = null, bool $shuffle = false): int {
        $row = $col = $box = array_fill(0, 9, 0);
        foreach ($g as $i => $v) if ($v) { $b = 1 << $v; $r = intdiv($i, 9); $c = $i % 9; $x = intdiv($r, 3) * 3 + intdiv($c, 3); if (($row[$r] | $col[$c] | $box[$x]) & $b) return 0; $row[$r] |= $b; $col[$c] |= $b; $box[$x] |= $b; }
        $n = 0;
        $go = function () use (&$go, &$g, &$row, &$col, &$box, &$n, &$first, $limit, $shuffle): void {
            $best = -1; $bm = 0; $bc = 10;
            foreach ($g as $i => $v) if (!$v) { $r = intdiv($i, 9); $c = $i % 9; $m = 1022 & ~($row[$r] | $col[$c] | $box[intdiv($r, 3) * 3 + intdiv($c, 3)]); $k = 0; for ($t = $m; $t; $t &= $t - 1) $k++; if ($k < $bc) { $best = $i; $bm = $m; $bc = $k; if ($k < 2) break; } }
            if ($best < 0) { if (!$n) $first = $g; $n++; return; }
            if (!$bc) return;
            $d = []; for ($v = 1; $v < 10; $v++) if ($bm & (1 << $v)) $d[] = $v; if ($shuffle) shuffle($d);
            $r = intdiv($best, 9); $c = $best % 9; $x = intdiv($r, 3) * 3 + intdiv($c, 3);
            foreach ($d as $v) { $b = 1 << $v; $g[$best] = $v; $row[$r] |= $b; $col[$c] |= $b; $box[$x] |= $b; $go(); $row[$r] &= ~$b; $col[$c] &= ~$b; $box[$x] &= ~$b; $g[$best] = 0; if ($n >= $limit) return; }
        };
        $go(); return $n;
    }
    /** Solvable with single candidates and single places only, so the daily puzzle never needs guessing. */
    private function easyLogic(array $g): bool {
        $left = count(array_filter($g, fn($v) => !$v));
        while ($left) {
            $cand = []; $hit = false;
            foreach ($g as $i => $v) if (!$v) { $u = []; foreach ($this->peers[$i] as $p) $u[$g[$p]] = 1; $cand[$i] = array_values(array_filter(range(1, 9), fn($d) => !isset($u[$d]))); if (count($cand[$i]) === 1) { $g[$i] = $cand[$i][0]; $left--; $hit = true; break; } }
            if ($hit) continue;
            foreach (['r', 'c', 'b'] as $t) for ($k = 0; $k < 9 && !$hit; $k++) { $at = [];
                foreach ($cand as $i => $ds) { $r = intdiv($i, 9); $c = $i % 9; $u = $t === 'r' ? $r : ($t === 'c' ? $c : intdiv($r, 3) * 3 + intdiv($c, 3)); if ($u === $k) foreach ($ds as $d) $at[$d][] = $i; }
                foreach ($at as $d => $is) if (count($is) === 1) { $g[$is[0]] = $d; $left--; $hit = true; break; } }
            if (!$hit) return false;
        }
        return true;
    }
    public function make(int $clues): array {
        $sol = null; $this->solve(array_fill(0, 81, 0), 1, $sol, true);
        $g = $sol; $n = 81; $order = range(0, 40); shuffle($order);
        foreach ($order as $i) { if ($n <= $clues) break; $try = $g; $try[$i] = $try[80 - $i] = 0; if ($this->easyLogic($try)) { $g = $try; $n -= $i === 40 ? 1 : 2; } }
        return [implode('', $g), implode('', $sol)];
    }
}
require_once __DIR__ . '/board.php';
function today(): string { return date('Y-m-d'); }
function daily_puzzle(string $day): array {
    $r = row('SELECT puzzle, solution FROM daily WHERE day = ?', [$day]);
    if (!$r) { [$p, $s] = (new SudokuMaker())->make([36, 34, 33, 32, 31, 30, 34][(int)date('w', strtotime($day))]); q('INSERT IGNORE INTO daily (day, puzzle, solution) VALUES (?, ?, ?)', [$day, $p, $s]); $r = row('SELECT puzzle, solution FROM daily WHERE day = ?', [$day]); }
    return $r;
}

/* ---------- score checks ---------- */
/* base score, seconds with a time bonus, fastest believable time */
const SUDOKU_POINTS = ['easy' => [1000, 900, 25], 'medium' => [2000, 1500, 25], 'hard' => [3500, 2400, 25], 'expert' => [5000, 3600, 25], 'daily' => [2000, 1500, 25], 'beginner' => [600, 600, 20], 'master' => [7000, 5400, 40], 'mini4' => [100, 120, 4], 'mini6' => [300, 300, 10], 'diag' => [3000, 2400, 40], 'jig' => [3000, 2400, 40], 'killer' => [4000, 3600, 50]];
const NONO_POINTS = ['25' => [5000, 9000, 120], '5' => [100, 120, 2], '10' => [500, 900, 10], '15' => [1500, 2700, 30], 'daily' => [500, 900, 15], '20' => [3000, 5400, 60], '30' => [7000, 12600, 180], /* earlier games, kept for their records */ 'color' => [700, 900, 8], 'picture' => [600, 900, 8]];
/* Klondike: 745 for the cards. Spider: 500 and 100 for each run. FreeCell: 10 a card. Pyramid: 280 + 50 + 150 + 5 for each stock card. TriPeaks: one streak of 28, three peaks, unused stock. */
const SOLO_POINTS = ['draw1' => [745, 600, 25], 'draw3' => [745, 600, 25], 'daily' => [745, 600, 25], 'limit' => [745, 600, 25], 'level' => [745, 600, 25], 'spider1' => [1300, 0, 40], 'spider2' => [1300, 0, 45], 'spider4' => [1300, 0, 50], 'freecell' => [520, 600, 15], 'pyramid' => [600, 300, 10], 'tripeaks' => [4935, 0, 12]];
const LEVEL_POINTS = ['minesweeper' => ['easy' => [500, 300, 2], 'medium' => [1500, 900, 6], 'hard' => [3000, 1800, 12], 'beginner' => [200, 150, 1], 'expert' => [6000, 3600, 25], 'master' => [10000, 6000, 45], 'hearts' => [400, 300, 1], 'hex' => [1200, 700, 2], 'wrap' => [1200, 700, 2], 'shape' => [1200, 700, 2], 'double' => [1800, 900, 2], 'trip' => [800, 600, 1], 'daily' => [1000, 600, 3], 'rush' => [6000, 0, 170], 'friends' => [0, 0, 2], 'online' => [0, 0, 3], 'coop' => [0, 0, 1]], 'memory-match' => ['easy' => [300, 120, 5], 'medium' => [700, 240, 8], 'hard' => [1200, 420, 12]],
    'word-search' => ['easy' => [300, 240, 4], 'medium' => [800, 480, 8], 'hard' => [1500, 900, 12]], 'water-sort' => ['easy' => [300, 180, 5], 'medium' => [700, 360, 10], 'hard' => [1200, 600, 15]]];
/** Variants, fastest believable win in seconds, highest possible score for that time. */
function rules(string $game): ?array {
    return match ($game) {
        'solitaire' => ['v' => array_keys(SOLO_POINTS), 'min' => fn($v) => SOLO_POINTS[$v][2], 'max' => fn($v, $s) => SOLO_POINTS[$v][0] + max(0, SOLO_POINTS[$v][1] - $s)],
        'sudoku' => ['v' => array_keys(SUDOKU_POINTS), 'min' => fn($v) => SUDOKU_POINTS[$v][2], 'max' => fn($v, $s) => SUDOKU_POINTS[$v][0] + max(0, SUDOKU_POINTS[$v][1] - $s)],
        'nonogram' => ['v' => array_map('strval', array_keys(NONO_POINTS)), 'min' => fn($v) => NONO_POINTS[$v][2], 'max' => fn($v, $s) => (int)(NONO_POINTS[$v][0] * 1.5) + max(0, NONO_POINTS[$v][1] - $s)],
        '2048' => ['v' => [''], 'min' => fn($v) => 60, 'max' => fn($v, $s) => min(3932156, 400 * ($s + 1)), 'need' => 18432, 'keep' => true],
        'ludo' => ['v' => ['cpu', 'friends', 'quick', 'team', 'online'], 'min' => fn($v) => $v === 'quick' ? 8 : 20, 'max' => fn($v, $s) => 0],
        'chess' => ['v' => ['beginner', 'easy', 'casual', 'medium', 'club', 'hard', 'expert', 'master', 'odds', 'x960', 'xhill', 'xthree', 'xmini', 'cup', 'friend', 'online'], 'min' => fn($v) => 4, 'max' => fn($v, $s) => 0],
        'minesweeper', 'memory-match', 'word-search', 'water-sort' => ['v' => array_keys(LEVEL_POINTS[$game]), 'min' => fn($v) => LEVEL_POINTS[$game][$v][2], 'max' => fn($v, $s) => LEVEL_POINTS[$game][$v][0] + max(0, LEVEL_POINTS[$game][$v][1] - $s)],
        'carrom' => ['v' => ['beginner', 'easy', 'medium', 'hard', 'expert', 'master', 'quick', 'point', 'free', 'cup', 'team', 'friends', 'online', 'five', 'trip', 'shot', 'rush', 'solo'], 'min' => fn($v) => ['trip' => 1, 'shot' => 1, 'five' => 5, 'rush' => 100, 'solo' => 15, 'online' => 1][$v] ?? 8, 'max' => fn($v, $s) => 0],
        'checkers', 'four-in-a-row' => ['v' => ['easy', 'medium', 'hard', 'friends'], 'min' => fn($v) => ['checkers' => 8, 'four-in-a-row' => 3][$game], 'max' => fn($v, $s) => 0],
        'rummy' => ['v' => ['easy', 'medium', 'hard'], 'min' => fn($v) => 2, 'max' => fn($v, $s) => 0],
        'snakes-ladders' => ['v' => ['cpu', 'friends'], 'min' => fn($v) => 4, 'max' => fn($v, $s) => 0],
        'sand-rangoli' => ['v' => ['level', 'daily', 'weekly', 'ten', 'gallery', 'mode'], 'min' => fn($v) => 5, 'max' => fn($v, $s) => 3000000],
        /* this one has no win: only the best score counts */
        'block-puzzle' => ['v' => [''], 'min' => fn($v) => 86401, 'max' => fn($v, $s) => min(5000000, 150 * ($s + 2)), 'keep' => true],
        default => val("SELECT 1 FROM games WHERE slug = ? AND type = 'upload'", [$game]) ? ['v' => [''], 'min' => fn($v) => 0, 'max' => fn($v, $s) => 1000000000, 'keep' => true] : null,
    };
}
function int_in(mixed $v, int $min, int $max): ?int { return is_int($v) && $v >= $min && $v <= $max ? $v : null; }

/** One start/end event from a signed-in player. Returns true when it was accepted. */
function apply_event(int $uid, array $ev): bool {
    $id = $ev['id'] ?? ''; $game = $ev['game'] ?? ''; $v = $ev['variant'] ?? ''; $t = $ev['t'] ?? '';
    if (!is_string($id) || !preg_match('/^[a-z0-9]{16}$/', $id) || !is_string($game) || !is_string($v)) return false;
    $r = rules($game); if (!$r || !in_array($v, $r['v'], true)) return false;
    if ($t === 'start') {
        if (!q('INSERT IGNORE INTO events (user_id, uid) VALUES (?, ?)', [$uid, $id])->rowCount()) return false;
        q('INSERT INTO stats (user_id, game, variant, played) VALUES (?, ?, ?, 1) ON DUPLICATE KEY UPDATE played = played + 1', [$uid, $game, $v]); return true;
    }
    if ($t !== 'end') return false;
    $won = ($ev['won'] ?? false) === true; $sec = int_in($ev['seconds'] ?? null, 0, 86400); $score = int_in($ev['score'] ?? null, 0, 1000000000);
    if ($sec === null || $score === null || $score > $r['max']($v, $sec)) return false;
    if ($won && ($sec < $r['min']($v) || $score < ($r['need'] ?? 0))) return false;
    if ((int)val('SELECT COALESCE(SUM(seconds), 0) FROM events WHERE user_id = ? AND created_at > NOW() - INTERVAL 1 DAY', [$uid]) + $sec > 100000) return false; /* more play time than a day holds */
    if (!q('INSERT IGNORE INTO events (user_id, uid, seconds) VALUES (?, ?, ?)', [$uid, $id, $sec])->rowCount()) return false;
    /* some games keep the best score even when the game is lost */
    $best = $won || !empty($r['keep']) ? $score : 0;
    q('INSERT INTO stats (user_id, game, variant, played, won, best_score, best_time, total_time) VALUES (?, ?, ?, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE won = won + VALUES(won), played = GREATEST(played, won), best_score = GREATEST(best_score, VALUES(best_score)),
       best_time = IF(VALUES(best_time) = 0, best_time, IF(best_time = 0, VALUES(best_time), LEAST(best_time, VALUES(best_time)))), total_time = total_time + VALUES(total_time)',
      [$uid, $game, $v, (int)$won, $best, $won ? $sec : 0, $sec]);
    if ($game === 'nonogram') { /* only a checked puzzle counts for the boards, and only the first time it is solved */
        require_once APP . '/lib/nonogram.php'; if (nono_ready()) { if (!$won || !($best = nono_solve($uid, $v, $ev['proof'] ?? null, $score, $sec))) return true; }
    }
    if ($game !== 'sand-rangoli') week_result($uid, $game, $v, $won, $best, $sec); /* its board only takes games that lib/sand.php has replayed */
    return true;
}
/** Adds progress made before signing in. Impossible rows are skipped. */
function merge_stats(int $uid, array $all): void {
    foreach (array_slice($all, 0, 60, true) as $game => $vs) {
        $game = (string)$game; if (!is_array($vs) || !($r = rules($game))) continue;
        foreach ($vs as $v => $s) {
            $v = (string)$v; if (!is_array($s) || !in_array($v, $r['v'], true)) continue;
            $p = int_in($s['played'] ?? null, 0, 20000); $w = int_in($s['won'] ?? null, 0, 20000); $t = int_in($s['time'] ?? null, 0, 20000000); $bt = int_in($s['bestTime'] ?? null, 0, 86400); $bs = int_in($s['bestScore'] ?? null, 0, 1000000000);
            if ($p === null || $w === null || $t === null || $bt === null || $bs === null || $w > $p || $t < $w * $r['min']($v)) continue;
            if ($w && ($bt < $r['min']($v) || $bt > $t)) continue;
            if (!$w) $bt = 0;
            if ($bs > $r['max']($v, in_array($game, ['2048', 'block-puzzle'], true) ? $t : max($bt, $r['min']($v)))) continue;
            q('INSERT INTO stats (user_id, game, variant, played, won, best_score, best_time, total_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
               ON DUPLICATE KEY UPDATE played = played + VALUES(played), won = won + VALUES(won), best_score = GREATEST(best_score, VALUES(best_score)),
               best_time = IF(VALUES(best_time) = 0, best_time, IF(best_time = 0, VALUES(best_time), LEAST(best_time, VALUES(best_time)))), total_time = total_time + VALUES(total_time)', [$uid, $game, $v, $p, $w, $bs, $bt, $t]);
        }
    }
}
function put_save(int $uid, string $game, mixed $data, mixed $at): bool {
    if (!rules($game === 'daily' ? 'sudoku' : preg_replace('/^daily-(nonogram|solitaire)$/', '$1', $game)) || !is_int($at) || $at < 1) return false;
    $j = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); if ($j === false || strlen($j) > ($game === 'sand-rangoli' ? 600000 : 200000)) return false;
    $at = min($at, (int)(microtime(true) * 1000));
    if ($game === 'nonogram') { if (!is_array($data['s'] ?? null)) return true; require_once APP . '/lib/nonogram.php'; $data = nono_join($uid, $data, $at); $j = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); }
    if ($game === 'sand-rangoli') { if (!is_array($data['s'] ?? null)) return true; require_once APP . '/lib/sand.php'; $data = sand_join($uid, $data, $at); $j = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); }
    q('INSERT INTO saves (user_id, game, data, saved_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE data = IF(VALUES(saved_at) >= saved_at, VALUES(data), data), saved_at = GREATEST(saved_at, VALUES(saved_at))', [$uid, $game, $j, $at]);
    return true;
}
function put_daily(int $uid, mixed $day, mixed $grid, mixed $sec, mixed $hints = 0): bool {
    if (!is_string($day) || !preg_match('/^\d{4}-\d\d-\d\d$/', $day) || $day > today() || !is_string($grid) || int_in($sec, 25, 86400) === null) return false;
    $sol = val('SELECT solution FROM daily WHERE day = ?', [$day]);
    if (!$sol || !hash_equals($sol, $grid)) return false;
    q('INSERT IGNORE INTO daily_done (user_id, day, seconds) VALUES (?, ?, ?)', [$uid, $day, $sec]); put_result($uid, 'sudoku', $day, $grid, $sec, $hints); return true;
}
/** Everything the browser needs to show an account. */
function account_data(int $uid): array {
    $st = []; foreach (rows('SELECT * FROM stats WHERE user_id = ?', [$uid]) as $r) $st[$r['game']][$r['variant']] = ['played' => (int)$r['played'], 'won' => (int)$r['won'], 'bestScore' => (int)$r['best_score'], 'bestTime' => (int)$r['best_time'], 'time' => (int)$r['total_time']];
    $sv = []; foreach (rows('SELECT game, data, saved_at FROM saves WHERE user_id = ?', [$uid]) as $r) $sv[$r['game']] = ['at' => (int)$r['saved_at'], 'data' => json_decode($r['data'], true)];
    $dd = []; foreach (rows('SELECT day, seconds FROM daily_done WHERE user_id = ? ORDER BY day', [$uid]) as $r) $dd[$r['day']] = ['s' => (int)$r['seconds']];
    $dm = []; if (board_ready()) foreach (rows("SELECT day, kind, seconds FROM daily_results WHERE user_id = ? AND kind <> 'sudoku' ORDER BY day", [$uid]) as $r) $dm[$r['kind']][$r['day']] = ['s' => (int)$r['seconds']];
    return ['stats' => $st ?: new stdClass, 'saves' => $sv ?: new stdClass, 'daily' => $dd ?: new stdClass, 'dailies' => $dm ?: new stdClass, 'more' => board_ready()];
}
