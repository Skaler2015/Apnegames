<?php defined('APNE') || exit;
/* The document of Sand Rangoli itself. /games/sand-rangoli shows it in a frame, so its look and its scripts stay apart from the site. */
if (($_SERVER['HTTP_SEC_FETCH_DEST'] ?? '') === 'document') redirect('/games/sand-rangoli');
$d = 'gamefiles/sand-rangoli'; header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-cache'); header('X-Frame-Options: SAMEORIGIN');
header("Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:"); ?>
<!DOCTYPE html>
<html lang="en" data-build="web"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Sand Rangoli</title><meta name="robots" content="noindex">
<link rel="stylesheet" href="<?= asset("$d/fonts.css") ?>"><link rel="stylesheet" href="<?= asset("$d/app.css") ?>">
</head><body>
<canvas id="bg" aria-hidden="true"></canvas>
<main id="app">
<div id="menu" class="scr"><div id="body" class="scr"></div><nav id="nav"></nav></div>
<div id="play" class="scr" hidden>
<div class="top"><button class="ic" id="pv" data-a="pause"></button><div><h1 id="lvn"></h1></div><button class="coin" id="pc" data-a="pause"></button></div>
<span class="bar" id="prog"><b style="width:0"></b></span>
<div id="stage"><canvas id="cv" tabindex="0" role="application" aria-label="Sand picture. Arrow keys move, space scratches, B changes the brush."></canvas><div id="tip" role="status" hidden></div></div>
<div id="tray"></div>
</div>
</main>
<div id="ov" hidden><div id="sheet" role="dialog" aria-modal="true" aria-label="Sand Rangoli"></div></div>
<div id="toast" role="status" hidden></div>
<?php foreach (['prelude', 'core', 'pics', 'i18n', 'lang', 'levels', 'store', 'audio', 'view', 'worlds', 'extra', 'online', 'ui'] as $f): ?><script src="<?= asset("$d/$f.js") ?>"></script>
<?php endforeach; ?>
</body></html>
