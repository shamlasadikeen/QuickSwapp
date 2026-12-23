<?php
// =====================================================================
// POST /api/items/publish.php      (Add Item - "Post" on the Preview step)
// Header: Authorization: Bearer <token>
// Body (JSON): { "item_id" }
// Makes a verified item 'available', so everyone sees it on Home.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('POST');
$me   = require_auth();
$body = read_json_body();

$itemId = (int) ($body['item_id'] ?? 0);

$pdo  = get_db();
$stmt = $pdo->prepare('SELECT status FROM items WHERE item_id = ? AND owner_id = ?');
$stmt->execute([$itemId, $me['user_id']]);
$item = $stmt->fetch();

if (!$item) {
    send_json(404, false, 'Item not found.');
}
if ($item['status'] === 'available') {
    send_json(200, true, 'Your item is already posted.');
}
if ($item['status'] !== 'pending') {
    send_json(400, false, 'This item cannot be posted.');
}

// The listing code must have been confirmed first
$stmt = $pdo->prepare(
    "SELECT COUNT(*) FROM email_verifications
     WHERE purpose = 'listing' AND item_id = ? AND used_at IS NOT NULL"
);
$stmt->execute([$itemId]);
if ((int) $stmt->fetchColumn() === 0) {
    send_json(403, false, 'Please confirm the code from your email first.');
}

$pdo->prepare("UPDATE items SET status = 'available' WHERE item_id = ?")->execute([$itemId]);

send_json(200, true, 'Your item is now live on QuickSwapp!');
