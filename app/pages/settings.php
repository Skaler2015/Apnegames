<?php defined('APNE') || exit;
const AVATARS = ['pawn', 'knight', 'heart', 'die', 'tile', 'moon'];
require_once APP . '/lib/play.php'; session_open(); $u = user(); if (!$u) redirect('/login'); $id = (int)$u['id'];
if (is_post()) {
    csrf_check(); $do = post('do'); $go = function (string $m, string $t = 'bad') { flash($m, $t); redirect('/settings'); };
    if ($do === 'profile') {
        $n = post('name', 40); if (mb_strlen($n) < 2) $go('Please enter a name with at least 2 characters.'); $a = post('avatar'); if (!in_array($a, AVATARS, true)) $a = $u['avatar'];
        q('UPDATE users SET name = ?, avatar = ? WHERE id = ?', [$n, $a, $id]); $go('Your profile has been saved.', 'good');
    }
    if ($do === 'board' && board_ready()) {
        $back = post('back') === '1'; $done = function (string $m, string $t = 'good') use ($back) { flash($m, $t); redirect($back ? '/leaderboard' : '/settings#board'); };
        if (!allow("board:$id", 10, 3600)) $done('Too many changes. Please wait an hour.', 'bad'); if (post('agree') !== '1') $done('Please tick the box to show your name.', 'bad');
        if ($x = board_join($id, post('board', 60))) $done($x, 'bad'); $done('Your name is now on the leaderboard.');
    }
    if ($do === 'unboard' && board_ready()) { q('DELETE FROM board_players WHERE user_id = ? AND hidden = 0', [$id]); flash('Your name is no longer shown on the leaderboard.'); redirect('/settings#board'); }
    if (!allow("pwcheck:$id", 8, 900)) $go('Too many tries. Please wait 15 minutes.');
    if (!password_verify(secret_post('current'), $u['pass_hash'])) $go('Your current password is not right.');
    unlimit("pwcheck:$id");
    if ($do === 'password') {
        $pw = secret_post('password'); if ($m = password_problem($pw, secret_post('password2'))) $go($m);
        q('UPDATE users SET pass_hash = ?, sess_ver = sess_ver + 1 WHERE id = ?', [password_hash($pw, PASSWORD_DEFAULT), $id]); login_user(row('SELECT * FROM users WHERE id = ?', [$id])); $go('Your password has been changed. Other devices have been logged out.', 'good');
    }
    if ($do === 'email') {
        $m = strtolower(post('email', 190)); if (!valid_email($m)) $go('Please enter a valid email address.'); if ($m === $u['email']) $go('That is already your email.');
        require APP . '/lib/mail.php'; $taken = (bool)val('SELECT 1 FROM users WHERE email = ?', [$m]);
        if ($x = otp_send('email', $m, ['uid' => $id] + ($taken ? ['silent' => 1] : []), null, $taken)) $go($x); redirect('/verify');
    }
    if ($do === 'delete') {
        if (post('sure') !== '1') $go('Please tick the box to confirm.');
        q('DELETE FROM users WHERE id = ?', [$id]); q('DELETE FROM otps WHERE email = ?', [$u['email']]); $_SESSION = []; session_regenerate_id(true); flash('Your account and all its data have been deleted.'); redirect('/');
    }
    redirect('/settings');
}
$pw = fn(string $l, string $n, string $a) => "<label>$l<span class=\"pw\"><input type=\"password\" name=\"$n\" autocomplete=\"$a\" required maxlength=\"72\"><button type=\"button\" data-eye aria-label=\"Show password\">Show</button></span></label>";
ob_start(); ?>
<div class="wrap narrow">
  <h1>Settings</h1>
  <form method="post" class="form panel"><?= csrf_field() ?><h2>Profile</h2><label>Name<input name="name" value="<?= e($u['name']) ?>" required minlength="2" maxlength="40" autocomplete="nickname"></label>
    <fieldset><legend>Picture</legend><div class="avs"><?php foreach (AVATARS as $a): ?><label><input type="radio" name="avatar" value="<?= $a ?>"<?= $a === $u['avatar'] ? ' checked' : '' ?>><img src="<?= asset("assets/avatars/$a.svg") ?>" alt="<?= ucfirst($a) ?>" width="60" height="60"></label><?php endforeach; ?></div></fieldset><button class="btn" name="do" value="profile">Save profile</button></form>
  <?php if (board_ready()): $b = board_player($id); ?><form method="post" class="form panel" id="board"><?= csrf_field() ?><h2>Leaderboard</h2>
    <?php if ($b && $b['hidden']): ?><p>Your name was removed from the leaderboard. If you think this is a mistake, please <a href="/contact">contact us</a>.</p>
    <?php else: ?><p><?= $b ? 'Everyone can see the name below, your picture and your results.' : 'You are not listed on the <a href="/leaderboard">leaderboard</a>. If you join, everyone can see the name you type here, your picture and your results.' ?> Your email is never shown.</p><label>Public name<input name="board" value="<?= e($b['name'] ?? '') ?>" required minlength="2" maxlength="20" autocomplete="off"></label><label class="tick"><input type="checkbox" name="agree" value="1" required<?= $b ? ' checked' : '' ?>>Show this name and my results to everyone</label><div class="row"><button class="btn" name="do" value="board"><?= $b ? 'Save public name' : 'Join the leaderboard' ?></button><?php if ($b): ?><button class="btn alt" name="do" value="unboard" formnovalidate>Leave the leaderboard</button><?php endif; ?></div><?php endif; ?></form><?php endif; ?>
  <form method="post" class="form panel"><?= csrf_field() ?><h2>Email</h2><p>Your email is <b><?= e($u['email']) ?></b>. We will send a code to the new one.</p><label>New email<input type="email" name="email" required maxlength="190" autocomplete="email"></label><?= $pw('Current password', 'current', 'current-password') ?><button class="btn" name="do" value="email">Change email</button></form>
  <form method="post" class="form panel"><?= csrf_field() ?><h2>Password</h2><?= $pw('Current password', 'current', 'current-password') . $pw('New password', 'password', 'new-password') . $pw('New password again', 'password2', 'new-password') ?><button class="btn" name="do" value="password">Change password</button></form>
  <form method="post" class="form panel danger"><?= csrf_field() ?><h2>Delete account</h2><p>This removes your account, scores, saved games and streak. It cannot be undone.</p><?= $pw('Current password', 'current', 'current-password') ?><label class="tick"><input type="checkbox" name="sure" value="1" required>Yes, delete everything</label><button class="btn red" name="do" value="delete">Delete my account</button></form>
</div>
<?php render(['title' => 'Settings', 'noindex' => true, 'private' => true, 'nav' => 'profile'], ob_get_clean());
