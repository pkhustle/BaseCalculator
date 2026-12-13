<?php
/* Link shortener admin: first-run account setup, login, and the link dashboard. */
declare(strict_types=1);
require __DIR__ . '/lib.php';

no_cache();
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
start_session();

$hasUser = (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn() > 0;
$user = current_user();
$error = '';
$view = isset($_GET['reset']) && $hasUser && !$user ? 'reset' : '';
$form = ['url' => '', 'code' => '', 'username' => ''];

function back(string $flash = ''): void
{
    if ($flash !== '') $_SESSION['flash'] = $flash;
    header('Location: ' . base_path(), true, 303);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = (string) ($_POST['action'] ?? '');
    $form['username'] = trim((string) ($_POST['username'] ?? ''));

    if (!csrf_ok()) {
        $error = 'Your session expired. Please try again.';
    } elseif ($action === 'setup' && !$hasUser) {
        $password = (string) ($_POST['password'] ?? '');
        if (!preg_match('/^[A-Za-z0-9._@-]{3,64}$/', $form['username'])) {
            $error = 'Use 3 to 64 letters, numbers, dots, dashes or @ for the username.';
        } elseif (strlen($password) < MIN_PASSWORD) {
            $error = 'Use a password of at least ' . MIN_PASSWORD . ' characters.';
        } elseif ($password !== (string) ($_POST['confirm'] ?? '')) {
            $error = 'The passwords don’t match.';
        } else {
            // Only the very first account can be created this way.
            $st = db()->prepare('INSERT INTO users (username, password_hash, created_at)
                SELECT ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM users)');
            $st->execute([$form['username'], password_hash($password, PASSWORD_DEFAULT), now()]);
            if ($st->rowCount() === 1) {
                session_regenerate_id(true);
                $_SESSION['uid'] = (int) db()->lastInsertId();
            }
            back();
        }
    } elseif ($action === 'login' && $hasUser && !$user) {
        if (login_locked()) {
            $error = 'Too many failed attempts. Try again in 15 minutes.';
        } else {
            $st = db()->prepare('SELECT id, password_hash FROM users WHERE username = ?');
            $st->execute([$form['username']]);
            $row = $st->fetch();
            $password = (string) ($_POST['password'] ?? '');
            // Check unknown usernames against a dummy hash so timing doesn't reveal which names exist.
            $hash = $row['password_hash'] ?? '$2y$10$R.xFrqmW6CF2lcK4O7PZI.e9FtnJdPHM/sHl9rwY5QoTTCXczpAke';
            if (password_verify($password, $hash) && $row) {
                clear_login_failures();
                if (password_needs_rehash($hash, PASSWORD_DEFAULT)) {
                    db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
                        ->execute([password_hash($password, PASSWORD_DEFAULT), $row['id']]);
                }
                session_regenerate_id(true);
                $_SESSION['uid'] = (int) $row['id'];
                back();
            }
            record_login_failure();
            $error = 'Wrong username or password.';
        }
    } elseif ($action === 'reset_start' && $hasUser && !$user) {
        create_reset_code();
        header('Location: ' . base_path() . '?reset', true, 303);
        exit;
    } elseif ($action === 'reset_finish' && $hasUser && !$user) {
        $view = 'reset';
        $password = (string) ($_POST['password'] ?? '');
        if (login_locked()) {
            $error = 'Too many failed attempts. Try again in 15 minutes.';
        } elseif (!reset_code_matches((string) ($_POST['reset_code'] ?? ''))) {
            record_login_failure();
            $error = 'That code is wrong or has expired.';
        } elseif (!preg_match('/^[A-Za-z0-9._@-]{3,64}$/', $form['username'])) {
            $error = 'Use 3 to 64 letters, numbers, dots, dashes or @ for the username.';
        } elseif (strlen($password) < MIN_PASSWORD) {
            $error = 'Use a password of at least ' . MIN_PASSWORD . ' characters.';
        } elseif ($password !== (string) ($_POST['confirm'] ?? '')) {
            $error = 'The passwords don’t match.';
        } else {
            $id = (int) db()->query('SELECT MIN(id) FROM users')->fetchColumn();
            db()->prepare('UPDATE users SET username = ?, password_hash = ? WHERE id = ?')
                ->execute([$form['username'], password_hash($password, PASSWORD_DEFAULT), $id]);
            @unlink(reset_file());
            clear_login_failures();
            end_all_sessions();
            session_regenerate_id(true);
            $_SESSION['uid'] = $id;
            back();
        }
    } elseif ($action === 'logout') {
        $_SESSION = [];
        session_regenerate_id(true);
        back();
    } elseif ($action === 'create' && $user) {
        $form['url'] = (string) ($_POST['url'] ?? '');
        $form['code'] = trim((string) ($_POST['code'] ?? ''));
        $url = normalize_url($form['url']);
        if ($url === null) {
            $error = 'Enter a full web address, like https://example.com/page.';
        } elseif ($form['code'] !== '' && !valid_code($form['code'])) {
            $error = 'Custom endings can use letters, numbers, dashes and underscores only.';
        } elseif ($form['code'] !== '' && (in_array(strtolower($form['code']), RESERVED_CODES, true) || find_link($form['code']))) {
            $error = '“' . $form['code'] . '” is already taken. Try another ending.';
        } else {
            $code = $form['code'] !== '' ? $form['code'] : new_code();
            db()->prepare('INSERT INTO links (code, url, created_at) VALUES (?, ?, ?)')
                ->execute([$code, $url, now()]);
            back($code);
        }
    } elseif ($action === 'delete' && $user) {
        db()->prepare('DELETE FROM links WHERE id = ?')->execute([(int) ($_POST['id'] ?? 0)]);
        back();
    } elseif (!$user) {
        back();
    }
}

$created = $user ? (string) ($_SESSION['flash'] ?? '') : '';
unset($_SESSION['flash']);
$host = (string) ($_SERVER['HTTP_HOST'] ?? 'localhost');
$shortBase = (is_https() ? 'https://' : 'http://') . $host . base_path();
$links = $user ? db()->query('SELECT * FROM links ORDER BY id DESC')->fetchAll() : [];
$totalClicks = array_sum(array_column($links, 'clicks'));
$csrf = csrf_token();

function short_date(?string $utc): string
{
    return $utc ? gmdate('M j, Y', strtotime($utc . ' UTC')) : '';
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title><?= $user ? 'Links' : ($view === 'reset' ? 'Reset password' : ($hasUser ? 'Sign in' : 'Set up')) ?> | BaseCalculator</title>
  <meta name="theme-color" content="#140a05">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23ff7a2e'/%3E%3Cstop offset='1' stop-color='%23c2410c'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='32' height='32' rx='9' fill='url(%23g)'/%3E%3Ccircle cx='16' cy='16' r='8.5' fill='none' stroke='%23fff6ef' stroke-width='2.6'/%3E%3Ccircle cx='16' cy='16' r='3' fill='%23fff6ef'/%3E%3C/svg%3E">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans+Code:wght@400..600&family=Google+Sans+Flex:opsz,wght@6..144,400..700&display=swap">
  <style>
    :root {
      --ink: #1a0e08; --text-2: #1a0e089e; --text-3: #1a0e0894; --cream: #f8f4ee; --sunk: #f3eee7;
      --orange: #ff5b14; --label: #c2410c; --fail: #c2410c; --fail-bg: #ffe4d6; --good: #1f7a3d; --good-bg: #e3f3e6;
      --hair: #140a0514; --surface: #fff;
      --shadow: 0 0 0 1px #140a050d, 0 1px 2px #140a050a, 0 18px 40px -28px #501e0540;
      --sans: "Google Sans Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      --mono: "Google Sans Code", ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    * { margin: 0; }
    body { font: 16px/1.5 var(--sans); color: var(--ink); background: var(--cream); min-height: 100vh; -webkit-font-smoothing: antialiased; }
    a { color: var(--label); }
    .wrap { max-width: 880px; margin: 0 auto; padding: 24px 16px 64px; }
    .top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 28px; }
    .logo { display: inline-flex; align-items: center; gap: 10px; font-weight: 650; font-size: 17px; color: var(--ink); text-decoration: none; }
    .logo svg { width: 28px; height: 28px; }
    .logo span { color: var(--text-3); font-weight: 500; }
    .card { background: var(--surface); border-radius: 18px; box-shadow: var(--shadow); padding: 24px; }
    h1 { font-size: 26px; line-height: 1.2; letter-spacing: -.01em; font-weight: 650; margin-bottom: 6px; }
    .sub { color: var(--text-2); margin-bottom: 20px; }
    label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 6px; }
    .field { margin-bottom: 16px; }
    input[type=text], input[type=password], input[type=url] {
      width: 100%; font: inherit; color: inherit; background: var(--surface); border: 1px solid #140a0526; border-radius: 11px; padding: 11px 13px; min-height: 46px;
    }
    input:focus { outline: 2px solid var(--label); outline-offset: 1px; border-color: transparent; }
    .btn { font: inherit; font-weight: 600; border: 0; border-radius: 11px; padding: 11px 18px; min-height: 46px; cursor: pointer; background: var(--ink); color: #fff; white-space: nowrap; }
    .btn:hover { background: #3a2116; }
    .btn:focus-visible { outline: 2px solid var(--label); outline-offset: 2px; }
    .btn-ghost { background: transparent; color: var(--ink); box-shadow: inset 0 0 0 1px #140a0526; min-height: 38px; padding: 7px 14px; font-size: 14px; }
    .btn-ghost:hover { background: var(--sunk); }
    .btn-small { min-height: 34px; padding: 6px 12px; font-size: 14px; }
    .btn-danger { background: transparent; color: var(--fail); box-shadow: none; }
    .btn-danger:hover { background: var(--fail-bg); }
    .alert { border-radius: 11px; padding: 11px 14px; margin-bottom: 16px; font-size: 15px; }
    .alert-error { background: var(--fail-bg); color: #8a2a06; }
    .alert-ok { background: var(--good-bg); color: var(--good); display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .alert-ok code { font: 600 15px var(--mono); color: var(--ink); word-break: break-all; }
    .auth { max-width: 400px; margin: 8vh auto 0; }
    .auth .btn { width: 100%; }
    .create { display: grid; gap: 12px; grid-template-columns: 1fr; margin-bottom: 28px; }
    .create .row { display: grid; gap: 12px; grid-template-columns: 1fr; }
    .alias { display: flex; align-items: stretch; border: 1px solid #140a0526; border-radius: 11px; overflow: hidden; background: var(--surface); }
    .alias:focus-within { outline: 2px solid var(--label); outline-offset: 1px; border-color: transparent; }
    .alias span { display: flex; align-items: center; padding: 0 4px 0 13px; color: var(--text-3); font: 14px var(--mono); white-space: nowrap; background: var(--sunk); }
    .alias input { border: 0; border-radius: 0; min-width: 0; }
    .alias input:focus { outline: 0; }
    @media (min-width: 640px) { .create .row { grid-template-columns: 1fr auto; align-items: end; } }
    .hint { color: var(--text-3); font-size: 13px; margin-top: 6px; }
    .list-head { display: flex; align-items: baseline; justify-content: space-between; margin: 0 4px 10px; }
    .list-head h2 { font-size: 18px; font-weight: 650; }
    .list-head p { color: var(--text-3); font-size: 14px; }
    .links { list-style: none; padding: 0; background: var(--surface); border-radius: 18px; box-shadow: var(--shadow); overflow: hidden; }
    .links li { display: grid; grid-template-columns: 1fr auto; gap: 4px 16px; padding: 14px 18px; border-top: 1px solid var(--hair); align-items: center; }
    .links li:first-child { border-top: 0; }
    .short { font: 600 15px var(--mono); color: var(--ink); text-decoration: none; overflow-wrap: anywhere; }
    .short:hover { color: var(--label); }
    .target { color: var(--text-2); font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; grid-column: 1; }
    .meta { color: var(--text-3); font-size: 13px; grid-column: 1; }
    .actions { grid-column: 2; grid-row: 1 / span 3; display: flex; gap: 6px; align-items: center; }
    .actions form { display: contents; }
    @media (max-width: 559px) {
      .links li { grid-template-columns: 1fr; }
      .actions { grid-column: 1; grid-row: auto; margin: 6px 0 0 -2px; }
    }
    .empty { padding: 40px 20px; text-align: center; color: var(--text-2); }
    .auth code { font: 14px var(--mono); background: var(--sunk); padding: 1px 6px; border-radius: 6px; overflow-wrap: anywhere; }
    .steps { padding-left: 22px; margin-bottom: 20px; color: var(--text-2); }
    .steps li + li { margin-top: 6px; }
    .foot { margin-top: 18px; text-align: center; font-size: 15px; }
  </style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <a class="logo" href="/">
      <svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a2e"/><stop offset="1" stop-color="#c2410c"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#lg)"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="#fff6ef" stroke-width="2.6"/><circle cx="16" cy="16" r="3" fill="#fff6ef"/></svg>
      BaseCalculator <span>Links</span>
    </a>
    <?php if ($user): ?>
      <form method="post">
        <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
        <button class="btn btn-ghost" name="action" value="logout">Sign out</button>
      </form>
    <?php endif ?>
  </header>

<?php if (!$hasUser): ?>
  <main class="card auth">
    <h1>Create your account</h1>
    <p class="sub">This is the only account. Once it exists, this page becomes a sign-in page.</p>
    <?php if ($error): ?><p class="alert alert-error" role="alert"><?= e($error) ?></p><?php endif ?>
    <form method="post">
      <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
      <div class="field"><label for="u">Username</label><input type="text" id="u" name="username" value="<?= e($form['username']) ?>" autocomplete="username" autocapitalize="none" required autofocus></div>
      <div class="field"><label for="p">Password</label><input type="password" id="p" name="password" autocomplete="new-password" minlength="<?= MIN_PASSWORD ?>" required>
        <p class="hint">At least <?= MIN_PASSWORD ?> characters.</p></div>
      <div class="field"><label for="c">Confirm password</label><input type="password" id="c" name="confirm" autocomplete="new-password" required></div>
      <button class="btn" name="action" value="setup">Create account</button>
    </form>
  </main>

<?php elseif ($view === 'reset'): $codeReady = active_reset_code() !== null; ?>
  <main class="card auth">
    <h1>Reset your password</h1>
    <p class="sub">Your links stay as they are. You’ll need to sign in to your Hostinger account.</p>
    <?php if ($error): ?><p class="alert alert-error" role="alert"><?= e($error) ?></p><?php endif ?>
    <?php if (!$codeReady): ?>
      <p class="sub">This saves a one-time code in a file on your hosting account. Only someone who can open your Hostinger files can read it.</p>
      <form method="post">
        <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
        <button class="btn" name="action" value="reset_start">Create reset code</button>
      </form>
    <?php else: ?>
      <ol class="steps">
        <li>In Hostinger, open <strong>File Manager</strong>.</li>
        <li>In the folder that holds <code>public_html</code>, open <code><?= e(reset_file_hint()) ?></code>.</li>
        <li>Copy the code and paste it below. It works once and expires within 30 minutes.</li>
      </ol>
      <form method="post">
        <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
        <div class="field"><label for="rc">Reset code</label><input type="text" id="rc" name="reset_code" autocomplete="one-time-code" autocapitalize="none" spellcheck="false" placeholder="xxxx-xxxx-xxxx" required autofocus></div>
        <div class="field"><label for="u">Username</label><input type="text" id="u" name="username" value="<?= e($form['username']) ?>" autocomplete="username" autocapitalize="none" required>
          <p class="hint">Keep your old one or pick a new one.</p></div>
        <div class="field"><label for="p">New password</label><input type="password" id="p" name="password" autocomplete="new-password" minlength="<?= MIN_PASSWORD ?>" required>
          <p class="hint">At least <?= MIN_PASSWORD ?> characters.</p></div>
        <div class="field"><label for="c">Confirm new password</label><input type="password" id="c" name="confirm" autocomplete="new-password" required></div>
        <button class="btn" name="action" value="reset_finish">Reset password</button>
      </form>
    <?php endif ?>
    <p class="foot"><a href="<?= e(base_path()) ?>">Back to sign in</a></p>
  </main>

<?php elseif (!$user): ?>
  <main class="card auth">
    <h1>Sign in</h1>
    <p class="sub">Sign in to create and manage short links.</p>
    <?php if ($error): ?><p class="alert alert-error" role="alert"><?= e($error) ?></p><?php endif ?>
    <form method="post">
      <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
      <div class="field"><label for="u">Username</label><input type="text" id="u" name="username" value="<?= e($form['username']) ?>" autocomplete="username" autocapitalize="none" required autofocus></div>
      <div class="field"><label for="p">Password</label><input type="password" id="p" name="password" autocomplete="current-password" required></div>
      <button class="btn" name="action" value="login">Sign in</button>
    </form>
    <p class="foot"><a href="<?= e(base_path()) ?>?reset">Forgot your password?</a></p>
  </main>

<?php else: ?>
  <main>
    <section class="card" aria-labelledby="new">
      <h1 id="new">Shorten a link</h1>
      <p class="sub">Paste a long address. Leave the ending blank for a random one.</p>
      <?php if ($error): ?><p class="alert alert-error" role="alert"><?= e($error) ?></p><?php endif ?>
      <?php if ($created !== ''): ?>
        <div class="alert alert-ok" role="status">
          <code><?= e($shortBase . $created) ?></code>
          <button type="button" class="btn btn-ghost btn-small" data-copy="<?= e($shortBase . $created) ?>">Copy</button>
        </div>
      <?php endif ?>
      <form method="post" class="create">
        <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
        <div><label for="url">Long URL</label><input type="text" inputmode="url" id="url" name="url" value="<?= e($form['url']) ?>" placeholder="https://example.com/a/very/long/page" autocomplete="off" required autofocus></div>
        <div class="row">
          <div><label for="code">Custom ending <span style="font-weight:400;color:var(--text-3)">(optional)</span></label>
            <div class="alias"><span><?= e($host . base_path()) ?></span><input type="text" id="code" name="code" value="<?= e($form['code']) ?>" pattern="[A-Za-z0-9_\-]{1,64}" maxlength="64" placeholder="spring-sale" autocomplete="off" autocapitalize="none"></div></div>
          <button class="btn" name="action" value="create">Shorten</button>
        </div>
      </form>
    </section>

    <div class="list-head" style="margin-top:32px">
      <h2>Your links</h2>
      <p><?= count($links) ?> <?= count($links) === 1 ? 'link' : 'links' ?> · <?= number_format($totalClicks) ?> <?= $totalClicks === 1 ? 'click' : 'clicks' ?></p>
    </div>
    <?php if (!$links): ?>
      <div class="links empty">No links yet. Your first one will show up here.</div>
    <?php else: ?>
      <ul class="links">
        <?php foreach ($links as $l): $short = $shortBase . $l['code']; ?>
          <li>
            <a class="short" href="<?= e($short) ?>" target="_blank" rel="noopener"><?= e($host . base_path() . $l['code']) ?></a>
            <div class="target" title="<?= e($l['url']) ?>"><?= e($l['url']) ?></div>
            <div class="meta"><?= number_format((int) $l['clicks']) ?> <?= (int) $l['clicks'] === 1 ? 'click' : 'clicks' ?> · created <?= e(short_date($l['created_at'])) ?><?= $l['last_click_at'] ? ' · last click ' . e(short_date($l['last_click_at'])) : '' ?></div>
            <div class="actions">
              <button type="button" class="btn btn-ghost btn-small" data-copy="<?= e($short) ?>">Copy</button>
              <form method="post" onsubmit="return confirm('Delete this link? It will stop working right away.')">
                <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
                <input type="hidden" name="id" value="<?= (int) $l['id'] ?>">
                <button class="btn btn-ghost btn-small btn-danger" name="action" value="delete" aria-label="Delete <?= e($l['code']) ?>">Delete</button>
              </form>
            </div>
          </li>
        <?php endforeach ?>
      </ul>
    <?php endif ?>
  </main>
  <script>
    document.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-copy]');
      if (!b) return;
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; }
      catch { b.textContent = 'Copy failed'; }
      setTimeout(() => { b.textContent = 'Copy'; }, 1500);
    });
  </script>
<?php endif ?>
</div>
</body>
</html>
