<?php
/* Pictures for the guides, drawn with plain HTML so that they stay sharp and follow the light or dark theme. */
declare(strict_types=1);
defined('APNE') || exit;

function fig(string $inner, string $say, string $note): string { return '<figure class="fig"><div role="img" aria-label="' . e($say) . '">' . $inner . '</div><figcaption>' . e($note) . '</figcaption></figure>'; }
/** Sudoku grid from "row column digit" marks; $aim is the wanted cell. */
function fig_sudoku(array $at, array $aim, string $answer, callable $dim): string {
    $h = '<div class="fsud">'; for ($r = 1; $r < 10; $r++) for ($c = 1; $c < 10; $c++) { $v = $at["$r$c"] ?? ''; $x = [$r, $c] === $aim; $h .= '<i class="' . ($x ? 'aim' : ($v === '' && $dim($r, $c) ? 'dim' : '')) . '">' . ($x ? $answer : $v) . '</i>'; } return $h . '</div>';
}
/** Rows of squares: # filled, x crossed, . open, * certain. */
function fig_rows(array $rows): string { $h = '<div class="frow">'; foreach ($rows as [$l, $s]) { $h .= '<span>' . $l . '</span><div>'; foreach (str_split($s) as $c) $h .= '<i class="' . ['#' => 'on', '*' => 'sure', 'x' => 'no', '.' => ''][$c] . '"></i>'; $h .= '</div>'; } return $h . '</div>'; }
function fig_nono(array $g): string {
    $cols = ['2', '4', '4', '4', '2']; $rows = ['1 1', '5', '5', '3', '1']; $h = '<div class="fnono"><b></b>'; foreach ($cols as $c) $h .= "<b>$c</b>";
    foreach ($g as $r => $s) { $h .= "<b>{$rows[$r]}</b>"; foreach (str_split($s) as $c) $h .= '<i class="' . ['#' => 'on', 'x' => 'no', '.' => ''][$c] . '"></i>'; } return $h . '</div>';
}
function fig_2048(array $t): string {
    $c = [2 => ['#fff3dc', '#5b2508'], 4 => ['#ffe3a3', '#5b2508'], 8 => ['#ffc93c', '#4a1f00'], 16 => ['#ffa11f', '#3d1600'], 32 => ['#ff8a3d', '#331000'], 64 => ['#ff7043', '#2a0b00'], 128 => ['#ff9db4', '#3d0016'], 256 => ['#c9a6ff', '#22004d']];
    $h = '<div class="ftile">'; foreach ($t as $v) $h .= $v ? "<b style=\"background:{$c[$v][0]};color:{$c[$v][1]}\">$v</b>" : '<b></b>'; return $h . '</div>';
}
function fig_chess(string $fen, array $mark = []): string {
    $h = '<div class="fchess">'; foreach (explode('/', $fen) as $r => $row) { $c = 0; foreach (str_split($row) as $x) { $n = ctype_digit($x) ? (int)$x : 1; for ($k = 0; $k < $n; $k++, $c++) { $sq = 'abcdefgh'[$c] . (8 - $r); $h .= '<i class="' . (($r + $c) % 2 ? 'd' : '') . (in_array($sq, $mark, true) ? ' aim' : '') . '">' . (ctype_digit($x) ? '' : '<img src="' . asset('gamefiles/chess/' . (ctype_upper($x) ? 'w' : 'b') . strtolower($x) . '.svg') . '" alt="" width="40" height="40" loading="lazy">') . '</i>'; } } }
    return $h . '</div>';
}
/** Columns of cards: numbers are face-down cards, "7s" is a face-up one. */
function fig_cards(array $cols): string {
    $s = ['s' => '♠', 'h' => '♥', 'c' => '♣', 'd' => '♦']; $h = '<div class="fcards">';
    foreach ($cols as [$down, $up]) { $h .= '<div>' . str_repeat('<u></u>', $down); foreach ($up as $c) { $k = substr($c, -1); $h .= '<b class="' . (in_array($k, ['h', 'd'], true) ? 'red' : '') . '">' . substr($c, 0, -1) . "<span>{$s[$k]}\u{FE0E}</span></b>"; } $h .= '</div>'; } return $h . '</div>';
}

function figure(string $n): string {
    $box = fn(int $r, int $c, int $R, int $C) => intdiv($r - 1, 3) === $R && intdiv($c - 1, 3) === $C;
    return match ($n) {
        'sudoku_place' => fig(fig_sudoku(['15' => 5, '28' => 5, '52' => 5, '71' => 5], [3, 3], '5', fn($r, $c) => $box($r, $c, 0, 0)), 'Sudoku grid with a 5 in row 1 column 5, row 2 column 8, row 5 column 2 and row 7 column 1. In the top left box only row 3 column 3 is free for a 5.', 'Four 5s leave a single place in the top left box.'),
        'sudoku_cell' => fig(fig_sudoku(['51' => 1, '53' => 4, '58' => 9, '15' => 2, '35' => 6, '95' => 8, '44' => 3, '66' => 5], [5, 5], '7', fn($r, $c) => $r === 5 || $c === 5 || $box($r, $c, 1, 1)), 'Sudoku grid. The middle cell sees 1, 4 and 9 in its row, 2, 6 and 8 in its column, and 3 and 5 in its box, so it must be 7.', 'Every digit except 7 is already in the row, column or box.'),
        'sudoku_pair' => fig('<div class="fnote"><i>1</i><i class="aim s">2 6</i><i>3</i><i class="aim s">2 6</i><i>5</i><i class="s"><del>2</del> 4 <del>6</del></i><i>7</i><i class="s">4 <del>6</del> 8</i><i>9</i></div>', 'One row: 1, a cell with 2 or 6, 3, a cell with 2 or 6, 5, a cell with 2, 4 or 6, 7, a cell with 4, 6 or 8, and 9. The pair removes 2 and 6 from the other two cells.', 'The pair 2 6 removes those digits from the rest of the row.'),
        'ludo_danger' => fig('<div class="fludo"><i class="you r">Rival</i>' . implode('', array_map(fn($k) => '<i class="' . ($k < 7 ? 'hot' : 'ok') . '">' . $k . '</i>', range(1, 9))) . '</div>', 'A line of squares in front of a rival token. Squares 1 to 6 ahead can be hit with one roll. Squares 7 to 9 need a 6 first.', 'Squares 1 to 6 can be hit with one roll. From 7 on, the rival needs a 6 first.'),
        'chess_open' => fig(fig_chess('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R'), 'Chess position after three moves each: both sides have a pawn in the centre, one knight and one bishop out.', 'After three good moves from both sides: 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5.'),
        'chess_fork' => fig(fig_chess('r3k2r/ppN2ppp/8/8/8/8/PPP2PPP/R3K2R', ['c7', 'e8', 'a8']), 'A white knight on c7 attacks the black king on e8 and the black rook on a8.', 'The knight on c7 attacks the king and the rook together.'),
        'chess_mate' => fig(fig_chess('4R1k1/5ppp/8/8/8/8/5PPP/6K1', ['e8', 'g8']), 'A white rook on e8 gives mate to the black king on g8, which is blocked by its own pawns on f7, g7 and h7.', 'Back-rank mate: the pawns that protect the king also trap it.'),
        'sol_run' => fig(fig_cards([[0, ['7s', '6h', '5c', '4d']]]), 'A run of cards: black 7, red 6, black 5, red 4.', 'A run goes down by one and changes colour each time.'),
        'sol_choice' => fig(fig_cards([[5, ['7s']], [1, ['7c']], [0, ['8h']]]), 'Left: five hidden cards under a black 7. Middle: one hidden card under a black 7. Right: a red 8.', 'Both 7s fit on the 8. The left column hides five cards, so open it first.'),
        'nono_eight' => fig(fig_rows([['Left', '########..'], ['Right', '..########'], ['Sure', '..******..']]), 'A block of 8 in a row of 10, pushed left and pushed right. Squares 3 to 8 are filled both times.', 'Clue 8 in ten squares: the six in the middle are certain.'),
        'nono_two' => fig(fig_rows([['Left', '####.###..'], ['Right', '..####.###'], ['Sure', '..**...*..']]), 'The clue 4 3 in a row of 10, pushed left and pushed right. Squares 3, 4 and 8 are certain.', 'Clue 4 3 in ten squares: three squares are certain.'),
        'nono_start' => fig(fig_nono(['.....', '.....', '.....', '.....', '.....']), 'Empty 5 by 5 Nonogram. Columns: 2, 4, 4, 4, 2. Rows: 1 1, 5, 5, 3, 1.', 'Before the first step.'),
        'nono_end' => fig(fig_nono(['x#x#x', '#####', '#####', 'x###x', 'xx#xx']), 'The solved Nonogram shows a heart.', 'Solved in five steps.'),
        't_bad' => fig(fig_2048([2, 32, 4, 0, 16, 256, 8, 2, 64, 4, 128, 0, 2, 0, 0, 0]), '2048 board with the 256 tile in the middle and the other large tiles scattered.', 'The 256 is in the middle, and the large tiles cannot meet.'),
        't_good' => fig(fig_2048([0, 0, 0, 0, 2, 0, 0, 0, 2, 4, 8, 16, 256, 128, 64, 32]), '2048 board with 256, 128, 64 and 32 along the bottom row and 16, 8, 4 and 2 going back above it.', 'Order along the edge: 256, 128, 64, 32, then back above it.'),
    };
}
/** Guide text with its pictures. */
function guide_html(string $t): string { return implode('', array_map(fn($x) => preg_match('/^\{\{(\w+)\}\}$/', trim($x), $m) ? figure($m[1]) : md($x), preg_split('/^(\{\{\w+\}\})$/m', $t, -1, PREG_SPLIT_DELIM_CAPTURE))); }
