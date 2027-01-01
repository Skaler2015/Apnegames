<?php defined('APNE') || exit;
$s = $game['slug']; $up = $game['type'] === 'upload'; $sand = $s === 'sand-rangoli'; $dir = "gamefiles/$s"; $cats = explode(',', $game['cats']); $faq = faq_items($game['faq']);
$rel = array_values(array_filter(games(), fn($x) => $x['slug'] !== $s)); usort($rel, fn($a, $b) => count(array_intersect($cats, explode(',', $b['cats']))) <=> count(array_intersect($cats, explode(',', $a['cats']))) ?: $a['sort'] <=> $b['sort']);
$files = []; if (!$up) foreach (glob(ROOT . "/$dir/*.*") as $f) $files[] = asset("$dir/" . basename($f)); if ($sand) { $files[] = "/games/$s/play"; foreach ([500, 700, 800] as $n) $files[] = "/$dir/fonts/baloo-2-latin-$n-normal.woff2"; }
require_once APP . '/lib/play.php'; require_once APP . '/lib/rules.php'; $kinds = daily_kinds(); $steps = rule_pics((string)$s, $game['dark']); $tips = trim($game['tips']) !== '';
$ui = []; $lang ??= 'en'; if ($lang === 'hi') { $hi = require APP . '/data/nonogram_hi.php'; $ui = $hi['ui']; foreach (['name', 'meta', 'intro', 'howto', 'tips', 'faq'] as $k) $game[$k] = $hi[$k]; $faq = faq_items($game['faq']); $steps = rule_pics($s, $game['dark'], $ui); } $w = fn(string $t) => e($ui[$t] ?? $t); $en = $lang === 'hi' ? 'Nonogram' : $game['name'];
ob_start(); ?>
<div class="wrap stagewrap gwrap" style="--gc:<?= e($game['dark']) ?>">
  <div class="gtop"><a class="icon" href="/" aria-label="<?= $w('Back to home') ?>"><?= icon('back') ?></a><h1><?= e($game['name']) ?></h1><a class="btn alt small help" href="#howto" aria-label="<?= $w('How to play') ?>"><?= icon('help') ?><span><?= $w('How to play') ?></span></a><?php if (!$up && !$sand): ?><button class="icon needjs" id="look" type="button" aria-label="<?= $w('Board settings') ?>"><?= icon('look') ?></button><?php endif; ?></div>
  <div class="gstage">
    <div class="gmain">
    <?php if ($up): ?><div class="shell frame" id="stage"><iframe data-src="/<?= e($dir) ?>/index.html?v=<?= e(strtotime($game['updated_at'])) ?>" title="<?= e($game['name']) ?>" sandbox="allow-scripts allow-pointer-lock" allow="autoplay; fullscreen; gamepad"></iframe></div>
    <div class="row framebar"><button class="btn alt small" id="ffull">Full screen</button><button class="btn alt small" id="fagain">Restart</button></div>
    <?php elseif ($sand): /* the game opens in its own frame, over the whole window on a phone */ ?>
      <div class="shell sandbox" id="stage"><div class="sandcover"><img class="bg" src="<?= asset("$dir/scene.webp") ?>" alt="" width="1200" height="800" fetchpriority="high"><img class="pic" src="<?= asset($game['thumb']) ?>" alt="" width="400" height="400"><p>Scratch the sand. Fill the boxes. Bring every picture to life.</p><button type="button" class="needjs" disabled><b>Play</b><span>Level 1</span></button><noscript>Please turn on JavaScript to play.</noscript></div></div>
      <div class="row framebar sandbar" hidden><button class="btn alt small" id="sfull" type="button">Full window</button></div>
    <?php elseif ($s === 'nonogram'): /* the home of the game; the play screen covers the whole window and only shows while a puzzle is open */ ?>
      <div id="nhome"><div class="hero"><div><h2><?= $w('Follow the numbers, find the picture') ?></h2><p><?= $w('The numbers tell you which squares to fill. A first lesson takes one minute.') ?></p><noscript><?= $w('Please turn on JavaScript to play.') ?></noscript></div></div></div>
      <div class="shell nono" id="stage"></div>
    <?php else: ?><div class="shell" id="stage"><noscript><?= $w('Please turn on JavaScript to play.') ?></noscript></div><?php endif; ?>
    </div>
    <div class="gside">
      <?php if (in_array($s, ['solitaire', 'ludo', 'sudoku', 'chess', 'minesweeper', 'carrom'], true)): ?><section class="scard" id="extra"><div class="shead"><h2><?= $w(['ludo' => 'Best move puzzles', 'chess' => 'Play', 'minesweeper' => 'Play', 'carrom' => 'Play'][$s] ?? 'Levels') ?></h2></div></section><?php endif; ?>
      <?php if ($kinds): $k = isset($kinds[$s]) ? $s : array_key_first($kinds); ?><section class="scard today" id="today"><h2><?= $w("Today's puzzle") ?></h2><a href="<?= e($kinds[$k][1]) ?>"><img src="<?= e(thumb(game($k))) ?>" alt="" width="56" height="56"><div><b><?= e($kinds[$k][0]) ?></b><span><?= $w('New today, the same for everyone') ?></span></div><?= PLAY ?></a><div class="needjs"><div class="wk" aria-hidden="true"></div><p class="stk"></p></div></section><?php endif; ?>
      <section class="scard" id="recsec"><h2><?= $w('Your record') ?></h2><div id="rec"><p class="soft"><?= $w('Finish a game to see your record here.') ?></p></div><?php if (!$up && !$sand): ?><p class="dareinfo" id="dareinfo" hidden></p><button class="btn alt small needjs" id="dare" type="button"><?= $w('Challenge a friend') ?></button><?php endif; ?></section>
    </div>
  </div>
</div>
<div class="wrap">
  <section id="badsec" class="needjs" hidden><div class="sec"><h2><?= $w('Badges') ?></h2><span id="badn"></span></div><ul class="gbadges" id="gbadges"></ul></section>
  <div class="article">
    <div>
      <section class="intro"><?= md($game['intro']) ?></section>
      <div class="tabs needjs" role="tablist" aria-label="About <?= e($game['name']) ?>"><button type="button" role="tab" id="tab1" aria-controls="howto" aria-selected="true"><?= $w('How to play') ?></button><?php if ($tips): ?><button type="button" role="tab" id="tab2" aria-controls="tips" aria-selected="false" tabindex="-1"><?= $w('Tips') ?></button><?php endif; if ($faq): ?><button type="button" role="tab" id="tab3" aria-controls="faq" aria-selected="false" tabindex="-1"><?= $w('Questions') ?></button><?php endif; ?></div>
      <section id="howto" class="tp on" role="tabpanel" aria-labelledby="tab1"><h2><?= $w("How to play $en") ?></h2><?= $steps ?><?= md($game['howto']) ?></section>
      <?php if ($tips): ?><section id="tips" class="tp" role="tabpanel" aria-labelledby="tab2"><h2><?= $w("$en tips") ?></h2><?= md($game['tips']) ?></section><?php endif; ?>
      <?php if ($faq): ?><section id="faq" class="tp" role="tabpanel" aria-labelledby="tab3"><h2><?= $w("Questions about $en") ?></h2><?php foreach ($faq as [$a, $b]): ?><details><summary><?= e($a) ?></summary><?= md($b) ?></details><?php endforeach; ?></section><?php endif; ?>
      <?= ad('game') ?>
    </div>
    <div>
      <?php if ($x = guides()[$s] ?? null): ?><section><h2>Go deeper</h2><?= guide_card((string)$s, $x) ?></section><?php endif; ?>
      <section id="keysec" hidden><h2><?= $w('Keyboard') ?></h2><p id="keys"></p></section>
    </div>
  </div>
  <?php if ($s === 'nonogram') { require_once APP . '/lib/nonopages.php'; echo nono_links('', $lang); } ?>
  <?php if ($rel): ?><section><div class="sec"><h2><?= $w('Related games') ?></h2></div><div class="relrow"><?php foreach (array_slice($rel, 0, 6) as $x): ?><a href="/games/<?= e($x['slug']) ?>"><img src="<?= e(thumb($x)) ?>" alt="" width="64" height="64" loading="lazy"><b><?= e($x['name']) ?></b></a><?php endforeach; ?></div></section><?php endif; ?>
</div>
<?php
$og = "assets/og/$s.png"; $first = $cats[0];
$ld = [crumbs([['Home', '/'], [CATS[$first]['name'] . ' games', "/category/$first"], [$game['name'], $p]]), ['@type' => 'VideoGame', 'name' => $game['name'], 'description' => $game['meta'], 'url' => url($p), 'inLanguage' => $lang, 'image' => url(is_file(ROOT . "/$og") ? "/$og" : thumb($game)), 'gamePlatform' => 'Web browser', 'applicationCategory' => 'GameApplication', 'operatingSystem' => 'Any', 'genre' => array_map(fn($c) => CATS[$c]['name'], $cats), 'publisher' => ['@type' => 'Organization', 'name' => SITE], 'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'INR', 'availability' => 'https://schema.org/InStock']]];
if ($faq) $ld[] = ['@type' => 'FAQPage', 'mainEntity' => array_map(fn($x) => ['@type' => 'Question', 'name' => $x[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => md($x[1])]], $faq)];
$names = ['solitaire' => 'Play Solitaire online free: Klondike, Spider, FreeCell', 'ludo' => 'Play Ludo online free: computer, friends or 2 v 2', 'sudoku' => 'Play Sudoku online free: Beginner to Master, Killer and more', '2048' => 'Play 2048 online free with undo', 'chess' => 'Play Chess online free: computer, friends and puzzles', 'nonogram' => 'Play Nonogram online free: 5×5 to 30×30 puzzles',
    'carrom' => 'Play Carrom online free: friends, teams and 100 shots', 'snakes-ladders' => 'Play Snakes and Ladders online free: 2 to 4 players', 'minesweeper' => 'Play Minesweeper online free: no guessing, friends, daily', 'memory-match' => 'Play Memory Match online free: 6 to 15 pairs', 'word-search' => 'Play Word Search online free: 14 themes', 'rummy' => 'Play Rummy online free: 13 cards against the computer', 'checkers' => 'Play Checkers online free: computer or 2 players', 'four-in-a-row' => 'Play Four in a Row online free: computer or 2 players', 'block-puzzle' => 'Play Block Puzzle online free: fit shapes, clear lines', 'water-sort' => 'Play Water Sort online free: every puzzle solvable', 'sand-rangoli' => 'Play Sand Rangoli online free: sand art and colour sorting'];
render(['lang' => $lang, 'langs' => $s === 'nonogram' ? ['en' => '/games/nonogram', 'hi' => '/hi/games/nonogram', 'x-default' => '/games/nonogram'] : [], 'full' => $lang === 'hi' && ($names[$s] = $hi['title'] . ' | ' . SITE), 'title' => $names[$s] ?? 'Play ' . $game['name'] . ' online free', 'desc' => $game['meta'], 'nav' => 'games', 'play' => true, 'class' => 'gamepage', 'ads' => true, 'image' => $lang === 'hi' ? '/assets/og/nonogram-hi.png' : (is_file(ROOT . "/$og") ? "/$og" : $game['thumb']), 'ld' => $ld,
    'css' => $up ? [] : ["$dir/game.css"], 'js' => $sand ? ['assets/plus.js', "$dir/game.js"] : ($up ? ['assets/wide.js', 'assets/plus.js', 'assets/frame.js'] : array_merge(['assets/wide.js', 'assets/shell.js', 'assets/plus.js'], game_scripts($dir, ['levels', 'art', 'store', 'lang', 'view', 'hints', 'lessons', 'maker', 'hub']), ["$dir/game.js"])), 'data' => ['game' => $s, 'name' => $game['name'], 'now' => today(), 'thumb' => thumb($game), 'dailies' => array_map(fn($k, $x) => [$k, $x[0], $x[1]], array_keys($kinds), $kinds), 'files' => $files] + ($sand ? ['frame' => "/games/$s/play"] : []) + ($s === 'nonogram' ? ['from' => DAILY_FROM, 'lang' => $lang] : []) + (in_array($s, ['ludo', 'sudoku', 'chess', 'minesweeper', 'carrom'], true) ? ['online' => setting($s . '_online') === '1'] : [])], ob_get_clean());
