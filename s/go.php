<?php
/* Redirects /s/<code> to its target. .htaccess rewrites /s/<code> to go.php?c=<code>. */
declare(strict_types=1);
require __DIR__ . '/lib.php';

no_cache();
$code = (string) ($_GET['c'] ?? '');
$link = valid_code($code) ? find_link($code) : null;

if (!$link) {
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<title>Link not found</title>'
        . '<body style="font:16px/1.5 system-ui,sans-serif;background:#f8f4ee;color:#1a0e08;display:grid;place-items:center;min-height:100vh;margin:0">'
        . '<div style="text-align:center;padding:24px"><h1 style="font-size:22px;margin:0 0 8px">This link doesn’t exist</h1>'
        . '<p style="margin:0 0 16px;color:#1a0e089e">It may have been deleted or mistyped.</p>'
        . '<a href="/" style="color:#c2410c">Go to BaseCalculator</a></div></body>';
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        db()->prepare('UPDATE links SET clicks = clicks + 1, last_click_at = ? WHERE id = ?')
            ->execute([now(), $link['id']]);
    } catch (Throwable $e) {
        // A missed count must never block the redirect.
    }
}

header('Location: ' . $link['url'], true, 302);
