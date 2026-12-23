<?php
// =====================================================================
// POST /api/items/verify.php      (Add Item - Verify step)
// Header: Authorization: Bearer <token>
// Body (JSON): { "item_id", "code" }
// Checks the 6-digit listing code. The item is posted later (publish.php).
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../verification.php';

require_method('POST');
$me   = require_auth();
$body = read_json_body();

$itemId = (int) ($body['item_id'] ?? 0);
$code   = trim((string) ($body['code'] ?? ''));

if (!preg_match('/^\d{6}$/', $code)) {
    send_json(422, false, 'Enter the 6-digit code from your email.', ['errors' => ['code' => 'Enter the 6-digit code.']]);
}

// ---------- 1. The item must be yours and still waiting ----------
$pdo  = get_db();
$stmt = $pdo->prepare('SELECT status FROM items WHERE item_id = ? AND owner_id = ?');
$stmt->execute([$itemId, $me['user_id']]);
$item = $stmt->fetch();

if (!$item) {
    send_json(404, false, 'Item not found.');
}
if ($item['status'] !== 'pending') {
    send_json(200, true, 'This item is already confirmed.');
}

// ---------- 2. Already verified? (e.g. the app was closed before Post) ----------
$stmt = $pdo->prepare(
    "SELECT COUNT(*) FROM email_verifications
     WHERE purpose = 'listing' AND item_id = ? AND used_at IS NOT NULL"
);
$stmt->execute([$itemId]);
if ((int) $stmt->fetchColumn() > 0) {
    send_json(200, true, 'Code already confirmed.');
}

// ---------- 3. Check the newest code ----------
$verification = latest_verification($pdo, $me['user_id'], 'listing', $itemId);

if (!$verification) {
    send_json(400, false, 'No active code. Tap "Resend Code" to get a new one.');
}
if ((int) $verification['is_expired'] === 1) {
    send_json(400, false, 'This code has expired. Tap "Resend Code" to get a new one.');
}
if ((int) $verification['attempts'] >= MAX_CODE_ATTEMPTS) {
    send_json(429, false, 'Too many wrong attempts. Tap "Resend Code" to get a new one.');
}

if (!password_verify($code, $verification['code_hash'])) {
    $pdo->prepare('UPDATE email_verifications SET attempts = attempts + 1 WHERE verification_id = ?')
        ->execute([$verification['verification_id']]);

    $left = MAX_CODE_ATTEMPTS - ((int) $verification['attempts'] + 1);
    send_json(400, false,
        $left > 0 ? "Incorrect code. $left attempt(s) left." : 'Incorrect code. Tap "Resend Code" to get a new one.',
        ['errors' => ['code' => 'Incorrect code.']]
    );
}

// ---------- 4. Correct: mark the code as used ----------
$pdo->prepare('UPDATE email_verifications SET used_at = NOW() WHERE verification_id = ?')
    ->execute([$verification['verification_id']]);

send_json(200, true, 'Code confirmed! Check the preview and post your item.');
