<?php defined('APNE') || exit;
require_once APP . '/lib/play.php';
$g = game('sudoku'); if (!$g || !$g['visible']) not_found();
$day = today(); $d = daily_puzzle($day); $nice = date('l, j F', strtotime($day));
ob_start(); ?>
<div class="wrap stagewrap">
  <div class="gtop"><a class="icon" href="/" aria-label="Back to home"><?= icon('back') ?></a><h1>Daily Sudoku</h1><span class="date"><?= e($nice) ?></span></div>
  <div class="shell" id="stage"><noscript>Please turn on JavaScript to play.</noscript></div>
</div>
<div class="daily"><div class="wrap"><div><h2 id="stitle">Your streak</h2><p id="dtext">Solve the puzzle on days in a row to build a streak. A missed day starts it again.</p></div><div class="week" id="week" aria-label="Your last seven days"></div></div></div>
<div class="wrap">
  <div class="article"><div>
    <section><h2>One puzzle, every player</h2><p>A new Sudoku is ready at midnight, India time. Everyone who opens this page today gets the same grid, so you can compare your time with friends and family.</p><p>The daily puzzle always has one solution and never needs a guess. It is a little easier early in the week and has fewer starting numbers towards Friday.</p></section>
    <?= ad('game') ?>
    <section><h2>How the streak works</h2><ul><li>Finish today's puzzle before midnight and the day is marked.</li><li>Days in a row add up to your current streak.</li><li>Playing without an account keeps the streak in this browser. <a href="/signup">Create a free account</a> to keep it on all your devices.</li></ul></section>
  </div><div>
    <section id="recsec"><h2>Your daily record</h2><div id="rec"></div></section>
    <section id="keysec" hidden><h2>Keyboard</h2><p id="keys"></p></section>
    <section><h2>Want more?</h2><p>The main <a href="/games/sudoku">Sudoku</a> page has endless puzzles from Easy to Expert.</p></section>
  </div></div>
</div>
<?php
render(['title' => 'Daily Sudoku: one new free puzzle every day', 'desc' => 'Play today\'s free Daily Sudoku. One new puzzle every day, the same for every player, with notes, hints and a streak to keep alive.', 'nav' => 'daily', 'play' => true, 'class' => 'gamepage', 'ads' => true, 'image' => '/assets/og/sudoku.png',
    'ld' => [crumbs([['Home', '/'], ['Daily Sudoku', '/daily']])], 'css' => ['gamefiles/sudoku/game.css'], 'js' => ['assets/shell.js', 'gamefiles/sudoku/game.js', 'assets/home.js'],
    'data' => ['game' => 'daily', 'name' => 'Daily Sudoku', 'today' => $day, 'puzzle' => $d['puzzle'], 'files' => [asset('gamefiles/sudoku/game.js'), asset('gamefiles/sudoku/game.css')]]], ob_get_clean());
