<?php defined('APNE') || exit;
$slug = substr($p, 1); $r = row('SELECT * FROM pages WHERE slug = ?', [$slug]) ?? not_found();
render(['title' => $r['title'], 'desc' => $r['meta'], 'ld' => [crumbs([['Home', '/'], [$r['title'], $p]])]],
    '<div class="wrap text"><h1>' . e($r['title']) . '</h1>' . ($slug === 'about' ? '' : '<p class="soft">Last updated ' . date('j F Y', strtotime($r['updated_at'])) . '</p>') . md($r['body']) . ($slug === 'about' && setting('owner_name') !== '' ? '<h2>Who runs this site</h2><p>Apne Games is run by ' . e(setting('owner_name')) . (setting('owner_city') !== '' ? ' from ' . e(setting('owner_city')) : '') . '.</p>' : '') . '</div>');
