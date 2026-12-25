<?php defined('APNE') || exit;
session_open(); $err = null; $u = user(); $mail = 'support@apnegames.com';
if (is_post()) {
    csrf_check(); $n = post('name', 60); $m = strtolower(post('email', 190)); $b = post('message', 3000);
    if (post('website') !== '') { flash('Thank you. Your message has been sent.'); redirect('/contact'); } /* hidden field that only bots fill in */
    if (mb_strlen($n) < 2) $err = 'Please enter your name.'; elseif (!valid_email($m)) $err = 'Please enter a valid email address.'; elseif (mb_strlen($b) < 10) $err = 'Please write a little more, at least 10 characters.';
    elseif (!allow('contact:' . ip(), 5, 3600)) $err = 'You have sent several messages. Please try again in an hour.';
    else {
        q('INSERT INTO messages (name, email, body) VALUES (?, ?, ?)', [$n, $m, $b]);
        require APP . '/lib/mail.php'; send_mail(setting('smtp_from'), 'Message from the contact page', "From: $n <$m>\n\n$b", null, null, $m);
        flash('Thank you. Your message has been sent, and we will reply by email.'); redirect('/contact');
    }
}
render(['title' => 'Contact us', 'desc' => 'Send a message to the Apne Games team about a problem, an idea for a game or your account. We read every message.', 'private' => true, 'ld' => [crumbs([['Home', '/'], ['Contact', '/contact']])]],
 '<div class="wrap narrow"><h1>Contact us</h1><p class="lead">Report a problem, suggest a game or ask about your account. You can also write to <a href="mailto:' . $mail . '">' . $mail . '</a>.</p>' . ($err ? '<p class="msg bad" role="alert">' . e($err) . '</p>' : '') .
 '<form method="post" class="form">' . csrf_field() . '<label>Your name<input name="name" required maxlength="60" autocomplete="name" value="' . e(post('name') ?: ($u['name'] ?? '')) . '"></label><label>Your email<input name="email" type="email" required maxlength="190" autocomplete="email" value="' . e(post('email') ?: ($u['email'] ?? '')) . '"></label><label class="trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label><label>Message<textarea name="message" required minlength="10" maxlength="3000" rows="6">' . e(post('message', 3000)) . '</textarea></label><button class="btn">Send message</button></form></div>');
