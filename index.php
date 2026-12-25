<?php
declare(strict_types=1);
const APNE = true;
if (PHP_VERSION_ID < 80000) { http_response_code(500); exit('Apne Games needs PHP 8.0 or newer. Change the PHP version in your hosting panel.'); }
require __DIR__ . '/app/lib/core.php';
require APP . '/lib/content.php';
restore_games();
require APP . '/router.php';
