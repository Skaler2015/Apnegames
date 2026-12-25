<?php defined('APNE') || exit;
require APP . '/lib/play.php';
$u = user(); $list = []; foreach (games(true) as $g) $list[] = ['slug' => $g['slug'], 'name' => $g['name'], 'thumb' => thumb($g), 'visible' => (int)$g['visible']];
ob_start(); ?>
<div class="wrap">
  <div class="phead"><img src="<?= asset('assets/avatars/' . ($u['avatar'] ?? 'pawn') . '.svg') ?>" alt="" width="84" height="84"><div><h1><?= e($u['name'] ?? 'Guest player') ?></h1><p class="soft"><?= $u ? 'Playing since ' . date('F Y', strtotime($u['created_at'])) : 'Saved in this browser.' ?></p></div></div>
  <?php if ($u): ?><div class="row"><a class="btn alt small" href="/settings">Settings</a><form method="post" action="/logout"><?= csrf_field() ?><button class="btn alt small" id="logout">Log out</button></form></div>
  <?php else: ?><div class="join"><p>Saved in this browser. Sign up free to keep it on every device.</p><div class="row"><a class="btn" href="/signup">Sign up</a><a class="btn alt" href="/login">Log in</a></div></div><?php endif; ?>
  <section><h2>Progress</h2><div class="stats big" id="totals"></div></section>
  <div class="join" id="appcard" hidden><h2>Keep Apne Games on your phone</h2><p>Add the icon to your home screen. Games you have opened before also start without the internet.</p><button class="btn" type="button">Add to Home Screen</button></div>
</div>
<div class="daily"><div class="wrap"><div><h2 id="stitle">Daily streak</h2><p id="dtext">Solve at least one daily puzzle on days in a row.</p><div class="row"><a class="btn" href="/daily">Play today's puzzles</a><?php if (board_ready()): ?><a class="btn alt" href="/leaderboard">Leaderboard</a><?php endif; ?></div></div><div class="week" id="week" aria-label="Your last seven days"></div></div></div>
<div class="wrap">
  <section><h2>Daily puzzles</h2><div class="stats" id="dtotals"></div></section>
  <section><h2>Badges <span class="soft" id="bcount"></span></h2><div class="badges" id="badges"></div></section>
  <section><h2>Your games</h2><div id="gstats"></div></section>
</div>
<?php render(['title' => 'Your profile', 'noindex' => true, 'private' => true, 'nav' => 'profile', 'js' => ['assets/home.js', 'assets/profile.js'], 'data' => ['games' => $list, 'today' => today(), 'kinds' => array_map(fn($k, $x) => [$k, $x[0], $x[1]], array_keys(daily_kinds()), daily_kinds()), 'account' => $u ? account_data((int)$u['id']) : null]], ob_get_clean());
