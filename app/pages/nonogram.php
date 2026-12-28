<?php defined('APNE') || exit;
/* /games/nonogram/easy, /medium ... /printable */
require_once APP . '/lib/nonopages.php'; $all = nono_pages(); $key = $m[1]; $game = game('nonogram'); if (!isset($all[$key]) || !$game || !$game['visible']) not_found();
$x = $all[$key]; $S = require APP . '/data/nono_sheets.php'; $names = ['Beginner', 'Easy', 'Medium', 'Hard', 'Expert', 'Master']; $print = $key === 'printable'; $by = []; if ($print) foreach ($S['print'] as $s) $by[$s['n']][] = $s;
ob_start(); ?>
<div class="wrap npage">
  <nav class="trail" aria-label="You are here"><a href="/">Home</a> / <a href="/games/nonogram">Nonogram</a> / <?= e($x['name']) ?></nav>
  <div class="nhead"><div>
    <h1><?= e($x['h1']) ?></h1><p class="lead"><?= e($x['lead']) ?></p>
    <?php if ($print): ?><div class="row needjs nprint"><?php foreach ($by as $n => $l): ?><button class="btn" type="button" data-print="<?= $n ?>">Print <?= "{$n}×$n" ?></button><?php endforeach; ?></div><?php endif; ?>
    <div class="row"><a class="btn<?= $print ? ' alt' : '' ?>" href="<?= e(nono_go($x['go'][1])) ?>"><?= e($x['go'][0]) ?></a><a class="btn alt" href="<?= e(nono_go($x['more'][1])) ?>"><?= e($x['more'][0]) ?></a></div>
  </div><?php if (!$print): ?><figure class="fig"><?= nono_svg($S['show'][$key], !empty($x['solved'])) ?><figcaption><?= e($x['sample']) ?></figcaption></figure><?php endif; ?></div>
  <?php if ($print) foreach ($by as $n => $l): $per = [5 => 6, 10 => 4, 15 => 2, 20 => 1][$n]; ?>
  <section class="nset" data-set="<?= $n ?>"><h2><?= "{$n}×$n" ?></h2>
    <?php foreach (array_chunk($l, $per) as $c): ?><div class="nsheet n<?= $n ?>"><p class="nmark"><b>Nonogram <?= "{$n}×$n" ?></b> apnegames.com</p><?php foreach ($c as $s): ?><div><p>No. <?= $s['id'] ?>, <?= $names[$s['level']] ?></p><?= nono_svg($s) ?></div><?php endforeach; ?></div><?php endforeach; ?>
    <details class="nans"><summary>Answers for <?= "{$n}×$n" ?></summary><div class="nsheet ans n<?= $n ?>"><p class="nmark"><b>Answers <?= "{$n}×$n" ?></b> apnegames.com</p><?php foreach ($l as $s): ?><div><p>No. <?= $s['id'] ?></p><?= nono_svg($s, true) ?></div><?php endforeach; ?></div></details>
  </section><?php endforeach; ?>
  <div class="article"><div><section class="ntext"><?= md($x['text']) ?></section><?= ad('game') ?></div>
  <div><section class="nfaq"><h2>Questions</h2><?php foreach ($x['faq'] as [$a, $b]): ?><details><summary><?= e($a) ?></summary><p><?= e($b) ?></p></details><?php endforeach; ?></section><?php if ($g = guides()['nonogram'] ?? null): ?><section><h2>Go deeper</h2><?= guide_card('nonogram', $g) ?></section><?php endif; ?></div></div>
  <?= nono_links($key) ?>
</div>
<?php if ($print): ?><script nonce="<?= nonce() ?>">
document.querySelectorAll('[data-print]').forEach(b => b.onclick = () => { const s = [...document.querySelectorAll('.nset')]; s.forEach(x => x.classList.toggle('go', x.dataset.set === b.dataset.print)); print(); });
addEventListener('beforeprint', () => document.querySelectorAll('.nans').forEach(d => { d.was = d.open; d.open = true; })); addEventListener('afterprint', () => { document.querySelectorAll('.nans').forEach(d => d.open = d.was); document.querySelectorAll('.nset').forEach(x => x.classList.remove('go')); });
</script><?php endif;
$og = ['color' => 'nonogram-color', 'pictures' => 'nonogram-pictures', 'maker' => 'nonogram-maker', 'printable' => 'nonogram-printable'][$key] ?? 'nonogram';
render(['title' => $x['title'], 'desc' => $x['meta'], 'nav' => 'games', 'ads' => true, 'image' => "/assets/og/$og.png", 'css' => ['assets/nonopages.css'],
    'ld' => [crumbs([['Home', '/'], ['Nonogram', '/games/nonogram'], [$x['name'], $p]]), ['@type' => 'WebPage', 'name' => $x['h1'], 'description' => $x['meta'], 'url' => url($p), 'inLanguage' => 'en', 'about' => ['@type' => 'VideoGame', 'name' => 'Nonogram', 'url' => url('/games/nonogram')]], ['@type' => 'FAQPage', 'mainEntity' => array_map(fn($q) => ['@type' => 'Question', 'name' => $q[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $q[1]]], $x['faq'])]]], ob_get_clean());
