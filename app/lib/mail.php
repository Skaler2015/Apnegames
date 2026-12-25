<?php
declare(strict_types=1);
defined('APNE') || exit;
use PHPMailer\PHPMailer\PHPMailer;
require_once APP . '/vendor/PHPMailer/Exception.php';
require_once APP . '/vendor/PHPMailer/PHPMailer.php';
require_once APP . '/vendor/PHPMailer/SMTP.php';

function smtp_settings(): array {
    return ['host' => setting('smtp_host'), 'port' => (int)setting('smtp_port'), 'secure' => setting('smtp_secure'), 'user' => setting('smtp_user'), 'pass' => unseal(setting('smtp_pass')), 'from' => setting('smtp_from')];
}
/** Returns null when sent, or a short reason. */
function send_mail(string $to, string $subject, string $text, ?string $code = null, ?array $smtp = null, ?string $replyTo = null): ?string {
    $s = $smtp ?? smtp_settings();
    $m = new PHPMailer(true);
    try {
        $m->isSMTP(); $m->Host = $s['host']; $m->Port = $s['port']; $m->SMTPAuth = true; $m->Username = $s['user']; $m->Password = $s['pass'];
        $m->SMTPSecure = $s['secure'] === 'tls' ? PHPMailer::ENCRYPTION_STARTTLS : PHPMailer::ENCRYPTION_SMTPS;
        $m->Timeout = 15; $m->getSMTPInstance()->Timelimit = 20; $m->CharSet = 'UTF-8'; $m->XMailer = ' ';
        $m->setFrom($s['from'], SITE); $m->addAddress($to); if ($replyTo) $m->addReplyTo($replyTo);
        $m->Subject = $subject; $m->isHTML(true);
        $body = implode('', array_map(fn($p) => '<p style="margin:0 0 16px">' . nl2br(e($p)) . '</p>', explode("\n\n", $text)));
        $box = $code ? '<p style="margin:0 0 20px;font-size:36px;letter-spacing:10px;font-weight:bold;color:#1b1450;background:#ffe9b0;border-radius:12px;padding:16px;text-align:center">' . e($code) . '</p>' : '';
        $m->Body = '<!DOCTYPE html><html><body style="margin:0;background:#17114a;padding:24px 12px"><div style="max-width:480px;margin:auto;background:#ffffff;border-radius:16px;padding:28px;font:16px/1.6 Arial,sans-serif;color:#1b1450"><p style="margin:0 0 20px;font-size:22px;font-weight:bold">Apne Games</p>' . $box . $body . '</div></body></html>';
        $m->AltBody = ($code ? "Your code: $code\n\n" : '') . $text;
        $m->send();
        return null;
    } catch (Throwable $e) {
        error_log('Mail failed: ' . $m->ErrorInfo);
        return mb_substr(trim($m->ErrorInfo ?: $e->getMessage()), 0, 300);
    }
}

/* ---------- one-time codes ---------- */
const OTP_TEXT = [
    'signup' => ['Your Apne Games verification code', "Enter this code to finish creating your account. It works for 10 minutes.\n\nIf you did not ask for this, you can ignore this email."],
    'reset' => ['Your Apne Games password code', "Enter this code to choose a new password. It works for 10 minutes.\n\nIf you did not ask for this, ignore this email. Your password stays the same."],
    'email' => ['Confirm your new email for Apne Games', "Enter this code to use this address for your account. It works for 10 minutes.\n\nIf you did not ask for this, you can ignore this email."],
    'admin' => ['Your Apne Games admin code', "Enter this code to open the admin panel. It works for 10 minutes.\n\nIf this was not you, change your admin password now."],
];
/** Creates a code, mails it, remembers it in the session. Returns an error or null. $silent = account does not exist; act the same but send nothing. */
function otp_send(string $purpose, string $email, array $payload = [], ?array $notice = null, bool $silent = false): ?string {
    if (!allow("otp-mail:$purpose:$email", 6, 3600) || !allow('otp-ip:' . ip(), 20, 3600)) return 'Too many codes were requested. Please try again in an hour.';
    $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    q('UPDATE otps SET used_at = NOW() WHERE email = ? AND purpose = ? AND used_at IS NULL', [$email, $purpose]);
    /* a decoy row can never match because its hash is of random bytes */
    q('INSERT INTO otps (email, purpose, code_hash, payload, expires_at) VALUES (?, ?, ?, ?, NOW() + INTERVAL 10 MINUTE)', [$email, $purpose, password_hash($notice || $silent ? bin2hex(random_bytes(16)) : $code, PASSWORD_DEFAULT), json_encode($payload)]);
    $_SESSION['otp'] = ['id' => (int)db()->lastInsertId(), 'purpose' => $purpose, 'email' => $email, 'sent' => time()];
    if ($silent) return null;
    $err = $notice ? send_mail($email, $notice[0], $notice[1]) : send_mail($email, OTP_TEXT[$purpose][0], OTP_TEXT[$purpose][1], $code);
    return $err ? 'We could not send the email right now. Please try again in a few minutes.' : null;
}
function otp_resend(string $purpose): ?string {
    $o = $_SESSION['otp'] ?? null;
    if (!$o || $o['purpose'] !== $purpose) return 'Please start again.';
    $wait = 60 - (time() - $o['sent']); if ($wait > 0) return "Please wait $wait seconds before asking for a new code.";
    $r = row('SELECT payload FROM otps WHERE id = ?', [$o['id']]); if (!$r) return 'Please start again.';
    $p = json_decode($r['payload'], true) ?: [];
    return otp_send($purpose, $o['email'], $p, $p['notice'] ?? null, !empty($p['silent']));
}
/** Returns ['ok'=>true,'email','payload'] or ['ok'=>false,'error']. */
function otp_verify(string $purpose, string $code): array {
    $o = $_SESSION['otp'] ?? null;
    if (!$o || $o['purpose'] !== $purpose) return ['ok' => false, 'error' => 'Please start again.'];
    if (!allow('otp-try:' . ip(), 40, 3600)) return ['ok' => false, 'error' => 'Too many tries. Please wait an hour.'];
    /* count the attempt first, so parallel requests cannot get extra guesses */
    $took = q('UPDATE otps SET attempts = attempts + 1 WHERE id = ? AND used_at IS NULL AND expires_at > NOW() AND attempts < 5', [$o['id']])->rowCount();
    if (!$took) return ['ok' => false, 'error' => 'This code has expired or was tried too many times. Ask for a new one.'];
    $r = row('SELECT * FROM otps WHERE id = ?', [$o['id']]);
    if (!preg_match('/^\d{6}$/', $code) || !password_verify($code, $r['code_hash'])) {
        $left = 5 - (int)$r['attempts'];
        return ['ok' => false, 'error' => $left > 0 ? "That code is not right. $left " . ($left === 1 ? 'try' : 'tries') . ' left.' : 'That code is not right. Ask for a new one.'];
    }
    if (!q('UPDATE otps SET used_at = NOW() WHERE id = ? AND used_at IS NULL', [$o['id']])->rowCount()) return ['ok' => false, 'error' => 'Please start again.'];
    unset($_SESSION['otp']);
    return ['ok' => true, 'email' => $r['email'], 'payload' => json_decode($r['payload'], true) ?: []];
}
function mask_email(string $m): string { [$a, $b] = explode('@', $m, 2); return mb_substr($a, 0, 2) . str_repeat('•', max(2, min(6, mb_strlen($a) - 2))) . '@' . $b; }
