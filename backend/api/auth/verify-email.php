<?php
// =====================================================================
// POST /api/auth/verify-email.php
// Body (JSON): { "email", "code" }
// Checks the 6-digit code and marks the account as verified.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../db.php';
require_once __DIR__ . '/../../verification.php';

require_method('POST');
$body = read_json_body();

$email = strtolower(trim((string) ($body['email'] ?? '')));
$code  = trim((string) ($body['code'] ?? ''));

if (!preg_match('/^\d{6}$/', $code)) {
    send_json(422, false, 'Enter the 6-digit code from your email.', ['errors' => ['code' => 'Enter the 6-digit code.']]);
}

// ---------- 1. Find the account ----------
$pdo  = get_db();
$stmt = $pdo->prepare('SELECT user_id, is_verified FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user) {
    send_json(404, false, 'No account found with this email.');
}
if ((int) $user['is_verified'] === 1) {
    send_json(200, true, 'Your email is already verified. You can sign in.');
}

// ---------- 2. Get the newest code ----------
$verification = latest_verification($pdo, (int) $user['user_id']);

if (!$verification) {
    send_json(400, false, 'No active code. Tap "Resend Code" to get a new one.');
}
if ((int) $verification['is_expired'] === 1) {
    send_json(400, false, 'This code has expired. Tap "Resend Code" to get a new one.');
}
if ((int) $verification['attempts'] >= MAX_CODE_ATTEMPTS) {
    send_json(429, false, 'Too many wrong attempts. Tap "Resend Code" to get a new one.');
}

// ---------- 3. Wrong code: count the attempt ----------
if (!password_verify($code, $verification['code_hash'])) {
    $pdo->prepare('UPDATE email_verifications SET attempts = attempts + 1 WHERE verification_id = ?')
        ->execute([$verification['verification_id']]);

    $left = MAX_CODE_ATTEMPTS - ((int) $verification['attempts'] + 1);
    send_json(400, false,
        $left > 0 ? "Incorrect code. $left attempt(s) left." : 'Incorrect code. Tap "Resend Code" to get a new one.',
        ['errors' => ['code' => 'Incorrect code.']]
    );
}

// ---------- 4. Correct code: use it and verify the account ----------
$pdo->beginTransaction();
$pdo->prepare('UPDATE email_verifications SET used_at = NOW() WHERE verification_id = ?')
    ->execute([$verification['verification_id']]);
$pdo->prepare('UPDATE users SET is_verified = 1 WHERE user_id = ?')
    ->execute([$user['user_id']]);
$pdo->commit();

send_json(200, true, 'Email verified! You can now sign in.');
