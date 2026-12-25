<?php defined('APNE') || exit;
/* /guides and /guides/<address> */
$all = guides(); if (!$all) not_found(); $org = ['@type' => 'Organization', 'name' => SITE, 'url' => url('/'), 'logo' => url('/assets/icons/icon-512.png')];
if ($p === '/guides') {
    $h = '<div class="wrap"><section class="first"><h1>Game guides</h1><p class="lead">Short, practical reading for people who want to win a little more often. Each guide explains the thinking behind the moves, with pictures.</p><h2 class="sr">All guides</h2><div class="gcards top">'; foreach ($all as $k => $x) $h .= guide_card((string)$k, $x);
    render(['title' => 'Game guides: Sudoku, Ludo, Chess, Solitaire and more', 'desc' => 'Free guides with pictures: solve Sudoku and Nonograms without guessing, play better Ludo and Chess, win more Solitaire and reach the 2048 tile.', 'nav' => 'guides', 'image' => '/assets/og/guides.png',
        'ld' => [crumbs([['Home', '/'], ['Guides', '/guides']]), ['@type' => 'ItemList', 'itemListElement' => array_map(fn($x, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $x[1], 'url' => url('/guides/' . $x[0])], array_values($all), array_keys(array_values($all)))]]], $h . '</div></section></div>');
}
$key = null; foreach ($all as $k => $x) if ($x[0] === $m[1]) { $key = (string)$k; $gd = $x; } if ($key === null) not_found();
require APP . '/lib/figures.php'; $g = game($key); $name = $g['name'];
ob_start(); ?>
<article class="wrap text guide">
  <nav class="trail" aria-label="You are here"><a href="/">Home</a> / <a href="/guides">Guides</a></nav>
  <h1><?= e($gd[1]) ?></h1>
  <p class="soft"><?= date('j F Y', strtotime($gd[5])) ?>, about <?= max(1, (int)round(str_word_count(strip_tags($gd[6])) / 200)) ?> minutes to read</p>
  <div class="cta"><a class="btn" href="/games/<?= e($key) ?>">Play <?= e($name) ?></a></div>
  <?= guide_html($gd[6]) ?>
  <div class="cta"><a class="btn" href="/games/<?= e($key) ?>">Play <?= e($name) ?></a><a class="btn alt" href="/guides">All guides</a></div>
</article>
<div class="wrap"><section><div class="sec"><h2>More guides</h2></div><div class="gcards"><?php $o = array_diff_key($all, [$key => 1]); $i = array_search($key, array_map('strval', array_keys($all)), true); $ks = array_keys($o); for ($n = 0; $n < min(3, count($ks)); $n++) { $k = $ks[($i + $n) % count($ks)]; echo guide_card((string)$k, $o[$k]); } ?></div></section></div>
<?php
render(['title' => $gd[2], 'desc' => $gd[3], 'nav' => 'guides', 'og' => 'article', 'image' => "/assets/og/guide-$key.png",
    'ld' => [crumbs([['Home', '/'], ['Guides', '/guides'], [$gd[1], $p]]), ['@type' => 'Article', 'headline' => $gd[1], 'description' => $gd[3], 'image' => url("/assets/og/guide-$key.png"), 'datePublished' => $gd[5], 'dateModified' => $gd[5], 'inLanguage' => 'en', 'mainEntityOfPage' => url($p), 'author' => $org, 'publisher' => $org, 'about' => ['@type' => 'VideoGame', 'name' => $name, 'url' => url("/games/$key")]]]], ob_get_clean());
