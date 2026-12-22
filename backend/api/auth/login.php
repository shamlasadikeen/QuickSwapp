<?php
// =====================================================================
// POST /api/auth/login.php
// Body (JSON): { "email", "password" }
// Returns a login token. Unverified accounts are NOT allowed in.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../db.php';
require_once __DIR__ . '/../../auth.php';

require_method('POST');
$body = read_json_body();

$email    = strtolower(trim((string) ($body['email'] ?? '')));
$password = (string) ($body['password'] ?? '');

if ($email === '' || $password === '') {
    send_json(422, false, 'Enter your email and password.');
}

// ---------- 1. Check email + password ----------
$pdo  = get_db();
$stmt = $pdo->prepare('SELECT user_id, username, email, password_hash, is_verified FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

// Same message for "no account" and "wrong password", so nobody can guess which emails exist.
if (!$user || !password_verify($password, $user['password_hash'])) {
    send_json(401, false, 'Incorrect email or password.');
}

// ---------- 2. Block unverified accounts ----------
if ((int) $user['is_verified'] !== 1) {
    send_json(403, false, 'Please verify your email before signing in.', [
        'needs_verification' => true,
        'email'              => $user['email'],
    ]);
}

// ---------- 3. Create a login token ----------
$token = create_auth_token($pdo, (int) $user['user_id']);

send_json(200, true, 'Signed in successfully.', [
    'token' => $token,
    'user'  => [
        'user_id'  => (int) $user['user_id'],
        'username' => $user['username'],
        'email'    => $user['email'],
    ],
]);
