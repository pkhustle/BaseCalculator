<?php
/*
  BaseCalculator link shortener: shared code.
  Plain PHP + SQLite, no dependencies. Admin page: /s/  Short links: /s/<code>
  Data (database + sessions) lives outside the web root in ../shortener-data when the
  host allows it, otherwise in s/data/, which .htaccess blocks.
*/
declare(strict_types=1);

const CODE_CHARS = '23456789abcdefghjkmnpqrstuvwxyz'; // no 0/o, 1/l/i
const CODE_LENGTH = 6;
const RESERVED_CODES = ['data'];
const MAX_FAILS = 5;            // failed logins from one IP...
const LOCK_SECONDS = 900;       // ...within 15 minutes lock that IP out for the rest of the window
const SESSION_SECONDS = 28800;  // sign out after 8 hours idle
const MIN_PASSWORD = 10;
const RESET_SECONDS = 1800;    // password reset codes expire after 30 minutes

/** The folder that holds the web root (on Hostinger: domains/<site>/, next to public_html). */
function host_dir(): string
{
    return dirname(rtrim((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''), '/') ?: dirname(__DIR__));
}

function data_dir(): string
{
    static $dir = null;
    if ($dir !== null) return $dir;

    $outside = host_dir() . '/shortener-data';
    if ((@is_dir($outside) || @mkdir($outside, 0700, true)) && @is_writable($outside)) {
        return $dir = $outside;
    }

    $inside = __DIR__ . '/data';
    if (!is_dir($inside)) mkdir($inside, 0700, true);
    if (!is_file("$inside/.htaccess")) file_put_contents("$inside/.htaccess", "Require all denied\n");
    return $dir = $inside;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;

    $pdo = new PDO('sqlite:' . data_dir() . '/links.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA busy_timeout = 5000');
    $pdo->exec('CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY,
        username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
    )');
    $pdo->exec('CREATE TABLE IF NOT EXISTS links (
        id INTEGER PRIMARY KEY,
        code TEXT NOT NULL UNIQUE COLLATE NOCASE,
        url TEXT NOT NULL,
        clicks INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        last_click_at TEXT
    )');
    $pdo->exec('CREATE TABLE IF NOT EXISTS login_failures (ip TEXT NOT NULL, at INTEGER NOT NULL)');
    return $pdo;
}

function now(): string
{
    return gmdate('Y-m-d H:i:s');
}

function is_https(): bool
{
    $https = strtolower((string) ($_SERVER['HTTPS'] ?? ''));
    return ($https !== '' && $https !== 'off')
        || strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
}

function no_cache(): void
{
    header('Cache-Control: no-store, private');
    header('X-Robots-Tag: noindex, nofollow');
}

/* ---------- Links ---------- */

function valid_code(string $code): bool
{
    return (bool) preg_match('/^[A-Za-z0-9_-]{1,64}$/', $code);
}

function find_link(string $code): ?array
{
    $st = db()->prepare('SELECT * FROM links WHERE code = ?');
    $st->execute([$code]);
    return $st->fetch() ?: null;
}

function new_code(): string
{
    $max = strlen(CODE_CHARS) - 1;
    for ($try = 0; $try < 20; $try++) {
        $code = '';
        for ($i = 0; $i < CODE_LENGTH; $i++) $code .= CODE_CHARS[random_int(0, $max)];
        if (!find_link($code)) return $code;
    }
    throw new RuntimeException('Could not find a free short code.');
}

/** Returns a clean http(s) URL, or null if the input isn't one. Adds https:// when missing. */
function normalize_url(string $url): ?string
{
    $url = trim($url);
    if ($url === '' || strlen($url) > 2048 || preg_match('/[\s\x00-\x1f\x7f]/', $url)) return null;
    if (!preg_match('~^[a-z][a-z0-9+.-]*://~i', $url)) $url = 'https://' . $url;

    $parts = parse_url($url);
    if (!$parts || empty($parts['host'])) return null;
    if (!in_array(strtolower($parts['scheme'] ?? ''), ['http', 'https'], true)) return null;
    return $url;
}

/* ---------- Sessions and auth ---------- */

function start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;

    $dir = data_dir() . '/sessions';
    if (!is_dir($dir)) mkdir($dir, 0700, true);
    session_save_path($dir);
    ini_set('session.gc_maxlifetime', (string) SESSION_SECONDS);
    ini_set('session.gc_probability', '1');
    ini_set('session.gc_divisor', '100');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_name('bc_links');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => base_path(),
        'secure' => is_https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();

    $last = $_SESSION['seen'] ?? 0;
    if (isset($_SESSION['uid']) && time() - $last > SESSION_SECONDS) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    $_SESSION['seen'] = time();
}

/** URL path of this folder, e.g. "/s/". */
function base_path(): string
{
    return rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/s/index.php')), '/') . '/';
}

function current_user(): ?array
{
    if (empty($_SESSION['uid'])) return null;
    $st = db()->prepare('SELECT id, username FROM users WHERE id = ?');
    $st->execute([$_SESSION['uid']]);
    return $st->fetch() ?: null;
}

function csrf_token(): string
{
    return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}

function csrf_ok(): bool
{
    $sent = $_POST['csrf'] ?? null;
    return is_string($sent) && isset($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $sent);
}

function client_ip(): string
{
    return (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
}

function login_locked(): bool
{
    $st = db()->prepare('SELECT COUNT(*) FROM login_failures WHERE ip = ? AND at > ?');
    $st->execute([client_ip(), time() - LOCK_SECONDS]);
    return (int) $st->fetchColumn() >= MAX_FAILS;
}

function record_login_failure(): void
{
    db()->prepare('DELETE FROM login_failures WHERE at <= ?')->execute([time() - LOCK_SECONDS]);
    db()->prepare('INSERT INTO login_failures (ip, at) VALUES (?, ?)')->execute([client_ip(), time()]);
}

function clear_login_failures(): void
{
    db()->prepare('DELETE FROM login_failures WHERE ip = ?')->execute([client_ip()]);
}

/* ---------- Password reset ----------
   "Forgot password" writes a one-time code to a file in the data folder. Only someone who can
   open the hosting account's files can read it, so it proves ownership without email. */

function reset_file(): string
{
    return data_dir() . '/reset-code.txt';
}

/** Where to find the reset file, relative to the folder that holds public_html. */
function reset_file_hint(): string
{
    $base = host_dir() . '/';
    $file = reset_file();
    return strncmp($file, $base, strlen($base)) === 0 ? substr($file, strlen($base)) : $file;
}

function active_reset_code(): ?string
{
    $file = reset_file();
    if (!is_file($file)) return null;
    if (filemtime($file) < time() - RESET_SECONDS) {
        @unlink($file);
        return null;
    }
    $code = trim((string) strtok((string) file_get_contents($file), "\n"));
    return $code !== '' ? $code : null;
}

/** Creates a reset code unless one is already waiting, so nobody can swap out yours. */
function create_reset_code(): void
{
    if (active_reset_code() !== null) return;

    $max = strlen(CODE_CHARS) - 1;
    $raw = '';
    for ($i = 0; $i < 12; $i++) $raw .= CODE_CHARS[random_int(0, $max)];
    $code = implode('-', str_split($raw, 4));
    $expires = gmdate('H:i', time() + RESET_SECONDS);
    file_put_contents(reset_file(), "$code\n\nPaste this code on the password reset page. It works once and expires in 30 minutes ($expires UTC).\n", LOCK_EX);
    @chmod(reset_file(), 0600);
}

function reset_code_matches(string $input): bool
{
    $clean = fn(string $s): string => strtolower((string) preg_replace('/[^A-Za-z0-9]/', '', $s));
    $code = active_reset_code();
    return $code !== null && $clean($input) !== '' && hash_equals($clean($code), $clean($input));
}

/** Signs out every browser, including this one. */
function end_all_sessions(): void
{
    foreach (glob(data_dir() . '/sessions/sess_*') ?: [] as $file) @unlink($file);
}

function e(?string $s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
