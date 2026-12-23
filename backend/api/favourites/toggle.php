<?php
// =====================================================================
// POST /api/favourites/toggle.php      (the heart on Item Details)
// Header: Authorization: Bearer <token>
// Body (JSON): { "item_id" }
// Adds the item to your favourites, or removes it if it is already there.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('POST');
$me     = require_auth();
$body   = read_json_body();
$itemId = (int) ($body['item_id'] ?? 0);
$pdo    = get_db();

$stmt = $pdo->prepare('SELECT COUNT(*) FROM items WHERE item_id = ?');
$stmt->execute([$itemId]);
if ((int) $stmt->fetchColumn() === 0) {
    send_json(404, false, 'Item not found.');
}

$stmt = $pdo->prepare('DELETE FROM favourites WHERE user_id = ? AND item_id = ?');
$stmt->execute([$me['user_id'], $itemId]);

if ($stmt->rowCount() > 0) {
    send_json(200, true, 'Removed from favourites.', ['is_favourite' => false]);
}

$pdo->prepare('INSERT INTO favourites (user_id, item_id) VALUES (?, ?)')->execute([$me['user_id'], $itemId]);
send_json(200, true, 'Added to favourites.', ['is_favourite' => true]);
