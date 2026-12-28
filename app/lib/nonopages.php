<?php
/* Shared by /games/nonogram, its pages and the sitemap: the list of pages, their links and the drawing of a puzzle. */
declare(strict_types=1);
defined('APNE') || exit;

function nono_pages(): array { static $p = null; return $p ??= require APP . '/data/nonogram_pages.php'; }
/** Address of a button: a page of the site, or a place inside the game. */
function nono_go(string $to): string { return $to[0] === '/' ? $to : "/games/nonogram#go=$to"; }
function nono_links(string $here, string $lang = 'en'): string {
    $h = '<section class="npages"><div class="sec"><h2>' . ($lang === 'hi' ? 'नॉनोग्राम के और पेज' : 'More Nonograms') . '</h2></div><div class="ngrid"' . ($lang === 'hi' ? ' lang="en"' : '') . '>'; if ($here !== '') $h .= '<a href="/games/nonogram"><b>All levels</b><span>The game with every size</span></a>';
    foreach (nono_pages() as $k => $x) if ($k !== $here) $h .= '<a href="/games/nonogram/' . $k . '"><b>' . e($x['name']) . '</b><span>' . e($x['card']) . '</span></a>';
    return $h . ($lang === 'hi' ? '<a href="/games/nonogram"><b>English</b><span>This page in English</span></a>' : '<a href="/hi/games/nonogram" lang="hi" hreflang="hi"><b>हिंदी में खेलें</b><span>पूरा गेम हिंदी में</span></a>') . '</div></section>';
}
/** One puzzle as a sharp drawing: clues, grid and, if wanted, the filled squares. */
function nono_svg(array $s, bool $solved = false): string {
    $n = $s['n']; $u = 20; $rows = array_map(fn($x) => $x === '' ? ['0'] : explode(' ', $x), $s['r']); $cols = array_map(fn($x) => $x === '' ? ['0'] : explode(' ', $x), $s['c']); $color = str_contains(implode('', $s['r']), 'c');
    $w = $color ? 18 : ($n > 5 ? 13 : 12); $L = max(array_map('count', $rows)) * $w + 6; if (!$color) $L = max(array_map(fn($r) => array_sum(array_map(fn($v) => strlen($v) * 7.4 + 5.5, $r)), $rows)) + 5; $L = ceil($L); $h = $color ? 18 : 15; $O = max(array_map('count', $cols)) * $h + 5; $W = $L + $n * $u + 2; $H = $O + $n * $u + 2; $o = '';
    $num = function (string $v, float $x, float $y) use ($color): string { if (!$color || !str_contains($v, 'c')) return '<text x="' . round($x, 1) . '" y="' . round($y + 4.6, 1) . '">' . $v . '</text>'; [$k, $c] = explode('c', $v); return '<rect class="c' . $c . '" x="' . ($x - 8) . '" y="' . ($y - 8) . '" width="16" height="16" rx="3"/><text class="on" x="' . $x . '" y="' . ($y + 4.6) . '">' . $k . '</text>'; };
    foreach ($rows as $r => $c) { $x = $L - 4; foreach (array_reverse($c) as $v) { $t = $color ? 14 : strlen($v) * 7.4; $o .= $num($v, $x - $t / 2, $O + $r * $u + $u / 2); $x -= $color ? $w : $t + 5.5; } }
    foreach ($cols as $k => $c) foreach (array_reverse($c) as $i => $v) $o .= $num($v, $L + $k * $u + $u / 2, $O - 3 - $h / 2 - $i * $h);
    if ($solved && isset($s['sol'])) foreach (str_split($s['sol']) as $i => $v) if ($v === '1') $o .= '<rect class="f" x="' . $L + $i % $n * $u . '" y="' . $O + intdiv($i, $n) * $u . '" width="' . $u . '" height="' . $u . '"/>';
    $a = $b = ''; for ($i = 0; $i <= $n; $i++) { $d = 'M' . $L + $i * $u . ' ' . $O . 'v' . $n * $u . 'M' . $L . ' ' . $O + $i * $u . 'h' . $n * $u; if ($i % 5) $a .= $d; else $b .= $d; }
    return "<svg class=\"nsvg\" viewBox=\"-1 0 $W $H\" role=\"img\" aria-label=\"Nonogram $n by $n" . ($solved ? ', solved' : '') . "\">$o<path d=\"$a\"/><path class=\"b\" d=\"$b\"/></svg>";
}
