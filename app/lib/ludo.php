<?php
declare(strict_types=1);
defined('APNE') || exit;
/* Ludo with friends on other phones. A room is private: only people with its code can join. The server rolls the die and checks every move.
   There is no chat. A room is deleted one day after its last move. The rules are the same as in gamefiles/ludo/engine.js. */

const LUDO_START = [0, 13, 26, 39]; const LUDO_SAFE = [0, 8, 13, 21, 26, 34, 39, 47]; const LUDO_SEATS = [2 => [3, 1], 3 => [3, 0, 1], 4 => [3, 0, 1, 2]];
const LUDO_NAMES = ['Red', 'Green', 'Yellow', 'Blue']; const LUDO_CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LUDO_ROOMS = 40;   /* rooms that may be in play at one time, so that the site stays fast on shared hosting */
const LUDO_WAIT = 45;    /* seconds for one step before the computer plays it */
function ludo_ready(): bool { return setting('ludo_online') === '1'; }

final class Ludo {
    public static function sq(int $c, int $p): int { return $p === 99 ? (LUDO_START[$c] + 51) % 52 : ($p >= 0 && $p <= 50 ? (LUDO_START[$c] + $p) % 52 : -1); }
    public static function setup(array $seats, array $r, int $turn = 3): array {
        $pl = []; for ($c = 0; $c < 4; $c++) $pl[] = ($seats[$c] ?? []) + ['on' => !empty($seats[$c]), 'cpu' => false, 't' => array_fill(0, $r['n'], -1), 'rank' => 0, 'cut' => 0, 'lost' => 0, 'last' => 0];
        while (!$pl[$turn]['on']) $turn = ($turn + 1) % 4;
        return ['r' => $r, 'pl' => $pl, 'turn' => $turn, 'die' => 0, 'phase' => 'roll', 'six' => 0, 'rolls' => 0, 'over' => false, 'log' => ''];
    }
    public static function foe(array $s, int $a, int $b): bool { return $a !== $b && !($s['r']['team'] && ($a + 2) % 4 === $b); }
    public static function hand(array $s): int { return $s['r']['team'] && $s['pl'][$s['turn']]['rank'] ? ($s['turn'] + 2) % 4 : $s['turn']; }
    private static function wall(array $s, int $c, int $p): bool {
        $k = self::sq($c, $p); if ($k < 0) return false;
        foreach ($s['pl'] as $oc => $o) if ($o['on'] && self::foe($s, $c, $oc) && count(array_filter($o['t'], fn($q) => self::sq($oc, $q) === $k)) > 1) return true;
        return false;
    }
    public static function target(array $s, int $c, int $p, int $d): ?int {
        $r = $s['r']; if ($p === 56) return null; if ($p < 0) return ($d === 6 || $r['one'] && $d === 1) && !($r['wall'] && self::wall($s, $c, 0)) ? 0 : null;
        $free = !$r['cut'] || $s['pl'][$c]['cut'] > 0;
        for ($k = 0; $k < $d; $k++) { if ($p === 56) return null; $p = $p === 99 ? 0 : ($p === 50 ? ($free ? 51 : 99) : $p + 1); if ($r['wall'] && self::wall($s, $c, $p)) return null; }
        return $p;
    }
    public static function moves(array $s): array { $c = self::hand($s); return array_keys(array_filter($s['pl'][$c]['t'], fn($p) => self::target($s, $c, $p, $s['die']) !== null)); }
    public static function victims(array $s, int $c, int $q): array {
        $k = self::sq($c, $q); $v = []; if ($k < 0 || in_array($k, LUDO_SAFE, true)) return $v;
        foreach ($s['pl'] as $oc => $o) if ($o['on'] && self::foe($s, $c, $oc)) { $at = array_keys(array_filter($o['t'], fn($p) => self::sq($oc, $p) === $k)); if (count($at) === 1) $v[] = [$oc, $at[0]]; }
        return $v;
    }
    private static function next(array &$s): void { $s['six'] = 0; $s['die'] = 0; $s['phase'] = 'roll'; do $s['turn'] = ($s['turn'] + 1) % 4; while (!$s['pl'][$s['turn']]['on'] || $s['pl'][$s['turn']]['rank'] && !$s['r']['team']); }
    public static function roll(array &$s, int $d): void {
        $s['log'] .= $d; $s['die'] = $d; $s['rolls']++; $s['pl'][$s['turn']]['last'] = $d; $s['six'] = $d === 6 ? $s['six'] + 1 : 0;
        if (!($s['six'] === 3 && $s['r']['three']) && self::moves($s)) $s['phase'] = 'move'; else self::next($s);
    }
    public static function play(array &$s, int $i): void {
        $c = self::hand($s); $to = self::target($s, $c, $s['pl'][$c]['t'][$i], $s['die']); $hit = self::victims($s, $c, $to); $six = $s['die'] === 6; $s['log'] .= 'abcd'[$i]; $s['pl'][$c]['t'][$i] = $to;
        foreach ($hit as [$o, $k]) { $s['pl'][$o]['t'][$k] = -1; $s['pl'][$o]['lost']++; $s['pl'][$c]['cut']++; }
        $me = $s['pl'][$c]; $done = $to === 56 && !$me['rank'] && count(array_filter($me['t'], fn($p) => $p === 56)) >= $s['r']['need'];
        if ($done) {
            $s['pl'][$c]['rank'] = 1 + count(array_filter($s['pl'], fn($p) => $p['rank'])); $left = array_filter($s['pl'], fn($p) => $p['on'] && !$p['rank']);
            $s['over'] = $s['r']['team'] ? (bool)$s['pl'][($c + 2) % 4]['rank'] : count($left) < 2 || $s['r']['need'] < $s['r']['n'] || (array_filter($s['pl'], fn($p) => $p['on'] && !$p['cpu']) && !array_filter($left, fn($p) => !$p['cpu']));
        }
        if ($s['over']) return; if (!$done && ($six || $hit || $to === 56)) { $s['phase'] = 'roll'; $s['die'] = 0; } else self::next($s);
    }
    private static function danger(array $s, int $c, int $p): int {
        $k = self::sq($c, $p); if ($k < 0 || in_array($k, LUDO_SAFE, true) || count(array_keys($s['pl'][$c]['t'], $p, true)) > 1) return 0; $n = 0;
        foreach ($s['pl'] as $oc => $o) if ($o['on'] && self::foe($s, $c, $oc)) foreach ($o['t'] as $q) if ($q >= 0 && $q <= 50) { $g = ($k - self::sq($oc, $q) + 52) % 52; if ($g > 0 && $g < 7 && $q + $g <= 50) $n++; }
        return $n;
    }
    /** Plays for an empty seat, or for someone who has been away too long. */
    public static function choose(array $s): int {
        $c = self::hand($s); $best = null;
        foreach (self::moves($s) as $i) {
            $p = $s['pl'][$c]['t'][$i]; $q = self::target($s, $c, $p, $s['die']); $v = ($q === 99 ? 0 : $q) * .25; foreach (self::victims($s, $c, $q) as [$o, $k]) $v += 45 + $s['pl'][$o]['t'][$k];
            if ($q === 56) $v += 40; if ($p < 0) $v += 32; if ($p <= 50 && $q > 50 && $q < 56) $v += 24; if (in_array(self::sq($c, $q), LUDO_SAFE, true)) $v += 14; if ($q <= 50 && in_array($q, $s['pl'][$c]['t'], true)) $v += 10;
            $v += self::danger($s, $c, $p) * (8 + $p * .4); $a = $s; $a['pl'][$c]['t'][$i] = $q; $v -= self::danger($a, $c, $q) * (7 + $q * .4); if (!$best || $v > $best[0]) $best = [$v, $i];
        }
        return $best[1];
    }
}

/* ---------- rooms ---------- */
function ludo_rules(mixed $r): array { $r = is_array($r) ? $r : []; $n = ($r['n'] ?? 4) === 2 ? 2 : 4; $b = fn(string $k, bool $d) => is_bool($r[$k] ?? null) ? $r[$k] : $d; return ['n' => $n, 'need' => $n === 4 && ($r['need'] ?? 4) === 1 ? 1 : $n, 'one' => $b('one', false), 'cut' => $b('cut', false), 'wall' => $b('wall', false), 'three' => $b('three', true), 'team' => $b('team', false)]; }
function ludo_name(mixed $n, int $c): string { $n = is_string($n) ? trim(mb_substr((string)preg_replace(['/[^\p{L}\p{M}\p{N} .\'-]/u', '/\s+/u'], ['', ' '], mb_scrub($n)), 0, 12)) : ''; return $n !== '' ? $n : LUDO_NAMES[$c]; }
function ludo_face(mixed $f): int { return is_int($f) && $f >= 0 && $f < 8 ? $f : 0; }
function ludo_due(array $s): int { if ($s['stage'] !== 'play') return 0; $p = $s['pl'][$s['turn']]; return time() + ($p['cpu'] || !empty($p['away']) ? 1 : LUDO_WAIT); }
function ludo_put(string $code, array $s): int { $s['due'] = ludo_due($s); q('UPDATE ludo_rooms SET state = ?, ver = ver + 1, due = ?, updated_at = NOW() WHERE code = ?', [json_encode($s, JSON_UNESCAPED_UNICODE), $s['due'], $code]); return $s['due']; }
/** What a player may see: everything except the secret keys. */
function ludo_out(string $code, int $ver, array $s, int $me): never {
    foreach ($s['pl'] as &$p) unset($p['key'], $p['slow']); unset($p); $left = max(0, ($s['due'] ?? 0) - time()); unset($s['due']); json_out(['ok' => true, 'code' => $code, 'ver' => $ver, 'me' => $me, 'left' => $left, 'room' => $s]);
}
function ludo_seat(array $s, string $key): ?int { $h = hash('sha256', $key); foreach ($s['pl'] as $c => $p) if (!empty($p['key']) && hash_equals($p['key'], $h)) return $c; return null; }
function ludo_step(array &$s): void { /* one roll and its move by the computer */
    $c = $s['turn']; $p = &$s['pl'][$c]; if (!$p['cpu'] && empty($p['away'])) { $p['slow'] = ($p['slow'] ?? 0) + 1; if ($p['slow'] > 1) $p['away'] = true; } unset($p);
    if ($s['phase'] === 'roll') Ludo::roll($s, random_int(1, 6)); if ($s['phase'] === 'move') Ludo::play($s, Ludo::choose($s)); if ($s['over']) $s['stage'] = 'over';
}
function ludo_begin(array $s): array {
    $seats = []; foreach ($s['pl'] as $c => $p) $seats[$c] = $p['on'] ? array_intersect_key($p, array_flip(['on', 'cpu', 'name', 'face', 'key'])) : null; $n = ($s['round'] ?? 0) + 1;
    $order = LUDO_SEATS[$s['count']]; return Ludo::setup($seats, $s['r'], $order[($n - 1) % count($order)]) + ['stage' => 'play', 'host' => $s['host'], 'count' => $s['count'], 'round' => $n];
}
function ludo_api(array $in): never {
    if (!ludo_ready()) json_out(['ok' => false, 'error' => 'Online rooms are not open right now.'], 503);
    $do = $in['do'] ?? ''; $key = is_string($in['key'] ?? null) && preg_match('/^[a-f0-9]{32}$/', $in['key']) ? $in['key'] : '';
    if ($do === 'make') {
        if (!allow('ludo-make:' . ip(), 20, 3600)) json_out(['ok' => false, 'error' => 'You have opened many rooms. Please try again in an hour.'], 429);
        q('DELETE FROM ludo_rooms WHERE updated_at < NOW() - INTERVAL 1 DAY');
        if ((int)val('SELECT COUNT(*) FROM ludo_rooms WHERE updated_at > NOW() - INTERVAL 3 MINUTE') >= LUDO_ROOMS) json_out(['ok' => false, 'error' => 'All rooms are in use at the moment. Please try again in a few minutes.'], 503);
        $count = in_array($in['count'] ?? 0, [2, 3, 4], true) ? $in['count'] : 2; $r = ludo_rules($in['rules'] ?? []); if ($r['team']) $count = 4; $key = bin2hex(random_bytes(16));
        $s = Ludo::setup([3 => ['on' => true, 'name' => ludo_name($in['name'] ?? '', 3), 'face' => ludo_face($in['face'] ?? 0), 'key' => hash('sha256', $key)]], $r) + ['stage' => 'lobby', 'host' => 3, 'count' => $count, 'round' => 0];
        for ($try = 0; $try < 6; $try++) { $code = ''; for ($i = 0; $i < 6; $i++) $code .= LUDO_CODE[random_int(0, 31)]; if (q('INSERT IGNORE INTO ludo_rooms (code, state) VALUES (?, ?)', [$code, json_encode($s, JSON_UNESCAPED_UNICODE)])->rowCount()) json_out(['ok' => true, 'code' => $code, 'key' => $key, 'ver' => 1, 'me' => 3]); }
        json_out(['ok' => false, 'error' => 'Please try again.'], 503);
    }
    $code = is_string($in['code'] ?? null) ? strtoupper($in['code']) : ''; if (!preg_match('/^[A-HJ-NP-Z2-9]{6}$/', $code)) json_out(['ok' => false, 'error' => 'A room code has 6 letters and numbers.', 'code' => 'none'], 404);
    $gone = fn() => json_out(['ok' => false, 'error' => 'This room does not exist any more.', 'code' => 'none'], 404);
    if ($do === 'join' && !allow('ludo-join:' . ip(), 40, 900)) json_out(['ok' => false, 'error' => 'Too many tries. Please wait a few minutes.'], 429);
    if ($do === 'get') { /* asked often, so the usual answer is one small read */
        if ($key === '') $gone(); $x = row('SELECT ver, due FROM ludo_rooms WHERE code = ?', [$code]); if (!$x) $gone(); $due = (int)$x['due'];
        if ((int)$x['ver'] === ($in['ver'] ?? -1) && (!$due || time() < $due)) json_out(['ok' => true, 'ver' => (int)$x['ver'], 'left' => $due ? max(0, $due - time()) : 0]);
    }
    db()->beginTransaction(); $x = row('SELECT ver, state FROM ludo_rooms WHERE code = ? FOR UPDATE', [$code]); if (!$x) { db()->rollBack(); $gone(); }
    $s = json_decode($x['state'], true); $ver = (int)$x['ver']; $me = $key !== '' ? ludo_seat($s, $key) : null; $fail = function (string $m, int $http = 409) { db()->rollBack(); json_out(['ok' => false, 'error' => $m], $http); };
    $save = function (array $s, int $me) use ($code, $ver) { $s['due'] = ludo_put($code, $s); db()->commit(); ludo_out($code, $ver + 1, $s, $me); };
    if ($do === 'join') {
        if ($me !== null) { db()->rollBack(); $s['due'] = $s['due'] ?? 0; ludo_out($code, $ver, $s, $me); }
        if ($s['stage'] !== 'lobby') $fail('This match has already started.'); $free = array_values(array_filter(LUDO_SEATS[$s['count']], fn($c) => !$s['pl'][$c]['on'])); if (!$free) $fail('This room is full.');
        $c = $free[0]; $key = bin2hex(random_bytes(16)); $face = ludo_face($in['face'] ?? 0); while (array_filter($s['pl'], fn($p) => $p['on'] && $p['face'] === $face)) $face = ($face + 1) % 8;
        $s['pl'][$c] = ['on' => true, 'name' => ludo_name($in['name'] ?? '', $c), 'face' => $face, 'key' => hash('sha256', $key)] + $s['pl'][$c];
        if (count($free) === 1) $s = ludo_begin($s); ludo_put($code, $s); db()->commit(); json_out(['ok' => true, 'code' => $code, 'key' => $key, 'ver' => $ver, 'me' => $c]);
    }
    if ($me === null) { db()->rollBack(); $gone(); }
    if ($do === 'get') { if ($s['stage'] === 'play' && time() >= ($s['due'] ?? PHP_INT_MAX)) { ludo_step($s); $save($s, $me); } db()->rollBack(); ludo_out($code, $ver, $s, $me); }
    if ($do === 'leave') {
        if ($s['stage'] === 'lobby') { if ($me === $s['host']) { q('DELETE FROM ludo_rooms WHERE code = ?', [$code]); db()->commit(); json_out(['ok' => true]); } $s['pl'][$me] = Ludo::setup([3 => ['on' => true]], $s['r'])['pl'][0]; }
        else { $s['pl'][$me]['cpu'] = true; unset($s['pl'][$me]['key']); }
        if (!array_filter($s['pl'], fn($p) => !empty($p['key']))) q('DELETE FROM ludo_rooms WHERE code = ?', [$code]); else ludo_put($code, $s); db()->commit(); json_out(['ok' => true]);
    }
    if ($do === 'start') { if ($s['stage'] !== 'lobby' || $me !== $s['host']) $fail('Only the person who opened the room can start.'); foreach (LUDO_SEATS[$s['count']] as $c) if (!$s['pl'][$c]['on']) $s['pl'][$c] = ['on' => true, 'cpu' => true, 'name' => ['Sher', 'Kachhua', 'Bijli', 'Gyani'][$c], 'face' => 8 + $c] + $s['pl'][$c]; $save(ludo_begin($s), $me); }
    if ($do === 'again') { if ($s['stage'] !== 'over') $fail('The match is still running.'); $save(ludo_begin($s), $me); }
    if ($do === 'back') { $s['pl'][$me]['away'] = false; $s['pl'][$me]['slow'] = 0; $save($s, $me); }
    if ($s['stage'] !== 'play' || $s['turn'] !== $me) $fail('It is not your turn.'); $s['pl'][$me]['slow'] = 0; $s['pl'][$me]['away'] = false;
    if ($do === 'roll') { if ($s['phase'] !== 'roll') $fail('Choose a token first.'); Ludo::roll($s, random_int(1, 6)); $save($s, $me); }
    if ($do === 'move') { $i = $in['i'] ?? null; if ($s['phase'] !== 'move' || !is_int($i) || !in_array($i, Ludo::moves($s), true)) $fail('That token cannot move.'); Ludo::play($s, $i); if ($s['over']) $s['stage'] = 'over'; $save($s, $me); }
    $fail('Bad request', 400);
}
