<?php defined('APNE') || exit;
$g = games(); $by = array_column($g, null, 'slug');
$pop = $g; usort($pop, fn($a, $b) => $b['plays'] <=> $a['plays'] ?: $a['sort'] <=> $b['sort']);
$new = $g; usort($new, fn($a, $b) => strcmp($b['created_at'], $a['created_at']) ?: $b['sort'] <=> $a['sort']);
$first = $by['solitaire'] ?? ($pop[0] ?? null);
ob_start(); ?>
<div class="hero">
  <img src="<?= asset('assets/hero.svg') ?>" alt="" width="1200" height="600" fetchpriority="high">
  <div class="wrap">
    <h1>Free games, ready to play</h1>
    <p>Cards, puzzles and board games. No download and no account needed.</p>
    <div class="row"><?php if ($first): ?><a class="btn" href="/games/<?= e($first['slug']) ?>">Play <?= e($first['name']) ?></a><?php endif; ?><a class="btn alt" href="/games">All games</a></div>
  </div>
</div>
<div class="wrap">
  <form class="search" action="/games" role="search"><?= icon('search') ?><input id="q" name="q" type="search" placeholder="Search games" aria-label="Search games" autocomplete="off" maxlength="60"></form>
  <div id="found" hidden><section><div class="sec"><h2 id="foundh" role="status"></h2></div><div class="grid" id="foundg"></div></section></div>
  <div id="rest">
    <section id="contsec" hidden><div class="sec"><h2>Continue playing</h2></div><div class="wide" id="cont"></div></section>
    <section><div class="sec"><h2>Popular games</h2><a href="/games">See all</a></div><div class="grid"><?php foreach (array_slice($pop, 0, 6) as $x) echo game_card($x); ?></div></section>
    <?= ad('home') ?>
  </div>
</div>
<?php if (isset($by['sudoku'])): ?><div class="daily"><div class="wrap">
  <div><h2>Daily Sudoku</h2><p id="dtext">One new puzzle every day, the same for every player. Solve it to start a streak.</p><a class="btn" id="dbtn" href="/daily">Play today's puzzle</a></div>
  <div class="week" id="week" aria-label="Your last seven days"></div>
</div></div><?php endif; ?>
<div class="wrap">
  <section><div class="sec"><h2>New games</h2></div><div class="wide"><?php foreach (array_slice($new, 0, 3) as $x) echo game_slim($x); ?></div></section>
  <section><div class="sec"><h2>Categories</h2></div><div class="cats"><?php foreach (CATS as $k => $c): $n = count(in_cat($k)); ?><a href="/category/<?= $k ?>" style="--c:<?= $c['c'] ?>;--d:<?= $c['d'] ?>"><h3><?= $c['name'] ?></h3><span><?= $n . ($n === 1 ? ' game' : ' games') ?></span><svg viewBox="0 0 100 100" aria-hidden="true"><path d="<?= $c['art'] ?>"/></svg></a><?php endforeach; ?></div></section>
</div>
<?php
$list = array_map(fn($x) => ['slug' => $x['slug'], 'name' => $x['name'], 'thumb' => thumb($x)], $g);
render(['title' => setting('home_title') ?: 'Apne Games: free online card, puzzle and board games', 'full' => true, 'desc' => setting('home_desc'), 'nav' => 'home', 'ads' => true, 'js' => ['assets/home.js'], 'data' => ['games' => $list, 'today' => date('Y-m-d')],
    'ld' => [['@type' => 'WebSite', 'name' => SITE, 'url' => url('/'), 'potentialAction' => ['@type' => 'SearchAction', 'target' => url('/games?q={search_term_string}'), 'query-input' => 'required name=search_term_string']], ['@type' => 'Organization', 'name' => SITE, 'url' => url('/'), 'logo' => url('/assets/icons/icon-512.png')]]], ob_get_clean());
