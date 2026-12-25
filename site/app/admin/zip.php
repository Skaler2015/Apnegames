<?php
declare(strict_types=1);
defined('APNE') || exit;
const ZIP_OK = ['html', 'htm', 'css', 'js', 'mjs', 'json', 'map', 'txt', 'md', 'xml', 'csv', 'svg', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'ico', 'bmp', 'mp3', 'ogg', 'oga', 'wav', 'm4a', 'aac', 'mp4', 'webm', 'woff', 'woff2', 'ttf', 'otf', 'eot', 'fnt', 'wasm', 'atlas', 'glb', 'gltf', 'bin', 'dat', 'data', 'pck', 'plist', 'tmx', 'tsx', 'webmanifest'];

function wipe_dir(string $d): void { /* only ever used below storage/tmp and gamefiles */
    $real = realpath($d); $a = realpath(ROOT . '/storage'); $b = realpath(ROOT . '/gamefiles'); $c = realpath(DATA . '/games');
    if (!$real || !(str_starts_with($real, $a . DIRECTORY_SEPARATOR) || str_starts_with($real, $b . DIRECTORY_SEPARATOR) || ($c && str_starts_with($real, $c . DIRECTORY_SEPARATOR)))) return;
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($real, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST) as $f) $f->isDir() && !$f->isLink() ? rmdir($f->getPathname()) : unlink($f->getPathname());
    rmdir($real);
}
function upload_error(?array $f, int $max): ?string {
    if (!$f || !is_string($f['tmp_name'] ?? null) || $f['error'] === UPLOAD_ERR_NO_FILE) return 'No file was chosen.';
    if (in_array($f['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) || $f['size'] > $max) return 'The file is too large.';
    return $f['error'] === UPLOAD_ERR_OK && is_uploaded_file($f['tmp_name']) ? null : 'The upload did not finish. Please try again.';
}
/** Checks every entry, then unpacks to a temporary folder. Returns that folder; throws RuntimeException with a readable reason. */
function unpack_game(array $file): string {
    if ($e = upload_error($file, 60 << 20)) throw new RuntimeException($e);
    $z = new ZipArchive; if ($z->open($file['tmp_name'], ZipArchive::CHECKCONS) !== true) throw new RuntimeException('This is not a valid ZIP file.');
    try {
        if ($z->numFiles > 3000) throw new RuntimeException('The ZIP has more than 3,000 files.');
        $list = []; $sum = 0; $low = [];
        for ($i = 0; $i < $z->numFiles; $i++) {
            $s = $z->statIndex($i, ZipArchive::FL_UNCHANGED); $n = $s['name']; $shown = mb_substr(mb_scrub($n), 0, 80);
            if (str_contains($n, "\0") || str_contains($n, '\\') || str_starts_with($n, '/') || preg_match('#(^|/)\.\.?(/|$)#', $n) || preg_match('/^[a-z]:/i', $n) || strlen($n) > 240 || !mb_check_encoding($n, 'UTF-8') || preg_match('/[\x00-\x1f]/', $n)) throw new RuntimeException("Unsafe file path in the ZIP: $shown");
            $z->getExternalAttributesIndex($i, $os, $attr); if ($os === ZipArchive::OPSYS_UNIX && (($attr >> 16) & 0170000) === 0120000) throw new RuntimeException("The ZIP contains a link, which is not allowed: $shown");
            if (str_ends_with($n, '/') || str_starts_with($n, '__MACOSX/') || preg_match('#(^|/)(\.DS_Store|Thumbs\.db|desktop\.ini)$#i', $n)) continue;
            $base = strtolower(basename($n)); $parts = explode('.', $base); $ext = count($parts) > 1 ? end($parts) : '';
            foreach (array_slice($parts, 1) as $x) if (preg_match('/^(php\d*|phtml|phar|phps|pht|inc|cgi|pl|py|rb|sh|asp|aspx|jsp|exe|htaccess|user)$/', $x)) throw new RuntimeException("PHP and other server files are not allowed: $shown");
            if ($base[0] === '.') throw new RuntimeException("Hidden files are not allowed: $shown");
            if (!in_array($ext, ZIP_OK, true) && !($ext === '' && in_array($base, ['license', 'readme', 'copying'], true))) throw new RuntimeException("This file type is not allowed: $shown");
            if (isset($low[strtolower($n)])) throw new RuntimeException("The same file appears twice: $shown"); $low[strtolower($n)] = 1;
            $sum += $s['size']; if ($s['size'] > 50 << 20 || $sum > 150 << 20) throw new RuntimeException('The files are too large when unpacked. The limit is 150 MB.');
            if (!empty($s['encryption_method'])) throw new RuntimeException('ZIP files with a password are not supported.');
            $list[$i] = $n;
        }
        /* index.html may be at the top, or inside one single folder */
        $strip = ''; if (!isset($low['index.html'])) { $tops = array_unique(array_map(fn($n) => explode('/', $n)[0], $list)); if (count($tops) === 1 && isset($low[strtolower(reset($tops)) . '/index.html'])) $strip = reset($tops) . '/'; else throw new RuntimeException('The ZIP needs an index.html file at the top level.'); }
        $tmp = ROOT . '/storage/tmp/' . bin2hex(random_bytes(8)); if (!mkdir($tmp, 0755, true)) throw new RuntimeException('The storage folder cannot be written to.');
        try {
            $written = 0;
            foreach ($list as $i => $n) {
                $to = $tmp . '/' . substr($n, strlen($strip)); if (!is_dir(dirname($to))) mkdir(dirname($to), 0755, true);
                $in = $z->getStreamIndex($i); if (!$in) throw new RuntimeException('A file in the ZIP could not be read.'); $out = fopen($to, 'xb'); $head = '';
                while (!feof($in)) { $c = fread($in, 1 << 16); if ($c === false) break; if (strlen($head) < 4096) $head .= $c; $written += strlen($c); if ($written > 150 << 20) throw new RuntimeException('The files are too large when unpacked.'); fwrite($out, $c); }
                fclose($in); fclose($out);
                if (preg_match('/<\?php|<\?=/i', $head) || (preg_match('/\.(html?|js|mjs|css|svg|json|txt|xml)$/i', $to) && filesize($to) < 8 << 20 && preg_match('/<\?php\b/i', (string)file_get_contents($to)))) throw new RuntimeException('PHP code was found inside: ' . mb_substr($n, 0, 80));
            }
            foreach (scandir($tmp) as $x) if (strtolower($x) === 'index.html' && $x !== 'index.html') rename("$tmp/$x", "$tmp/index.html");
            $h = file_get_contents("$tmp/index.html"); $tag = '<script src="/assets/apne-bridge.js"></script>';
            if (!str_contains($h, 'apne-bridge.js')) { $h2 = preg_replace('/<head\b[^>]*>/i', '$0' . $tag, $h, 1, $k); file_put_contents("$tmp/index.html", $k ? $h2 : (preg_match('/^\s*<!doctype[^>]*>/i', $h, $m) ? $m[0] . $tag . substr($h, strlen($m[0])) : $tag . $h)); }
            return $tmp;
        } catch (Throwable $e) { wipe_dir($tmp); throw $e; }
    } finally { $z->close(); }
}
function place_game(string $tmp, string $slug): void {
    $to = ROOT . "/gamefiles/$slug"; $old = null; if (is_dir($to)) { $old = ROOT . '/storage/tmp/old-' . bin2hex(random_bytes(6)); if (!rename($to, $old)) throw new RuntimeException('The old game files could not be replaced.'); }
    if (!rename($tmp, $to)) { if ($old) rename($old, $to); throw new RuntimeException('The game files could not be saved.'); } if ($old) wipe_dir($old);
    if (OUTSIDE) { wipe_dir(DATA . "/games/$slug"); copy_tree($to, DATA . "/games/$slug"); touch(ROOT . '/gamefiles/.restored'); }
}
function save_thumb(array $f, string $slug): string {
    if ($e = upload_error($f, 3 << 20)) throw new RuntimeException('Thumbnail: ' . $e);
    $i = @getimagesize($f['tmp_name']); $ext = [IMAGETYPE_PNG => 'png', IMAGETYPE_JPEG => 'jpg', IMAGETYPE_WEBP => 'webp'][$i[2] ?? 0] ?? null;
    if (!$ext) throw new RuntimeException('The thumbnail must be a PNG, JPG or WebP picture.'); if ($i[0] < 200 || $i[1] < 200 || $i[0] > 4000 || $i[1] > 4000) throw new RuntimeException('The thumbnail must be between 200 and 4,000 pixels wide and high.');
    $dir = ROOT . '/gamefiles/_thumbs'; if (!is_dir($dir)) mkdir($dir, 0755); $n = "$slug-" . bin2hex(random_bytes(4)) . ".$ext"; if (!move_uploaded_file($f['tmp_name'], "$dir/$n")) throw new RuntimeException('The thumbnail could not be saved.'); chmod("$dir/$n", 0644); if (OUTSIDE) copy_tree("$dir/$n", DATA . "/games/_thumbs/$n"); return "gamefiles/_thumbs/$n";
}
function drop_thumb(string $t): void { if (preg_match('#^gamefiles/_thumbs/[a-z0-9-]+\.(png|jpg|webp)$#', $t)) { @unlink(ROOT . "/$t"); if (OUTSIDE) @unlink(DATA . '/games/_thumbs/' . basename($t)); } }
