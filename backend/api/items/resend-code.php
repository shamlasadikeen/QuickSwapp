<?php
// =====================================================================
// POST /api/items/resend-code.php  (Add Item - "Resend Code")
// Header: Authorization: Bearer <token>
// Body (JSON): { "item_id" }
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../verification.php';
require_once __DIR__ . '/../../mailer.php';

require_method('POST');
$me   = require_auth();
$body = read_json_body();

$itemId = (int) ($body['item_id'] ?? 0);

$pdo  = get_db();
$stmt = $pdo->prepare('SELECT title, status FROM items WHERE item_id = ? AND owner_id = ?');
$stmt->execute([$itemId, $me['user_id']]);
$item = $stmt->fetch();

if (!$item) {
    send_json(404, false, 'Item not found.');
}
if ($item['status'] !== 'pending') {
    send_json(400, false, 'This item is already posted.');
}

$wait = seconds_until_resend($pdo, $me['user_id'], 'listing');
if ($wait > 0) {
    send_json(429, false, "Please wait $wait seconds before asking for a new code.", ['wait_seconds' => $wait]);
}

$code = create_verification_code($pdo, $me['user_id'], 'listing', $itemId);
$sent = send_listing_code_email($me['email'], $me['username'], $code, $item['title']);

if (!$sent) {
    send_json(500, false, 'The email could not be sent. Please try again later.');
}
send_json(200, true, 'A new code has been sent to your email.');
