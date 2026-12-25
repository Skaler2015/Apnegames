<?php defined('APNE') || exit;
$k = $cat ?? null; $c = $k ? CATS[$k] : null; $list = $k ? in_cat($k) : games(); $find = !$k && is_string($_GET['q'] ?? null) ? mb_substr(trim($_GET['q']), 0, 60) : '';
ob_start(); ?>
<div class="wrap">
  <section class="first"><h1><?= $c ? $c['name'] . ' games' : 'All games' ?></h1><p class="lead"><?= e($c['text'] ?? 'Every game is free and saves your progress. Pick a category or start with any game.') ?></p>
  <?php if (!$k): ?><form class="search" action="/games" role="search"><?= icon('search') ?><input id="q" name="q" type="search" value="<?= e($find) ?>" placeholder="Search games" aria-label="Search games" autocomplete="off" maxlength="60"></form><?php endif; ?>
  <nav class="chips" aria-label="Categories"><a href="/games"<?= $k ? '' : ' aria-current="page"' ?>>All</a><?php foreach (CATS as $i => $x): ?><a href="/category/<?= $i ?>"<?= $i === $k ? ' aria-current="page"' : '' ?>><?= $x['name'] ?></a><?php endforeach; ?></nav>
  <h2 class="sr">Games in this list</h2><div class="grid four" id="all"><?php foreach ($list as $i => $x) echo game_card($x, $i > 3); ?></div>
  <p class="empty" id="none"<?= $list ? ' hidden' : '' ?>><?= $list ? 'No game matches that search. Try a shorter word, or a category such as puzzle.' : 'There are no games in this category right now.' ?></p></section>
  <?= ad('list') ?>
</div>
<?php
$trail = [['Home', '/'], ['Games', '/games']]; if ($k) $trail[] = [$c['name'] . ' games', "/category/$k"];
render(['image' => $k ? "/assets/og/cat-$k.png" : '/assets/og/games.png', 'title' => $c['title'] ?? 'All free online games', 'desc' => $c['meta'] ?? 'See every free game on Apne Games: Solitaire, Ludo, Carrom, Rummy, Sudoku, Chess, 2048 and more. Play on your phone or computer with no download.', 'canon' => $k ? null : '/games', 'nav' => 'games', 'ads' => true, 'js' => ['assets/home.js'],
    'ld' => [crumbs($trail), ['@type' => 'ItemList', 'itemListElement' => array_map(fn($x, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $x['name'], 'url' => url('/games/' . $x['slug'])], $list, array_keys($list))]]], ob_get_clean());
