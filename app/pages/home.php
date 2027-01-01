<?php defined('APNE') || exit;
require_once APP . '/lib/play.php'; $kinds = daily_kinds();
$g = games(); $by = array_column($g, null, 'slug'); $guest = !user();
$pop = $g; usort($pop, fn($a, $b) => $b['plays'] <=> $a['plays'] ?: $a['sort'] <=> $b['sort']); $pop = array_slice($pop, 0, 5);
$seen = array_column($pop, 'slug'); $new = array_filter($g, fn($x) => !in_array($x['slug'], $seen, true)); usort($new, fn($a, $b) => strcmp($b['created_at'], $a['created_at']) ?: $b['sort'] <=> $a['sort']);
$mini = isset($by['2048']); $first = $mini ? $by['2048'] : ($pop[0] ?? null); 
$note = $guest ? 'Saved in this browser. <a href="/signup">Sign up free</a> to keep it on every device.' : 'Saved in your account, so it is ready on every device.';
$faq = [
    ['Do I need an account to play?', 'No. Open any game and start. Your saved games, scores and streak are kept in this browser. A free account keeps the same progress on every device you log in on.'],
    ['Are the games really free?', 'Yes, all of them. There is nothing to buy, and there is no betting, entry fee or prize money.'],
    ['Can I play without the internet?', 'Yes, once a game has been opened on your device. Open it while you are online the first time, and it will also start when you are offline.'],
    ['Can I play with friends?', 'Yes, on one shared phone, tablet or computer. Ludo and Snakes & Ladders take 2 to 4 people. Carrom, Checkers, Chess and Four in a Row take 2. ' . (($on = array_values(array_filter(['Ludo', 'Sudoku', 'Chess', 'Minesweeper', 'Carrom'], fn($x) => setting(strtolower($x) . '_online') === '1'))) ? 'In ' . (count($on) > 1 ? implode(', ', array_slice($on, 0, -1)) . ' and ' : '') . end($on) . ' you can also open a private room and play with friends on their own phones.' : 'There is no online play against other people yet.')],
    ['When does the daily puzzle change?', 'Three new ones arrive at midnight, India time: a Sudoku, a Nonogram and a Solitaire deal that can always be won. Every player gets the same puzzles, and solving at least one on days in a row builds your streak.'],
];
ob_start(); ?>
<div class="hero"><div class="wrap">
  <div class="say"><h1>Free games, ready to play</h1>
    <p><?= $mini ? 'Slide the tiles and make 2048, or pick another game. No download, no account.' : 'Cards, puzzles and board games. No download, no account.' ?></p>
    <div class="row"><?php if ($first): ?><a class="btn" id="playnow" href="/games/<?= e($first['slug']) ?>">Play now</a><?php endif; if ($kinds): ?><a class="btn alt" href="<?= current($kinds)[1] ?>">Today's puzzle</a><?php endif; ?></div></div>
  <div class="scene" id="scene"><?php foreach ([['cards', 330, 300], ['knight', 280, 316], ['pawn-blue', 150, 180], ['pawn-red', 150, 180]] as [$n, $w, $hh]): ?><img class="pc <?= $n ?>" src="<?= asset("assets/pieces/$n.svg") ?>" alt="" width="<?= $w ?>" height="<?= $hh ?>"><?php endforeach; ?>
  <?php if ($mini): ?><div class="mini needjs" id="mini"><div class="mb" id="mb" tabindex="0" role="group" aria-label="Small 2048 game. Use the arrow keys to slide the tiles."><?php for ($i = 0; $i < 16; $i++) echo '<i style="--x:' . $i % 4 . ';--y:' . intdiv($i, 4) . '"></i>'; foreach ([[0, 2, 2, '#fff3dc', '#5b2508'], [1, 2, 2, '#fff3dc', '#5b2508'], [2, 2, 4, '#ffe3a3', '#5b2508'], [0, 3, 8, '#ffc93c', '#4a1f00'], [1, 3, 16, '#ffa11f', '#3d1600']] as [$x, $y, $v, $c, $k]) echo "<b class=\"mt\" style=\"--x:$x;--y:$y;background:$c;color:$k\">$v</b>"; ?></div>
    <div class="minibar"><span id="mhint">Swipe sideways or tap to start</span><span id="mscore" hidden>Score<b>0</b></span><button type="button" id="magain" hidden>Restart</button></div><p class="sr" id="msay" role="status"></p></div><?php endif; ?></div>
</div></div>
<div class="wrap">
  <div class="shelf"><div class="roll needjs"><button type="button" id="roll"><img src="<?= asset('assets/pieces/die.svg') ?>" alt="" width="85" height="75"><b>Roll for a game</b></button><p class="sr" id="rolled" role="status"></p></div>
    <nav id="shelf" aria-label="Games"><?php foreach (array_slice($g, 0, 16) as $x): ?><a href="/games/<?= e($x['slug']) ?>" style="--c:<?= e($x['color']) ?>"><img src="<?= e(thumb($x)) ?>" alt="" width="76" height="76"><span><?= e($x['name']) ?></span></a><?php endforeach; ?></nav></div>
  <section id="contsec" hidden><div class="sec"><h2>Continue playing</h2></div><div class="wide" id="cont"></div><p class="saved"><?= $note ?></p></section>
</div>
<?php if ($kinds): ?><section class="daily dhome"><div class="wrap">
  <div class="dhead"><h2>Daily challenges</h2><p>New puzzles in <b id="dcount">&nbsp;</b></p></div>
  <div class="dcards"><?php foreach ($kinds as $k => $x): ?><a class="dcard" href="<?= $x[1] ?>" data-daily="<?= $k ?>" style="--c:<?= e($by[$k]['color']) ?>"><img src="<?= e(thumb($by[$k])) ?>" alt="" width="400" height="400"><div><h3><?= $x[0] ?></h3><p><span class="state">Not solved yet</span></p></div><?= PLAY ?></a><?php endforeach; ?></div>
  <div class="dfoot"><div class="ring" id="dring"><b id="dcnt">0</b></div><p class="dsum"><b>of <?= count($kinds) ?> solved today</b><span>Streak: <span id="dstreak">0 days</span></span></p>
    <div class="week" id="week" role="group" aria-label="Your last seven days"></div></div>
  <div class="dlinks"><?php if (board_ready()): ?><p class="dboard"><a href="/leaderboard">See this week's leaderboard</a></p><?php endif; ?><?php if ($guest): ?><p class="saved"><?= $note ?></p><?php endif; ?></div>
</div></section><?php endif; ?>
<?php /* ApneColor is a game of its own in the folder /apnecolor/. Its card shows once it has been set up there. */ if (apnecolor()): ?><div class="wrap"><section><a class="acard" href="/apnecolor/"><img src="<?= asset('assets/apnecolor.webp') ?>" alt="" width="900" height="507" loading="lazy"><div><h2>ApneColor</h2><p>Color flowers, mandalas, rangoli and landscapes by number. Calm, free and with new pictures every day.</p><span class="btn">Start coloring</span></div></a></section></div><?php endif; ?>
<div class="wrap">
  <section><div class="sec"><h2>Popular games</h2><a href="/games">See all games</a></div><div class="grid lead1"><?php foreach ($pop as $i => $x) echo game_card($x, false, $i === 0); ?></div></section>
  <?= ad('home') ?>
  <section><div class="sec"><h2>Categories</h2></div><div class="cats fan"><?php foreach (CATS as $k => $c): $in = in_cat($k); $n = count($in); if (!$n) continue; ?><a href="/category/<?= $k ?>" style="--c:<?= $c['c'] ?>;--d:<?= $c['d'] ?>"><h3><?= $c['name'] ?></h3><?php if ($n >= 4): ?><span><?= $n ?> games</span><?php endif; ?><div class="fanned"><?php foreach (array_slice($in, 0, 3) as $x): ?><img src="<?= e(thumb($x)) ?>" alt="" width="96" height="96"><?php endforeach; ?></div></a><?php endforeach; ?></div></section>
  <?php if ($new): ?><section><div class="sec"><h2>New games</h2></div><div class="wide posters"><?php foreach (array_slice($new, 0, 3) as $x) echo game_slim($x, false); ?></div></section><?php endif; ?>
  <?php if ($gd = array_slice(guides(), 0, 3, true)): ?><section><div class="sec"><h2>Play better</h2><a href="/guides">See all guides</a></div><div class="gcards"><?php foreach ($gd as $k => $x) echo guide_card((string)$k, $x); ?></div></section><?php endif; ?>
  <div class="about2">
    <section><h2>Familiar games, made with care</h2>
      <p>Apne Games is a small home for the games many of us grew up with. "Apne" means "our own" in Hindi, and that is the idea: open the page, pick a game and play. Nothing has to be installed, and nobody asks you to sign up first.</p>
      <p>There is something here for every kind of break. Deal a round of <a href="/games/solitaire">Solitaire</a> while the tea cools. Pass one phone around the room for a game of <a href="/games/ludo">Ludo</a> or <a href="/games/carrom">Carrom</a>. Work through a <a href="/games/sudoku">Sudoku</a> or uncover the hidden picture in a <a href="/games/nonogram">Nonogram</a>, knowing that each one can be solved by logic alone, without a guess. If you want a tougher opponent, <a href="/games/chess">Chess</a> has three computer levels, and <a href="/games/2048">2048</a> is always ready for one more try.</p>
      <p>Every game saves itself as you play. Close the tab, answer a call, and carry on later from the same move. You can undo a mistake in most games, ask for a hint when you are stuck, and turn the sound and vibration off whenever you like. Everything works with touch, a mouse or a keyboard, on a phone held either way, on a tablet or on a computer.</p>
      <p>Playing is free, and it stays a game: no payments, no betting and no prize money. If you have an idea or find a problem, <a href="/contact">write to us</a>. We read every message.</p></section>
    <section><h2>Questions and answers</h2><?php foreach ($faq as [$a, $b]): ?><details><summary><?= e($a) ?></summary><p><?= e($b) ?></p></details><?php endforeach; ?></section>
  </div>
</div>
<?php
$list = array_map(fn($x) => ['slug' => $x['slug'], 'name' => $x['name'], 'thumb' => thumb($x)], $g);
render(['title' => setting('home_title') ?: 'Apne Games: free online card, puzzle and board games', 'full' => true, 'desc' => setting('home_desc'), 'nav' => 'home', 'class' => 'home', 'ads' => true, 'js' => array_merge(['assets/home.js'], $mini ? ['assets/hero.js'] : []), 'data' => ['games' => $list, 'today' => date('Y-m-d'), 'kinds' => array_map(fn($k, $x) => [$k, $x[0], $x[1]], array_keys($kinds), $kinds)],
    'ld' => [['@type' => 'WebSite', 'name' => SITE, 'url' => url('/'), 'potentialAction' => ['@type' => 'SearchAction', 'target' => url('/games?q={search_term_string}'), 'query-input' => 'required name=search_term_string']], ['@type' => 'Organization', 'name' => SITE, 'url' => url('/'), 'logo' => url('/assets/icons/icon-512.png')],
        ['@type' => 'FAQPage', 'mainEntity' => array_map(fn($x) => ['@type' => 'Question', 'name' => $x[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $x[1]]], $faq)]]], ob_get_clean());
