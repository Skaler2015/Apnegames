<?php defined('APNE') || exit;
/* Chess rooms: two people play on their own devices, with a clock or with days for each move.
   The server knows the rules, so it checks every move, keeps the time and decides the result. No account and no chat. */
const CHESS_CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CHESS_ROOMS = 200, CHESS_SLOW = 3000, CHESS_PLIES = 600;
function chess_ready(): bool { return setting('chess_online') === '1'; }

/* The same rules as gamefiles/chess/engine.js. Board: a8 = 0, h1 = 119; pieces 1 pawn 2 knight 3 bishop 4 rook 5 queen 6 king, black negative. */
final class ChessBoard {
    public array $b; public int $t = 1; public array $k = [0, 0]; public array $n = [0, 0]; private int $c = 0; private array $rk = [-1, -1, -1, -1]; private int $e = -1; private int $h = 0; private int $top = 0; private array $keys = [];
    private const KN = [-33, -31, -18, -14, 14, 18, 31, 33], DI = [-17, -15, 15, 17], ST = [-16, -1, 1, 16], AL = [-17, -15, 15, 17, -16, -1, 1, 16], L = ' pnbrqk';
    public function __construct(private string $v = 'std', int $n = 0) {
        $this->b = array_fill(0, 128, 0); if ($v === 'mini') { $this->top = 3; $rows = [3 => 'rnbqk', 4 => 'ppppp', 6 => 'PPPPP', 7 => 'RNBQK']; } else { $r = $v === '960' ? self::row($n) : 'RNBQKBNR'; $rows = [0 => strtolower($r), 1 => 'pppppppp', 6 => 'PPPPPPPP', 7 => $r]; }
        foreach ($rows as $y => $row) foreach (str_split($row) as $x => $p) { $q = $y * 16 + $x; $this->b[$q] = (int)strpos(self::L, strtolower($p)) * (ctype_upper($p) ? 1 : -1); if (strtolower($p) === 'k') $this->k[ctype_upper($p) ? 0 : 1] = $q; }
        if ($v !== 'mini') foreach ([0, 1, 2, 3] as $j) { $o = $j < 2 ? 112 : 0; for ($x = $j & 1 ? 0 : 7; $x !== ($this->k[$j >> 1] & 7); $x += $j & 1 ? 1 : -1) if (abs($this->b[$o + $x]) === 4) { $this->rk[$j] = $o + $x; $this->c |= 1 << $j; break; } } $this->keys[] = $this->key();
    }
    public static function row(int $n): string {
        $r = array_fill(0, 8, ''); $put = function (int $k, string $p) use (&$r) { for ($i = 0; $i < 8; $i++) if ($r[$i] === '' && !$k--) { $r[$i] = $p; return; } };
        $r[$n % 4 * 2 + 1] = 'B'; $n >>= 2; $r[$n % 4 * 2] = 'B'; $n >>= 2; $put($n % 6, 'Q'); [$a, $b] = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]][intdiv($n, 6)]; $put($a, 'N'); $put($b - 1, 'N'); $put(0, 'R'); $put(0, 'K'); $put(0, 'R'); return implode('', $r);
    }
    private function out(int $q): bool { return $q < 0 || ($q & 136) !== 0 || $this->top && ($q < 48 || ($q & 7) > 4); }
    public function attacked(int $s, int $by): bool {
        foreach ($by > 0 ? [15, 17] : [-15, -17] as $d) if (!$this->out($s + $d) && $this->b[$s + $d] === $by) return true;
        foreach (self::KN as $d) if (!$this->out($s + $d) && $this->b[$s + $d] === 2 * $by) return true;
        foreach (self::AL as $i => $d) for ($x = $s + $d, $n = 1; !$this->out($x); $x += $d, $n++) if ($this->b[$x]) { $p = $this->b[$x] * $by; if ($p === 5 || $p === ($i < 4 ? 3 : 4) || $n === 1 && $p === 6) return true; break; }
        return false;
    }
    public function check(): bool { return $this->attacked($this->k[$this->t > 0 ? 0 : 1], -$this->t); }
    private function pseudo(): array {
        $b = $this->b; $t = $this->t; $o = []; $add = function (int $f, int $to, int $s = 0, int $q = 0) use (&$o, $b) { $o[] = ['f' => $f, 't' => $to, 'q' => $q, 's' => $s]; };
        for ($f = 0; $f < 120; $f++) {
            if ($f & 136) { $f += 7; continue; } $v = $b[$f] * $t; if ($v <= 0) continue;
            if ($v === 1) {
                $d = -16 * $t; $last = ($f + $d) >> 4 === ($t > 0 ? $this->top : 7); $pawn = function (int $to) use ($add, $f, $last, $t) { if ($last) foreach ([5, 4, 3, 2] as $q) $add($f, $to, 0, $q * $t); else $add($f, $to); };
                if (!$this->out($f + $d) && !$b[$f + $d]) { $pawn($f + $d); if (!$this->top && $f >> 4 === ($t > 0 ? 6 : 1) && !$b[$f + 2 * $d]) $add($f, $f + 2 * $d, 1); }
                foreach ([$d - 1, $d + 1] as $s) { $x = $f + $s; if ($this->out($x)) continue; if ($b[$x] * $t < 0) $pawn($x); elseif ($x === $this->e) $add($f, $x, 2); }
            } elseif ($v === 2 || $v === 6) {
                foreach ($v === 2 ? self::KN : self::AL as $d) if (!$this->out($f + $d) && $b[$f + $d] * $t <= 0) $add($f, $f + $d);
                if ($v === 6 && !$this->attacked($f, -$t)) foreach ([0, 1] as $j) { $i = ($t > 0 ? 0 : 2) + $j; if ($this->c & 1 << $i) $this->castle($f, $this->rk[$i], $j, $o); }
            } else foreach ($v === 3 ? self::DI : ($v === 4 ? self::ST : self::AL) as $d) for ($x = $f + $d; !$this->out($x); $x += $d) { if ($b[$x] * $t <= 0) $add($f, $x); if ($b[$x]) break; }
        }
        return $o;
    }
    private function castle(int $f, int $r, int $j, array &$o): void {
        $y = $f & 112; $kt = $y + ($j ? 2 : 6); $rt = $y + ($j ? 3 : 5); for ($q = min($f, $r, $kt, $rt); $q <= max($f, $r, $kt, $rt); $q++) if ($q !== $f && $q !== $r && $this->b[$q]) return;
        for ($q = min($f, $kt); $q <= max($f, $kt); $q++) if ($q !== $f && $this->attacked($q, -$this->t)) return; $o[] = ['f' => $f, 't' => $this->v === '960' ? $r : $kt, 'q' => 0, 's' => 3, 'kt' => $kt, 'r' => $r, 'rt' => $rt];
    }
    /** The board after a move, or null when it leaves the own king in check */
    private function after(array $m): ?self {
        $g = clone $this; $t = $this->t; $p = $this->b[$m['f']]; $x = $m['s'] === 3 ? 0 : $this->b[$m['t']]; $g->b[$m['f']] = 0;
        if ($m['s'] === 3) { $g->b[$m['r']] = 0; $g->b[$m['kt']] = 6 * $t; $g->b[$m['rt']] = 4 * $t; $g->k[$t > 0 ? 0 : 1] = $m['kt']; } else { $g->b[$m['t']] = $m['q'] ?: $p; if ($m['s'] === 2) $g->b[$m['t'] + 16 * $t] = 0; if ($p === 6 * $t) $g->k[$t > 0 ? 0 : 1] = $m['t']; }
        $g->e = $m['s'] === 1 ? intdiv($m['f'] + $m['t'], 2) : -1; $g->h = $x || abs($p) === 1 ? 0 : $this->h + 1; foreach ([$m['f'], $m['t']] as $q) { foreach ($this->rk as $j => $r) if ($r === $q) $g->c &= ~(1 << $j); if ($this->v !== 'mini') foreach ([0, 1] as $s) if ($this->k[$s] === $q) $g->c &= $s ? ~12 : ~3; }
        $g->t = -$t; if ($g->attacked($g->k[$t > 0 ? 0 : 1], -$t)) return null; if ($this->v === 'three' && $g->check()) $g->n[$t > 0 ? 0 : 1]++; return $g;
    }
    private function key(): string { $e = '-'; if ($this->e >= 0) foreach ($this->pseudo() as $m) if ($m['s'] === 2 && $this->after($m)) $e = (string)$this->e; return implode(',', $this->b) . "|$this->t|$this->c|$e|" . implode('+', $this->n); }
    private static function name(int $q): string { return 'abcdefgh'[$q & 7] . (8 - ($q >> 4)); }
    /** Plays a move such as e2e4 or e7e8q; null when the rules do not allow it */
    public function play(string $code): ?self { foreach ($this->pseudo() as $m) if (self::name($m['f']) . self::name($m['t']) . ($m['q'] ? self::L[abs($m['q'])] : '') === $code) { $g = $this->after($m); if ($g) $g->keys[] = $g->key(); return $g; } return null; }
    private function thin(): bool { if ($this->v === 'hill') return false; $w = []; foreach ($this->b as $q => $p) { $v = abs($p); if (!$v || $v === 6) continue; if ($v === 1 || $v > 3 || $this->v === 'three') return false; $w[] = [$v, ($q >> 4) + $q & 1]; } return count($w) < 2 || !array_filter($w, fn($x) => $x[0] !== 3 || $x[1] !== $w[0][1]); }
    /** Can this side still win when the other one runs out of time? */
    public function armed(int $s): bool { $n = 0; foreach ($this->b as $p) { $v = $p * $s; if ($v === 1 || $v === 4 || $v === 5) return true; if ($v === 2 || $v === 3) $n++; } return $n > 1 || $this->v === 'hill' || $this->v === 'three' && $n > 0; }
    /** [reason, winner] or null while the game goes on */
    public function result(): ?array {
        $any = false; foreach ($this->pseudo() as $m) if ($this->after($m)) { $any = true; break; } if (!$any && $this->check()) return ['mate', -$this->t];
        if ($this->v === 'hill' && in_array($this->k[$this->t > 0 ? 1 : 0], [51, 52, 67, 68], true)) return ['hill', -$this->t]; if ($this->v === 'three' && $this->n[$this->t > 0 ? 1 : 0] > 2) return ['three', -$this->t];
        if (!$any) return ['stalemate', 0]; if ($this->thin()) return ['material', 0]; if ($this->h >= 100) return ['fifty', 0]; return count(array_keys($this->keys, end($this->keys), true)) > 2 ? ['repeat', 0] : null;
    }
    public static function from(string $v, int $n, string $moves): ?self { $g = new self($v, $n); foreach ($moves === '' ? [] : explode(' ', $moves) as $c) if (!($g = $g->play($c))) return null; return $g; }
}

function chess_name(mixed $n, int $k): string { $n = is_string($n) ? trim(mb_substr((string)preg_replace(['/[^\p{L}\p{M}\p{N} .\'-]/u', '/\s+/u'], ['', ' '], mb_scrub($n)), 0, 12)) : ''; return $n !== '' ? $n : 'Player ' . ($k + 1); }
function chess_now(): int { return (int)floor(microtime(true) * 1000); }
function chess_out(string $code, int $ver, array $s, int $me): never { foreach ($s['pl'] as &$p) unset($p['key']); unset($p); json_out(['ok' => true, 'code' => $code, 'ver' => $ver, 'me' => $me, 'now' => chess_now(), 'room' => $s]); }
function chess_begin(array &$s): void { $s['stage'] = 'play'; $s['round']++; $s['mv'] = ''; $s['res'] = null; $s['dr'] = $s['again'] = 0; $s['n'] = $s['v'] === '960' ? random_int(0, 959) : 0; $s['ck'] = [$s['base'] * 60000, $s['base'] * 60000]; $s['at'] = chess_now(); $s['t0'] = time(); }
function chess_end(array &$s, string $why, int $w): void { $s['stage'] = 'over'; $s['res'] = [$why, $w]; $s['dr'] = 0; $s['secs'] = max(0, min(86400, time() - $s['t0'])); }
/** Ends the game when the side to move has no time left */
function chess_late(array &$s): bool {
    if ($s['stage'] !== 'play' || !$s['base'] && !$s['days']) return false; $n = $s['mv'] === '' ? 0 : substr_count($s['mv'], ' ') + 1; $t = $n % 2 ? -1 : 1; $gone = chess_now() - $s['at'];
    if ($s['days'] ? $gone < $s['days'] * 86400000 : $n < 2 || $gone < $s['ck'][$t > 0 ? 0 : 1]) return false; $g = ChessBoard::from($s['v'], $s['n'], $s['mv']); if (!$s['days']) $s['ck'][$t > 0 ? 0 : 1] = 0;
    $ok = !$g || $g->armed(-$t); chess_end($s, $ok ? 'flag' : 'flagdraw', $ok ? -$t : 0); return true;
}
function chess_api(array $in): never {
    if (!chess_ready()) json_out(['ok' => false, 'error' => 'Online games are not open right now.'], 503);
    $do = $in['do'] ?? ''; $key = is_string($in['key'] ?? null) && preg_match('/^[a-f0-9]{32}$/', $in['key']) ? $in['key'] : ''; $hash = $key !== '' ? hash('sha256', $key) : '';
    $new = function (int $k, int $side) use ($in): array { $key = bin2hex(random_bytes(16)); return [$key, ['name' => chess_name($in['name'] ?? '', $k), 'key' => hash('sha256', $key), 's' => $side, 'gone' => false]]; };
    if ($do === 'make') {
        if (!allow('chess-make:' . ip(), 20, 3600)) json_out(['ok' => false, 'error' => 'You have opened many rooms. Please try again in an hour.'], 429);
        q('DELETE FROM chess_rooms WHERE slow = 0 AND updated_at < NOW() - INTERVAL 1 DAY'); q('DELETE FROM chess_rooms WHERE updated_at < NOW() - INTERVAL 10 DAY');
        $v = in_array($in['v'] ?? '', ['std', '960', 'hill', 'three', 'mini'], true) ? $in['v'] : 'std'; $pace = [$in['base'] ?? 0, $in['inc'] ?? 0, $in['days'] ?? 0]; if (!in_array($pace, [[0, 0, 0], [5, 3, 0], [10, 5, 0], [15, 10, 0], [0, 0, 1], [0, 0, 2], [0, 0, 3]], true)) json_out(['ok' => false, 'error' => 'Please choose the time again.'], 400);
        $slow = $pace[2] > 0; if ($slow ? (int)val('SELECT COUNT(*) FROM chess_rooms WHERE slow = 1') >= CHESS_SLOW : (int)val('SELECT COUNT(*) FROM chess_rooms WHERE slow = 0 AND updated_at > NOW() - INTERVAL 10 MINUTE') >= CHESS_ROOMS) json_out(['ok' => false, 'error' => 'All rooms are in use at the moment. Please try again later.'], 503);
        $side = match ($in['side'] ?? 'r') { 'w' => 1, 'b' => -1, default => random_int(0, 1) ? 1 : -1 }; [$key, $p] = $new(0, $side); $s = ['stage' => 'lobby', 'v' => $v, 'n' => 0, 'base' => $pace[0], 'inc' => $pace[1], 'days' => $pace[2], 'round' => 0, 'mv' => '', 'ck' => [0, 0], 'at' => 0, 't0' => 0, 'secs' => 0, 'res' => null, 'dr' => 0, 'again' => 0, 'pl' => [$p]];
        for ($try = 0; $try < 6; $try++) { $code = ''; for ($i = 0; $i < 6; $i++) $code .= CHESS_CODE[random_int(0, 31)]; if (q('INSERT IGNORE INTO chess_rooms (code, slow, state) VALUES (?, ?, ?)', [$code, (int)$slow, json_encode($s, JSON_UNESCAPED_UNICODE)])->rowCount()) json_out(['ok' => true, 'code' => $code, 'key' => $key]); }
        json_out(['ok' => false, 'error' => 'Please try again.'], 503);
    }
    $code = is_string($in['code'] ?? null) ? strtoupper(trim($in['code'])) : ''; $gone = fn() => json_out(['ok' => false, 'error' => 'This room does not exist any more.', 'code' => 'none'], 404); if (!preg_match('/^[A-HJ-NP-Z2-9]{6}$/', $code)) json_out(['ok' => false, 'error' => 'A room code has 6 letters and numbers.', 'code' => 'none'], 404);
    if ($do === 'join' && !allow('chess-join:' . ip(), 40, 900)) json_out(['ok' => false, 'error' => 'Too many tries. Please wait a few minutes.'], 429);
    $seat = function (array $s) use ($hash): ?int { if ($hash !== '') foreach ($s['pl'] as $k => $p) if (!$p['gone'] && hash_equals($p['key'], $hash)) return $k; return null; };
    if ($do === 'get') { /* asked every two seconds, so nothing is locked unless the time is up */
        $x = row('SELECT ver, state FROM chess_rooms WHERE code = ?', [$code]); if (!$x) $gone(); $s = json_decode($x['state'], true); $me = $seat($s); if ($me === null) $gone();
        if (!chess_late($s)) { if ((int)$x['ver'] === ($in['ver'] ?? -1)) json_out(['ok' => true, 'ver' => (int)$x['ver'], 'now' => chess_now()]); chess_out($code, (int)$x['ver'], $s, $me); }
    }
    db()->beginTransaction(); $x = row('SELECT ver, state FROM chess_rooms WHERE code = ? FOR UPDATE', [$code]); if (!$x) { db()->rollBack(); $gone(); } $s = json_decode($x['state'], true); $ver = (int)$x['ver']; $me = $seat($s);
    $fail = function (string $m) { db()->rollBack(); json_out(['ok' => false, 'error' => $m], 409); };
    $save = function (array $s) use ($code) { q('UPDATE chess_rooms SET state = ?, ver = ver + 1, updated_at = NOW() WHERE code = ?', [json_encode($s, JSON_UNESCAPED_UNICODE), $code]); db()->commit(); };
    if ($do === 'join') {
        if ($me !== null) { db()->rollBack(); json_out(['ok' => true, 'code' => $code, 'key' => $key]); }
        if ($s['stage'] !== 'lobby' || count($s['pl']) > 1) $fail('Two people are already playing in this room.'); [$key, $p] = $new(1, -$s['pl'][0]['s']); $s['pl'][] = $p; chess_begin($s); $save($s); json_out(['ok' => true, 'code' => $code, 'key' => $key]);
    }
    if ($me === null) { db()->rollBack(); $gone(); } $my = $s['pl'][$me]['s'];
    if (chess_late($s)) { $save($s); chess_out($code, $ver + 1, $s, $me); } if ($do === 'get') { db()->rollBack(); chess_out($code, $ver, $s, $me); }
    if ($do === 'leave') {
        if ($s['stage'] === 'play') chess_end($s, 'gone', -$my); $s['pl'][$me]['gone'] = true;
        if (!array_filter($s['pl'], fn($p) => !$p['gone'])) { q('DELETE FROM chess_rooms WHERE code = ?', [$code]); db()->commit(); } else $save($s); json_out(['ok' => true]);
    }
    if ($do === 'again') {
        if ($s['stage'] !== 'over') $fail('The game is still running.'); if (count($s['pl']) < 2 || $s['pl'][1 - $me]['gone']) $fail('The other player has left this room.');
        if ($s['again'] === -$my) { foreach ($s['pl'] as &$p) $p['s'] = -$p['s']; unset($p); chess_begin($s); } else $s['again'] = $my; $save($s); chess_out($code, $ver + 1, $s, $me);
    }
    if ($s['stage'] !== 'play') { db()->rollBack(); chess_out($code, $ver, $s, $me); }
    if ($do === 'resign') { chess_end($s, 'resign', -$my); $save($s); chess_out($code, $ver + 1, $s, $me); }
    if ($do === 'draw') { if ($s['dr'] === -$my) chess_end($s, 'agreed', 0); else $s['dr'] = $my; $save($s); chess_out($code, $ver + 1, $s, $me); }
    if ($do === 'nodraw') { if ($s['dr'] === -$my) $s['dr'] = 0; $save($s); chess_out($code, $ver + 1, $s, $me); }
    if ($do === 'move') {
        $l = $s['mv'] === '' ? [] : explode(' ', $s['mv']); $n = count($l); $m = $in['m'] ?? ''; if (($in['round'] ?? 0) !== $s['round'] || !is_string($m)) $fail('This move cannot be used.'); if (($in['n'] ?? -1) === $n - 1 && $l[$n - 1] === $m) { db()->rollBack(); chess_out($code, $ver, $s, $me); } /* sent twice */
        $t = $n % 2 ? -1 : 1; if (($in['n'] ?? -1) !== $n || $t !== $my) $fail('It is not your turn.'); $g = ChessBoard::from($s['v'], $s['n'], $s['mv']); $g = $g && preg_match('/^[a-h][1-8][a-h][1-8][qrbn]?$/', $m) ? $g->play($m) : null; if (!$g) $fail('This move is not allowed.');
        $now = chess_now(); if ($s['base'] && $n > 1) { $i = $t > 0 ? 0 : 1; $s['ck'][$i] = max(0, $s['ck'][$i] - ($now - $s['at'])) + $s['inc'] * 1000; } $s['at'] = $now; $s['mv'] = $s['mv'] === '' ? $m : $s['mv'] . ' ' . $m; if ($s['dr'] === -$my) $s['dr'] = 0;
        if ($r = $g->result()) chess_end($s, $r[0], $r[1]); elseif ($n + 1 >= CHESS_PLIES) chess_end($s, 'fifty', 0); $save($s); chess_out($code, $ver + 1, $s, $me);
    }
    $fail('Please try again.');
}
