<?php defined('APNE') || exit;
/* Weekly and all-time boards. Only players who agreed and picked a public name are listed. */
require_once APP . '/lib/play.php'; if (!board_ready()) not_found();
$u = user(); $me = $u ? (int)$u['id'] : 0; $mine = $me ? board_player($me) : null;
$by = array_column(games(), 'name', 'slug'); $list = ['daily' => 'Daily puzzles'] + array_filter($by, fn($s) => isset(BOARDS[$s]) || in_array($s, WIN_GAMES, true), ARRAY_FILTER_USE_KEY);
$get = fn(string $k) => is_string($_GET[$k] ?? null) ? $_GET[$k] : ''; $game = $get('game'); if (!isset($list[$game])) $game = 'daily'; $week = $get('time') !== 'all';
$lev = BOARDS[$game] ?? ['' => '']; $v = $get('level'); if (!isset($lev[$v])) $v = (string)array_key_first($lev); $wins = in_array($game, WIN_GAMES, true);
$link = fn(array $x) => '/leaderboard?' . http_build_query(array_filter(['game' => $game, 'level' => $v, 'time' => $week ? '' : 'all', ...$x], fn($s) => $s !== ''), '', '&amp;');
$r = board_rows($game, $v, $week, $me); $from = strtotime(week_of(today())); $head = $game === 'daily' ? ['Daily points', 'Solved'] : ($wins ? ['Points', 'Wins'] : ['Best score', 'Time']);
$rule = $game === 'daily' ? 'Points from Daily Sudoku, Daily Nonogram and Daily Solitaire are added up. Each solution is checked by our server before it counts.'
    : ($wins ? 'Wins against the computer count: ' . (isset(rules($game)['v'][2]) ? 'Easy gives 1 point, Medium 2 and Hard 3.' : 'each one gives 1 point.') . ' Games with friends on one device are left out.' : 'Your best single result counts. With equal scores, the faster player comes first.');
ob_start(); ?>
<div class="wrap narrow board">
  <h1>Leaderboard</h1>
  <form class="form bpick" method="get" action="/leaderboard"><label>Game<select name="game" id="bgame"><?php foreach ($list as $s => $n) echo '<option value="' . e($s) . '"' . ($s === $game ? ' selected' : '') . '>' . e($n) . '</option>'; ?></select></label><?php if (!$week): ?><input type="hidden" name="time" value="all"><?php endif; ?><button class="btn alt" id="bgo">Show</button></form>
  <?php if (count($lev) > 1): ?><nav class="chips" aria-label="Level"><?php foreach ($lev as $k => $n) echo '<a href="' . $link(['level' => (string)$k]) . '"' . ((string)$k === $v ? ' aria-current="page"' : '') . '>' . $n . '</a>'; ?></nav><?php endif; ?>
  <nav class="dtabs" aria-label="Time"><a href="<?= $link(['time' => '']) ?>"<?= $week ? ' aria-current="page"' : '' ?>>This week</a><a href="<?= $link(['time' => 'all']) ?>"<?= $week ? '' : ' aria-current="page"' ?>>All time</a></nav>
  <p class="soft"><?= $week ? date('j F', $from) . ' to ' . date('j F', $from + 6 * 86400) . '. A new week starts on Monday at midnight, India time.' : 'Results since the leaderboard opened.' ?></p>
  <?php if ($r): ?><div class="panel scroll"><table class="btab"><thead><tr><th scope="col">Place</th><th scope="col">Player</th><th scope="col"><?= $head[0] ?></th><th scope="col"><?= $head[1] ?></th></tr></thead><tbody>
  <?php foreach ($r as $x): $is = (int)$x['user_id'] === $me; ?><tr<?= $is ? ' class="me"' : '' ?>><td><b class="pl p<?= min(4, $x['place']) ?>"><?= $x['place'] ?></b></td><th scope="row"><span><img src="<?= asset('assets/avatars/' . $x['avatar'] . '.svg') ?>" alt="" width="34" height="34"><?= e($x['name']) ?><?= $is ? ' <small>You</small>' : '' ?></span></th><td><?= number_format((int)$x['points']) ?></td><td><?= $game === 'daily' || $wins ? (int)$x['extra'] : clock((int)$x['extra']) ?></td></tr><?php endforeach; ?></tbody></table></div>
  <?php else: ?><p class="empty"><?= $week ? 'No results on this board this week.' : 'No results on this board so far.' ?> <?= $game === 'daily' ? '<a href="/daily">Play today\'s puzzle</a>' : '<a href="/games/' . e($game) . '">Play ' . e($by[$game]) . '</a>' ?></p><?php endif; ?>
  <section class="panel form"><h2><?= $mine && !$mine['hidden'] ? 'You are on the leaderboard' : 'Show your name here' ?></h2>
  <?php if (!$u): ?><p>The leaderboard is for players with a free account, because results are checked on our server. Nobody is listed without agreeing first.</p><div class="row"><a class="btn" href="/signup">Sign up</a><a class="btn alt" href="/login">Log in</a></div>
  <?php elseif ($mine && $mine['hidden']): ?><p>Your name was removed from the leaderboard. If you think this is a mistake, please <a href="/contact">contact us</a>.</p>
  <?php elseif ($mine): ?><p>Other people see the name <b><?= e($mine['name']) ?></b>, your picture and your results. You can change the name or leave in <a href="/settings#board">Settings</a>.</p>
  <?php else: ?><p>You are not listed. If you join, everyone can see the name you type here, your picture and your results. Your email is never shown. You can leave at any time.</p>
  <form method="post" action="/settings"><?= csrf_field() ?><input type="hidden" name="back" value="1"><label>Public name<input name="board" required minlength="2" maxlength="20" autocomplete="off" placeholder="Choose any nickname"></label><label class="tick"><input type="checkbox" name="agree" value="1" required>Show this name and my results to everyone</label><button class="btn" name="do" value="board">Join the leaderboard</button></form><?php endif; ?></section>
  <section class="text"><h2>How it works</h2><p><?= $rule ?></p><p>Only games finished while you are logged in count. Impossible scores and times are refused. There are no prizes: the board is just for fun.</p></section>
</div>
<?php render(['title' => 'Leaderboard', 'desc' => 'Weekly and all-time results of Apne Games players who chose to be listed.', 'noindex' => true, 'private' => true, 'nav' => 'board', 'js' => ['assets/board.js']], ob_get_clean());
