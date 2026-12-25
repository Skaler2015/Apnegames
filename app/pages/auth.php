<?php defined('APNE') || exit;
session_open(); require APP . '/lib/mail.php';
$err = null; $u = user();
$head = ['private' => true, 'noindex' => $p !== '/signup' && $p !== '/login', 'nav' => 'profile'];
$field = fn(string $label, string $name, string $type, string $auto, string $value = '', string $more = '') => "<label>$label<input name=\"$name\" type=\"$type\" autocomplete=\"$auto\" value=\"" . e($value) . "\" required $more></label>";
$pass = fn(string $label, string $name, string $auto) => "<label>$label<span class=\"pw\"><input name=\"$name\" type=\"password\" autocomplete=\"$auto\" required minlength=\"" . ($auto === 'new-password' ? 8 : 1) . "\" maxlength=\"72\"><button type=\"button\" data-eye aria-label=\"Show password\">Show</button></span></label>";
$show = function (string $title, string $desc, string $lead, string $form, string $foot = '') use (&$err, $head, $p) {
    render($head + ['title' => $title, 'desc' => $desc], '<div class="wrap narrow"><h1>' . $title . '</h1><p class="lead">' . $lead . '</p>' . ($err ? '<p class="msg bad" role="alert">' . e($err) . '</p>' : '') . ($form ? '<form method="post" class="form" action="' . $p . '">' . csrf_field() . $form . '</form>' : '') . $foot . '</div>');
};
if (is_post()) csrf_check();

if ($p === '/logout') {
    if (is_post()) { $_SESSION = []; session_destroy(); setcookie('apne_sid', '', ['expires' => 1, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax']); }
    redirect('/');
}
if ($u && $p !== '/verify') redirect('/profile');

if ($p === '/signup') {
    if (is_post()) {
        $name = post('name', 40); $mail = strtolower(post('email', 190)); $pw = secret_post('password');
        if (mb_strlen($name) < 2) $err = 'Please enter your name.'; elseif (!valid_email($mail)) $err = 'Please enter a valid email address.';
        elseif ($err = password_problem($pw, secret_post('password2'))) ; elseif (post('adult') !== '1') $err = 'Please confirm that you are 18 or older. You can play every game without an account.'; elseif (!allow('signup:' . ip(), 10, 3600)) $err = 'Too many sign-ups from your network. Please try again in an hour.';
        else {
            /* the account is created only after the code is confirmed; an address that already has one gets a notice instead, so nobody can test who is registered */
            $notice = val('SELECT 1 FROM users WHERE email = ?', [$mail]) ? ['You already have an Apne Games account', "Someone tried to sign up with this email address, but it already has an account.\n\nIf it was you, log in at " . url('/login') . " or reset your password at " . url('/forgot') . ".\n\nIf it was not you, you can ignore this email."] : null;
            $err = otp_send('signup', $mail, ['name' => $name, 'hash' => password_hash($pw, PASSWORD_DEFAULT)] + ($notice ? ['notice' => $notice] : []), $notice);
            if (!$err) redirect('/verify');
        }
    }
    $show('Create your account', 'Create a free Apne Games account to keep your scores, saved games and streak on every device.', 'Keep your scores and saved games on every device. It is free, and your progress in this browser comes with you.',
        $field('Name', 'name', 'text', 'nickname', post('name', 40), 'minlength="2" maxlength="40"') . $field('Email', 'email', 'email', 'email', post('email', 190), 'maxlength="190"') . $pass('Password', 'password', 'new-password') . $pass('Password again', 'password2', 'new-password') . '<small>At least 8 characters.</small><label class="tick"><input type="checkbox" name="adult" value="1" required' . (post('adult') === '1' ? ' checked' : '') . '>I am 18 or older.</label><small>Under 18? Every game works without an account.</small><p class="soft" id="codenote">We\'ll email you a 6-digit code to verify your address.</p><button class="btn" aria-describedby="codenote">Send code</button>',
        '<p>Already have an account? <a href="/login">Log in</a></p><p class="soft">By signing up you agree to the <a href="/terms">Terms</a> and the <a href="/privacy">Privacy Policy</a>.</p>');
}
if ($p === '/login') {
    if (is_post()) {
        $mail = strtolower(post('email', 190)); $pw = secret_post('password');
        if (!allow('login-ip:' . ip(), 30, 900) || !allow("login:$mail|" . ip(), 8, 900) || !allow("login-all:$mail", 40, 3600)) $err = 'Too many tries. Please wait 15 minutes, or reset your password.';
        else {
            $r = row('SELECT * FROM users WHERE email = ?', [$mail]);
            $ok = password_verify($pw, $r['pass_hash'] ?? '$2y$10$3Y9bSsIvvHC3hP20T9nBlO3USWR/CsAcSMkE7BHdnxgen8pVL9Q7C');
            if (!$r || !$ok) $err = 'The email or password is not right.'; elseif ($r['status'] !== 'active') $err = 'This account is blocked. Please contact support@apnegames.com.';
            else {
                if (password_needs_rehash($r['pass_hash'], PASSWORD_DEFAULT)) q('UPDATE users SET pass_hash = ? WHERE id = ?', [password_hash($pw, PASSWORD_DEFAULT), $r['id']]);
                unlimit("login:$mail|" . ip()); login_user($r); flash('Welcome back, ' . $r['name'] . '.'); redirect('/profile');
            }
        }
    }
    $show('Log in', 'Log in to Apne Games to continue your saved games and see your scores and streak on any device.', 'Continue your games from any device.', $field('Email', 'email', 'email', 'username', post('email', 190)) . $pass('Password', 'password', 'current-password') . '<button class="btn">Log in</button>', '<p><a href="/forgot">Forgot your password?</a></p><p>New here? <a href="/signup">Create an account</a></p>');
}
if ($p === '/forgot') {
    if (is_post()) {
        $mail = strtolower(post('email', 190));
        if (!valid_email($mail)) $err = 'Please enter a valid email address.';
        else { $known = (bool)val("SELECT 1 FROM users WHERE email = ? AND status = 'active'", [$mail]); $err = otp_send('reset', $mail, $known ? [] : ['silent' => 1], null, !$known); if (!$err) redirect('/verify'); }
    }
    $show('Reset your password', '', 'Enter your email. If it has an account, we\'ll send a 6-digit code to reset your password.', $field('Email', 'email', 'email', 'email', post('email', 190)) . '<button class="btn">Send code</button>', '<p><a href="/login">Back to log in</a></p>');
}
if ($p === '/verify') {
    $o = $_SESSION['otp'] ?? null; if (!$o || !in_array($o['purpose'], ['signup', 'reset', 'email'], true)) redirect($u ? '/settings' : '/signup');
    if (is_post()) {
        if (post('do') === 'resend') { $err = otp_resend($o['purpose']); if (!$err) { flash('A new code is on its way.'); redirect('/verify'); } }
        else {
            $r = otp_verify($o['purpose'], preg_replace('/\D/', '', post('code', 12)));
            if (!$r['ok']) $err = $r['error'];
            elseif ($o['purpose'] === 'signup') {
                q('INSERT IGNORE INTO users (name, email, pass_hash) VALUES (?, ?, ?)', [$r['payload']['name'], $r['email'], $r['payload']['hash']]);
                $new = row('SELECT * FROM users WHERE email = ?', [$r['email']]); if (!hash_equals($new['pass_hash'], $r['payload']['hash'])) redirect('/login');
                login_user($new); flash('Welcome, ' . $new['name'] . '. Your account is ready.'); redirect('/profile');
            } elseif ($o['purpose'] === 'reset') { $_SESSION['reset'] = ['email' => $r['email'], 'until' => time() + 900]; redirect('/reset'); }
            else {
                if (!$u || (int)($r['payload']['uid'] ?? 0) !== (int)$u['id']) redirect('/login');
                if (val('SELECT 1 FROM users WHERE email = ?', [$r['email']])) { flash('That email is already used by another account.', 'bad'); redirect('/settings'); }
                q('UPDATE users SET email = ? WHERE id = ?', [$r['email'], $u['id']]); flash('Your email has been changed.'); redirect('/settings');
            }
        }
    }
    $o = $_SESSION['otp'] ?? $o; $wait = max(0, 60 - (time() - $o['sent']));
    $show('Enter your code', '', ($o['purpose'] === 'reset' ? 'If there is an account for <b>' . e(mask_email($o['email'])) . '</b>, a six-digit code has been sent to it.' : 'We sent a six-digit code to <b>' . e(mask_email($o['email'])) . '</b>.') . ' It works for 10 minutes.',
        '<label>Six-digit code<input class="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" required autofocus></label><button class="btn">Confirm</button>',
        '<form method="post" class="form" action="/verify">' . csrf_field() . '<input type="hidden" name="do" value="resend"><button class="btn alt" data-wait="' . $wait . '">Send a new code</button></form><p class="soft">Cannot find it? Look in your spam folder.</p>');
}
if ($p === '/reset') {
    $z = $_SESSION['reset'] ?? null; if (!$z || $z['until'] < time()) { unset($_SESSION['reset']); redirect('/forgot'); }
    if (is_post()) {
        $pw = secret_post('password');
        if (!($err = password_problem($pw, secret_post('password2')))) {
            q('UPDATE users SET pass_hash = ?, sess_ver = sess_ver + 1 WHERE email = ?', [password_hash($pw, PASSWORD_DEFAULT), $z['email']]); unset($_SESSION['reset']);
            $r = row("SELECT * FROM users WHERE email = ? AND status = 'active'", [$z['email']]); if (!$r) redirect('/login');
            login_user($r); flash('Your password has been changed.'); redirect('/profile');
        }
    }
    $show('Choose a new password', '', 'You will be logged out on all other devices.', $pass('New password', 'password', 'new-password') . $pass('New password again', 'password2', 'new-password') . '<button class="btn">Save password</button>');
}
