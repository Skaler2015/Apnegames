<?php defined('APNE') || exit;
/* Daily Sudoku, Daily Nonogram and Daily Solitaire: the same page frame, each with its own puzzle and text. */
require_once APP . '/lib/play.php';
$kind = $p === '/daily' ? 'sudoku' : substr($p, 7); $kinds = daily_kinds(); if (!isset($kinds[$kind])) not_found();
[$name, $path] = DAILY[$kind]; $day = today(); $nice = date('l, j F', strtotime($day)); $dir = "gamefiles/$kind";
$T = [
    'sudoku' => ['Daily Sudoku: one new free puzzle every day', "Play today's free Daily Sudoku. One new puzzle every day, the same for every player, with notes, hints and a streak to keep alive.",
        '<p>A new Sudoku is ready at midnight, India time. Everyone who opens this page today gets the same grid, so you can compare your time with friends and family.</p><p>The daily puzzle always has one solution and never needs a guess. It is a little easier early in the week and has fewer starting numbers towards Friday.</p>', 'The main <a href="/games/sudoku">Sudoku</a> page has endless puzzles from Easy to Expert.'],
    'nonogram' => ['Daily Nonogram: a new 10×10 picture every day', "Play today's free Daily Nonogram. Follow the number clues and uncover a new 10×10 picture every day. No guessing, and the same puzzle for everyone.",
        '<p>Each day at midnight, India time, a new 10×10 grid arrives. The numbers beside a row or column tell you how long its filled blocks are, in order. Fill the right squares and a pattern appears.</p><p>Every daily grid is checked before it is shown: line-by-line logic is enough to finish it, so you never have to guess. Everyone gets the same picture on the same day.</p>', 'The main <a href="/games/nonogram">Nonogram</a> page has levels from 5×5 to 30×30, a calendar of earlier days and a puzzle of the week. For paper, there are <a href="/games/nonogram/printable">printable sheets</a>.'],
    'solitaire' => ['Daily Solitaire: a winnable new deal every day', "Play today's free Daily Solitaire. One new Klondike deal every day that can always be won, the same cards for every player, with undo and hints.",
        '<p>An ordinary shuffle can leave you with a game nobody could win. The daily deal is different: a computer has already solved it, so there is always a way to bring all 52 cards home.</p><p>You draw one card at a time and may go through the stock as often as you like. If you get stuck, step back with Undo and try another path. New cards arrive at midnight, India time, and everyone plays the same deal.</p>', 'The main <a href="/games/solitaire">Solitaire</a> page deals as many games as you like, with Draw 1 or Draw 3.'],
][$kind];
$data = match ($kind) { 'sudoku' => ['game' => 'daily', 'puzzle' => daily_puzzle($day)['puzzle']], 'nonogram' => ['game' => 'daily-nonogram', 'clues' => NonogramMaker::make($day)['cl'], 'from' => DAILY_FROM], 'solitaire' => ['game' => 'daily-solitaire', 'deck' => daily_deck($day)] };
ob_start(); ?>
<div class="wrap stagewrap gwrap" style="--gc:<?= e(game($kind)['dark']) ?>">
  <div class="gtop"><a class="icon" href="/" aria-label="Back to home"><?= icon('back') ?></a><h1><?= $name ?></h1><span class="date"><?= e($nice) ?></span><button class="icon needjs" id="look" type="button" aria-label="Board settings"><?= icon('look') ?></button></div>
  <?php if (count($kinds) > 1): ?><nav class="dtabs" aria-label="Today's puzzles"><?php foreach ($kinds as $k => $x): ?><a href="<?= $x[1] ?>" data-daily="<?= $k ?>"<?= $k === $kind ? ' aria-current="page"' : '' ?>><?= ucfirst($k) ?></a><?php endforeach; ?></nav><?php endif; ?>
  <?php if ($kind === 'nonogram'): ?><div id="nhome" class="dayhome"><div class="hero"><div><h2>Today's picture is hidden</h2><p>One 10×10 puzzle, the same for everybody.</p><noscript>Please turn on JavaScript to play.</noscript></div></div></div><?php endif; ?>
  <div class="shell<?= $kind === 'nonogram' ? ' nono' : '' ?>" id="stage"><noscript>Please turn on JavaScript to play.</noscript></div>
</div>
<div class="daily"><div class="wrap"><div><h2 id="stitle">Your streak</h2><p id="dtext">Solve at least one daily puzzle on days in a row to build a streak. A missed day starts it again.</p></div><div class="week" id="week" aria-label="Your last seven days"></div></div></div>
<div class="wrap">
  <div class="article"><div>
    <section><h2>One puzzle, every player</h2><?= $T[2] ?></section>
    <?= ad('game') ?>
    <section><h2>Streak and daily points</h2><ul><li>Finish any one of today's puzzles before midnight and the day is marked. Days in a row add up to your streak.</li><li>Each solved puzzle gives 100 daily points, and up to 50 more for speed. A hint or a corrected mistake takes away 10. You always get at least 20.</li><li>Playing without an account keeps the streak in this browser. <a href="/signup">Create a free account</a> to keep it on all your devices<?= board_ready() ? ' and, if you like, to appear on the <a href="/leaderboard">leaderboard</a>' : '' ?>.</li></ul></section>
  </div><div>
    <section id="recsec"><h2>Your daily record</h2><div id="rec"></div><p class="dareinfo" id="dareinfo" hidden></p><button class="btn alt needjs" id="dare" type="button">Challenge a friend</button></section>
    <section id="keysec" hidden><h2>Keyboard</h2><p id="keys"></p></section>
    <section><h2>Want more?</h2><p><?= $T[3] ?></p><?php if ($x = guides()[$kind] ?? null): ?><p>New to it? Read <a href="/guides/<?= $x[0] ?>"><?= e($x[1]) ?></a>.</p><?php endif; ?></section>
  </div></div>
</div>
<?php
render(['title' => $T[0], 'desc' => $T[1], 'nav' => 'daily', 'play' => true, 'class' => 'gamepage dailypage', 'ads' => true, 'image' => "/assets/og/daily-$kind.png",
    'ld' => [crumbs([['Home', '/'], [$name, $path]])], 'css' => ["$dir/game.css"], 'js' => array_merge(['assets/wide.js', 'assets/shell.js', 'assets/plus.js'], game_scripts($dir, ['levels', 'art', 'store', 'lang', 'view', 'hints']), ["$dir/game.js", 'assets/home.js']),
    'data' => $data + ['name' => $name, 'thumb' => thumb(game($kind)), 'today' => $day, 'kinds' => array_map(fn($k, $x) => [$k, $x[0], $x[1]], array_keys($kinds), $kinds), 'files' => array_map(fn($f) => asset("$dir/" . basename($f)), glob(ROOT . "/$dir/*.{js,css}", GLOB_BRACE))]], ob_get_clean());
