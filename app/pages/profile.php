<?php defined('APNE') || exit;
require APP . '/lib/play.php';
$u = user(); $list = []; foreach (games(true) as $g) $list[] = ['slug' => $g['slug'], 'name' => $g['name'], 'thumb' => thumb($g), 'visible' => (int)$g['visible']];
ob_start(); ?>
<div class="wrap">
  <div class="phead"><img src="<?= asset('assets/avatars/' . ($u['avatar'] ?? 'pawn') . '.svg') ?>" alt="" width="84" height="84"><div><h1><?= e($u['name'] ?? 'Guest player') ?></h1><p class="soft"><?= $u ? 'Playing since ' . date('F Y', strtotime($u['created_at'])) : 'Progress is saved in this browser only.' ?></p></div></div>
  <?php if ($u): ?><div class="row"><a class="btn alt small" href="/settings">Settings</a><form method="post" action="/logout"><?= csrf_field() ?><button class="btn alt small" id="logout">Log out</button></form></div>
  <?php else: ?><div class="join"><p>Create a free account to keep your scores, saved games and streak on every device.</p><div class="row"><a class="btn" href="/signup">Sign up</a><a class="btn alt" href="/login">Log in</a></div></div><?php endif; ?>
  <section><h2>Progress</h2><div class="stats big" id="totals"></div></section>
</div>
<div class="daily"><div class="wrap"><div><h2 id="stitle">Daily streak</h2><p id="dtext">Solve the Daily Sudoku on days in a row.</p><a class="btn" id="dbtn" href="/daily">Play today's puzzle</a></div><div class="week" id="week" aria-label="Your last seven days"></div></div></div>
<div class="wrap">
  <section><h2>Badges</h2><div class="badges" id="badges"></div></section>
  <section><h2>Your games</h2><div id="gstats"></div></section>
</div>
<?php render(['title' => 'Your profile', 'noindex' => true, 'private' => true, 'nav' => 'profile', 'js' => ['assets/home.js', 'assets/profile.js'], 'data' => ['games' => $list, 'today' => today(), 'account' => $u ? account_data((int)$u['id']) : null]], ob_get_clean());
