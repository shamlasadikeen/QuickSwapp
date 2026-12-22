<?php
// =====================================================================
// POST /api/auth/resend-code.php
// Body (JSON): { "email" }
// Sends a new verification code (old codes stop working).
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../db.php';
require_once __DIR__ . '/../../mailer.php';
require_once __DIR__ . '/../../verification.php';

require_method('POST');
$body  = read_json_body();
$email = strtolower(trim((string) ($body['email'] ?? '')));

// ---------- 1. Find the account ----------
$pdo  = get_db();
$stmt = $pdo->prepare('SELECT user_id, username, is_verified FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user) {
    send_json(404, false, 'No account found with this email.');
}
if ((int) $user['is_verified'] === 1) {
    send_json(400, false, 'Your email is already verified. You can sign in.');
}

// ---------- 2. Stop people sending codes too quickly ----------
$wait = seconds_until_resend($pdo, (int) $user['user_id']);
if ($wait > 0) {
    send_json(429, false, "Please wait $wait seconds before requesting another code.", ['wait_seconds' => $wait]);
}

// ---------- 3. Create and send the new code ----------
$code = create_verification_code($pdo, (int) $user['user_id']);
$sent = send_verification_email($email, $user['username'], $code);

if (!$sent) {
    send_json(500, false, 'We could not send the email. Please try again later.');
}

send_json(200, true, 'A new code has been sent to your email.');
