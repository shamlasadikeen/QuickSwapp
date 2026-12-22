<?php
// =====================================================================
// POST /api/auth/register.php
// Body (JSON): { "username", "email", "password", "confirm_password" }
// Creates an UNVERIFIED user and sends a 6-digit verification code.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../db.php';
require_once __DIR__ . '/../../mailer.php';

require_method('POST');
$body = read_json_body();

// ---------- 1. Read and clean the input ----------
$username = trim((string) ($body['username'] ?? ''));
$email    = strtolower(trim((string) ($body['email'] ?? '')));
$password = (string) ($body['password'] ?? '');
$confirm  = (string) ($body['confirm_password'] ?? '');

// ---------- 2. Validate (field name => error message) ----------
$errors = [];

if (!preg_match('/^[A-Za-z0-9_]{3,30}$/', $username)) {
    $errors['username'] = 'Username must be 3-30 letters, numbers or underscores.';
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 255) {
    $errors['email'] = 'Enter a valid email address.';
} elseif (!ends_with($email, '@' . ALLOWED_EMAIL_DOMAIN)) {
    $errors['email'] = 'Use your university email (@' . ALLOWED_EMAIL_DOMAIN . ').';
}

if (strlen($password) < 8 || strlen($password) > 72
    || !preg_match('/[A-Za-z]/', $password) || !preg_match('/\d/', $password)) {
    $errors['password'] = 'Password must be 8-72 characters with at least one letter and one number.';
}

if ($password !== $confirm) {
    $errors['confirm_password'] = 'Passwords do not match.';
}

if ($errors) {
    send_json(422, false, 'Please fix the highlighted fields.', ['errors' => $errors]);
}

// ---------- 3. Check username / email are not already taken ----------
$pdo = get_db();

$stmt = $pdo->prepare('SELECT username, email FROM users WHERE username = ? OR email = ?');
$stmt->execute([$username, $email]);

foreach ($stmt->fetchAll() as $row) {
    if (strcasecmp($row['email'], $email) === 0) {
        $errors['email'] = 'This email is already registered.';
    }
    if (strcasecmp($row['username'], $username) === 0) {
        $errors['username'] = 'This username is already taken.';
    }
}
if ($errors) {
    send_json(409, false, 'Account already exists.', ['errors' => $errors]);
}

// ---------- 4. Save user, empty profile and verification code ----------
$code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)'
    );
    $stmt->execute([$username, $email, password_hash($password, PASSWORD_DEFAULT)]);
    $userId = (int) $pdo->lastInsertId();

    $pdo->prepare('INSERT INTO user_profiles (user_id) VALUES (?)')->execute([$userId]);

    // Expiry is calculated by MySQL so PHP and MySQL time zones can't disagree.
    $stmt = $pdo->prepare(
        'INSERT INTO email_verifications (user_id, code_hash, expires_at)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))'
    );
    $stmt->execute([$userId, password_hash($code, PASSWORD_DEFAULT), VERIFICATION_CODE_MINUTES]);

    $pdo->commit();
} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    // 1062 = duplicate entry (two people registered the same name at the same moment)
    if (($e->errorInfo[1] ?? 0) === 1062) {
        send_json(409, false, 'This username or email is already registered.');
    }
    throw $e;
}

// ---------- 5. Send the code ----------
$sent = send_verification_email($email, $username, $code);

send_json(201, true,
    $sent ? 'Account created. Check your email for the verification code.'
          : 'Account created, but the email could not be sent. Please request a new code.',
    ['email' => $email]
);
