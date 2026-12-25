<?php defined('APNE') || exit;
$s = $game['slug']; $up = $game['type'] === 'upload'; $dir = "gamefiles/$s"; $cats = explode(',', $game['cats']); $faq = faq_items($game['faq']);
$rel = array_values(array_filter(games(), fn($x) => $x['slug'] !== $s)); usort($rel, fn($a, $b) => count(array_intersect($cats, explode(',', $b['cats']))) <=> count(array_intersect($cats, explode(',', $a['cats']))) ?: $a['sort'] <=> $b['sort']);
$files = []; if (!$up) foreach (glob(ROOT . "/$dir/*.*") as $f) $files[] = asset("$dir/" . basename($f));
ob_start(); ?>
<div class="wrap stagewrap">
  <div class="gtop"><a class="icon" href="/" aria-label="Back to home"><?= icon('back') ?></a><h1><?= e($game['name']) ?></h1><a class="btn alt small" href="#howto">How to play</a></div>
  <?php if ($up): ?><div class="shell frame" id="stage"><iframe data-src="/<?= e($dir) ?>/index.html?v=<?= e(strtotime($game['updated_at'])) ?>" title="<?= e($game['name']) ?>" sandbox="allow-scripts allow-pointer-lock" allow="autoplay; fullscreen; gamepad"></iframe></div>
  <div class="row framebar"><button class="btn alt small" id="ffull">Full screen</button><button class="btn alt small" id="fagain">Restart</button></div>
  <?php else: ?><div class="shell" id="stage"><noscript>Please turn on JavaScript to play.</noscript></div><?php endif; ?>
</div>
<div class="wrap">
  <div class="article">
    <div>
      <section class="intro"><?= md($game['intro']) ?></section>
      <section id="howto"><h2>How to play <?= e($game['name']) ?></h2><?= md($game['howto']) ?></section>
      <?= ad('game') ?>
      <?php if (trim($game['tips'])): ?><section><h2>Tips</h2><?= md($game['tips']) ?></section><?php endif; if ($x = guides()[$s] ?? null): ?><section><h2>Go deeper</h2><?= guide_card((string)$s, $x) ?></section><?php endif; ?>
      <?php if ($faq): ?><section><h2>Questions</h2><?php foreach ($faq as [$a, $b]): ?><details><summary><?= e($a) ?></summary><?= md($b) ?></details><?php endforeach; ?></section><?php endif; ?>
    </div>
    <div>
      <section id="recsec"><h2>Your record</h2><div id="rec"></div><?php if (!$up): ?><p class="dareinfo" id="dareinfo" hidden></p><button class="btn alt needjs" id="dare" type="button">Challenge a friend</button><?php endif; ?></section>
      <section id="keysec" hidden><h2>Keyboard</h2><p id="keys"></p></section>
    </div>
  </div>
  <?php if ($rel): ?><section><div class="sec"><h2>Related games</h2></div><div class="grid rel"><?php foreach (array_slice($rel, 0, 4) as $x) echo game_card($x); ?></div></section><?php endif; ?>
</div>
<?php
$og = "assets/og/$s.png"; $first = $cats[0];
$ld = [crumbs([['Home', '/'], [CATS[$first]['name'] . ' games', "/category/$first"], [$game['name'], "/games/$s"]]), ['@type' => 'VideoGame', 'name' => $game['name'], 'description' => $game['meta'], 'url' => url("/games/$s"), 'image' => url(is_file(ROOT . "/$og") ? "/$og" : thumb($game)), 'gamePlatform' => 'Web browser', 'applicationCategory' => 'GameApplication', 'operatingSystem' => 'Any', 'genre' => array_map(fn($c) => CATS[$c]['name'], $cats), 'publisher' => ['@type' => 'Organization', 'name' => SITE], 'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'INR', 'availability' => 'https://schema.org/InStock']]];
if ($faq) $ld[] = ['@type' => 'FAQPage', 'mainEntity' => array_map(fn($x) => ['@type' => 'Question', 'name' => $x[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => md($x[1])]], $faq)];
$names = ['solitaire' => 'Play Solitaire online free: Klondike draw 1 and 3', 'ludo' => 'Play Ludo online free: computer or 2 to 4 players', 'sudoku' => 'Play Sudoku online free: Easy to Expert', '2048' => 'Play 2048 online free with undo', 'chess' => 'Play Chess online free against the computer', 'nonogram' => 'Play Nonogram online free: 5×5 to 15×15',
    'carrom' => 'Play Carrom online free: computer or 2 players', 'snakes-ladders' => 'Play Snakes and Ladders online free: 2 to 4 players', 'minesweeper' => 'Play Minesweeper online free: no guessing needed', 'memory-match' => 'Play Memory Match online free: 6 to 15 pairs', 'word-search' => 'Play Word Search online free: 14 themes', 'rummy' => 'Play Rummy online free: 13 cards against the computer', 'checkers' => 'Play Checkers online free: computer or 2 players', 'four-in-a-row' => 'Play Four in a Row online free: computer or 2 players', 'block-puzzle' => 'Play Block Puzzle online free: fit shapes, clear lines', 'water-sort' => 'Play Water Sort online free: every puzzle solvable'];
render(['title' => $names[$s] ?? 'Play ' . $game['name'] . ' online free', 'desc' => $game['meta'], 'nav' => 'games', 'play' => true, 'class' => 'gamepage', 'ads' => true, 'image' => is_file(ROOT . "/$og") ? "/$og" : $game['thumb'], 'ld' => $ld,
    'css' => $up ? [] : ["$dir/game.css"], 'js' => $up ? ['assets/frame.js'] : array_merge(['assets/shell.js'], is_file(ROOT . "/$dir/engine.js") ? ["$dir/engine.js"] : [], ["$dir/game.js"]), 'data' => ['game' => $s, 'name' => $game['name'], 'files' => $files]], ob_get_clean());
