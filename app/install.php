<?php
declare(strict_types=1);
defined('APNE') || exit;
/* First-time setup. index.php only opens this file while the config file does not exist. */
session_open(); require APP . '/lib/mail.php';
$in = fn(string $k, int $n = 190) => post($k, $n);
$dbc = fn() => ['db_host' => $in('db_host') ?: 'localhost', 'db_name' => $in('db_name'), 'db_user' => $in('db_user'), 'db_pass' => secret_post('db_pass')];
$smtp = fn() => ['host' => $in('smtp_host'), 'port' => (int)$in('smtp_port'), 'secure' => $in('smtp_secure') === 'tls' ? 'tls' : 'ssl', 'user' => $in('smtp_user'), 'pass' => secret_post('smtp_pass'), 'from' => $in('smtp_from')];
$dbError = function (Throwable $e): string { $m = $e->getMessage(); return str_contains($m, '1045') ? 'The database user name or password is not right.' : (str_contains($m, '1049') || str_contains($m, '1044') ? 'That database was not found, or the user has no access to it.' : (str_contains($m, '2002') ? 'The database server did not answer. On Hostinger the host is usually localhost.' : 'Could not connect: ' . mb_substr($m, 0, 160))); };
$need = [['PHP 8.0 or newer', PHP_VERSION_ID >= 80000, 'You have ' . PHP_VERSION], ['Database support (pdo_mysql)', extension_loaded('pdo_mysql'), ''], ['Secure email (openssl)', extension_loaded('openssl'), ''], ['Text support (mbstring)', extension_loaded('mbstring'), ''], ['ZIP support (zip)', class_exists('ZipArchive'), ''], ['The app folder can be written to', is_writable(ROOT . '/app'), ''], ['The storage folder can be written to', is_writable(ROOT . '/storage'), ''], ['The gamefiles folder can be written to', is_writable(ROOT . '/gamefiles'), '']];
$ready = !in_array(false, array_column($need, 1), true);
$fail = null;
if (is_post()) {
    $do = post('do'); $ajax = $do !== 'install';
    if (!hash_equals($_SESSION['csrf'] ?? 'x', (string)($_POST['csrf'] ?? ''))) { if ($ajax) json_out(['ok' => false, 'error' => 'The page expired. Reload it and try again.']); $fail = 'The page expired. Please try again.'; }
    if ($do === 'testdb') { try { $p = connect($dbc()); $v = $p->query('SELECT VERSION()')->fetchColumn(); json_out(['ok' => true, 'message' => "Connected. Server version $v."]); } catch (Throwable $e) { json_out(['ok' => false, 'error' => $dbError($e)]); } }
    if ($do === 'testmail') {
        if (($_SESSION['mails'] = ($_SESSION['mails'] ?? 0) + 1) > 15) json_out(['ok' => false, 'error' => 'Too many test emails. Reload the page later.']);
        $to = $in('admin_email'); if (!valid_email($to)) json_out(['ok' => false, 'error' => 'Fill in the admin email first. The test is sent there.']); if (!valid_email($in('smtp_from'))) json_out(['ok' => false, 'error' => 'The sender email is not valid.']);
        $x = send_mail($to, 'Test email from Apne Games', "This is a test. If you can read it, your email settings work.", null, $smtp()); json_out($x ? ['ok' => false, 'error' => 'Not sent: ' . $x] : ['ok' => true, 'message' => "Sent to $to. Please check your inbox and spam folder."]);
    }
    if (!$fail) {
        $name = $in('admin_name', 40); $mail = strtolower($in('admin_email')); $pw = secret_post('admin_pass'); $s = $smtp();
        if (!$ready) $fail = 'Please fix the items marked in red first.'; elseif ($in('db_name') === '' || $in('db_user') === '') $fail = 'Please fill in the database name and user.';
        elseif ($s['host'] === '' || $s['port'] < 1 || $s['user'] === '' || $s['pass'] === '' || !valid_email($s['from'])) $fail = 'Please fill in all the email settings.';
        elseif (mb_strlen($name) < 2 || !valid_email($mail)) $fail = 'Please fill in the admin name and a valid email.'; elseif (strlen($pw) < 10) $fail = 'Use at least 10 characters for the admin password.'; elseif ($x = password_problem($pw, secret_post('admin_pass2'))) $fail = $x;
        else try {
            $pdo = connect($dbc());
            foreach (require APP . '/data/schema.php' as $sql) $pdo->exec($sql);
            $key = bin2hex(random_bytes(32)); $run = function (string $sql, array $a) use ($pdo) { $pdo->prepare($sql)->execute($a); };
            foreach (require APP . '/data/games.php' as $i => $g) $run('INSERT IGNORE INTO games (slug, name, type, cats, tagline, meta, intro, howto, tips, faq, thumb, color, dark, sort) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [$g['slug'], $g['name'], 'builtin', $g['cats'], $g['tagline'], $g['meta'], $g['intro'], $g['howto'], $g['tips'], $g['faq'], $g['thumb'] ?? "gamefiles/{$g['slug']}/thumb.svg", $g['color'], $g['dark'], ($i + 1) * 10]);
            foreach (require APP . '/data/pages.php' as $k => [$t, $m, $b]) $run('INSERT IGNORE INTO pages (slug, title, meta, body) VALUES (?,?,?,?)', [$k, $t, $m, $b]);
            $set = ['home_title' => 'Apne Games: free online card, puzzle and board games', 'home_desc' => 'Play free card, board and puzzle games in your browser: Solitaire, Ludo, Carrom, Rummy, Chess, Sudoku and more. No download, no account needed.', 'smtp_host' => $s['host'], 'smtp_port' => (string)$s['port'], 'smtp_secure' => $s['secure'], 'smtp_user' => $s['user'], 'smtp_pass' => seal($s['pass'], $key), 'smtp_from' => $s['from'], 'ads_on' => '0', 'notice_on' => '0', 'maintenance' => '0', 'schema' => '3', 'ludo_online' => '1', 'sudoku_online' => '1', 'chess_online' => '1', 'minesweeper_online' => '1', 'carrom_online' => '1', 'nonogram_solves' => '1'];
            foreach ($set as $k => $v) $run('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', [$k, $v]);
            $run('INSERT INTO admins (name, email, pass_hash) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), pass_hash = VALUES(pass_hash), sess_ver = sess_ver + 1', [$name, $mail, password_hash($pw, PASSWORD_DEFAULT)]);
            $host = preg_match('/^[a-z0-9.-]+(:\d+)?$/i', $_SERVER['HTTP_HOST'] ?? '') ? $_SERVER['HTTP_HOST'] : 'apnegames.com';
            $conf = $dbc() + ['app_key' => $key, 'site_url' => (is_https() || $host === 'apnegames.com' ? 'https://' : 'http://') . $host, 'installed_at' => date('c')];
            /* writing this file is what locks the installer */
            $tmp = CONFIG . '.tmp'; if (file_put_contents($tmp, "<?php\ndefined('APNE') || exit;\nreturn " . var_export($conf, true) . ";\n", LOCK_EX) === false || !rename($tmp, CONFIG)) throw new RuntimeException('Could not write the config file.');
            @chmod(CONFIG, 0600); if (function_exists('opcache_invalidate')) @opcache_invalidate(CONFIG, true); $_SESSION = []; session_destroy();
            render(['title' => 'Installed', 'noindex' => true, 'bare' => true, 'nojs' => true], '<div class="wrap narrow center"><img src="' . asset('assets/logo.svg') . '" width="96" height="96" alt=""><h1>Your site is ready</h1><p>The installer is now locked. Log in to the admin panel with the email and password you just chose.</p><div class="row mid"><a class="btn" href="/">Open the site</a><a class="btn alt" href="/admin">Admin panel</a></div></div>');
        } catch (PDOException $e) { error_log((string)$e); $fail = $dbError($e); } catch (RuntimeException $e) { $fail = $e->getMessage(); }
    }
}
$v = fn(string $k, string $d = '') => e(post($k, 190) ?: $d);
$f = fn(string $label, string $k, string $d = '', string $type = 'text', string $more = '') => "<label>$label<input id=\"$k\" name=\"$k\" type=\"$type\" value=\"" . $v($k, $d) . "\" required autocapitalize=\"none\" autocomplete=\"off\" spellcheck=\"false\" $more></label>";
$pw = fn(string $label, string $k) => "<label>$label<span class=\"pw\"><input id=\"$k\" name=\"$k\" type=\"password\" required autocomplete=\"new-password\"><button type=\"button\" data-eye aria-label=\"Show password\">Show</button></span></label>";
ob_start(); ?>
<div class="wrap narrow"><div class="phead"><img src="<?= asset('assets/logo.svg') ?>" alt="" width="64" height="64"><div><h1>Set up Apne Games</h1></div></div>
<p class="lead">Fill in the three parts below. This page locks itself when you finish.</p>
<?php if ($fail): ?><p class="msg bad" role="alert"><?= e($fail) ?></p><?php endif; ?>
<section class="panel"><h2>Server check</h2><ul class="checks"><?php foreach ($need as [$n, $ok, $x]): ?><li class="<?= $ok ? 'ok' : 'no' ?>"><?= e($n) ?><?= $ok ? '' : ': not ready. ' . e($x) ?></li><?php endforeach; ?></ul></section>
<form method="post" class="form" id="setup"><?= csrf_field() ?><input type="hidden" name="do" value="install">
<div class="form panel"><h2>1. Database</h2><p>Copy these from Hostinger, Databases, MySQL databases.</p><?= $f('Database host', 'db_host', 'localhost') . $f('Database name', 'db_name', '', 'text', 'placeholder="u123456789_games"') . $f('Database user', 'db_user', '', 'text', 'placeholder="u123456789_games"') . $pw('Database password', 'db_pass') ?><button type="button" class="btn alt" data-test="testdb">Test connection</button><p class="out" role="status"></p></div>
<div class="form panel"><h2>2. Admin account</h2><p>You will use this to manage the site. A code is sent to this email at every admin login.</p><?= $f('Your name', 'admin_name') . $f('Your email', 'admin_email', '', 'email') . $pw('Password, at least 10 characters', 'admin_pass') . $pw('Password again', 'admin_pass2') ?></div>
<div class="form panel"><h2>3. Email sending</h2><p>These are the usual Hostinger settings. The password is the one of the mailbox.</p><?= $f('SMTP host', 'smtp_host', 'smtp.hostinger.com') . $f('Port', 'smtp_port', '465', 'number') ?><label>Security<select name="smtp_secure"><option value="ssl">SSL (port 465)</option><option value="tls"<?= post('smtp_secure') === 'tls' ? ' selected' : '' ?>>TLS (port 587)</option></select></label><?= $f('Mailbox user', 'smtp_user', 'support@apnegames.com') . $f('Sender email', 'smtp_from', 'support@apnegames.com', 'email') . $pw('Mailbox password', 'smtp_pass') ?><button type="button" class="btn alt" data-test="testmail">Send test email</button><p class="out" role="status"></p></div>
<button class="btn" <?= $ready ? '' : 'disabled' ?>>Install</button></form></div>
<script nonce="<?= nonce() ?>">
document.querySelectorAll('[data-test]').forEach(b => b.onclick = async () => {
  const out = b.nextElementSibling, d = new FormData(document.getElementById('setup')); d.set('do', b.dataset.test); b.disabled = true; out.className = 'out'; out.textContent = 'Please wait...';
  try { const r = await (await fetch('/install', { method: 'POST', body: d })).json(); out.textContent = r.message || r.error; out.className = 'out msg' + (r.ok ? '' : ' bad'); } catch { out.textContent = 'No answer from the server. Try again.'; out.className = 'out msg bad'; } b.disabled = false; });
</script>
<?php
render(['title' => 'Set up Apne Games', 'full' => true, 'noindex' => true, 'bare' => true, 'private' => true, 'data' => ['sw' => false]], ob_get_clean());
