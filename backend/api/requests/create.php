<?php
// =====================================================================
// POST /api/requests/create.php        (Item Details - "Send Borrow Request")
// Header: Authorization: Bearer <token>
// Body (JSON): { "item_id", "message" (optional, max 500) }
// Creates a 'pending' borrow request and notifies the owner.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('POST');
$me      = require_auth();
$body    = read_json_body();
$itemId  = (int) ($body['item_id'] ?? 0);
$message = trim((string) ($body['message'] ?? ''));

$length = function_exists('mb_strlen') ? mb_strlen($message, 'UTF-8') : strlen($message);
if ($length > 500) {
    send_json(422, false, 'Your message must be 500 characters or fewer.', ['errors' => ['message' => 'Max 500 characters.']]);
}

$pdo = get_db();

// ---------- 1. The item must be available and not yours ----------
$stmt = $pdo->prepare('SELECT owner_id, title, status, deposit_amount, lend_minutes, is_borrowable FROM items WHERE item_id = ?');
$stmt->execute([$itemId]);
$item = $stmt->fetch();

if (!$item || $item['status'] !== 'available' || !(int) $item['is_borrowable']) {
    send_json(404, false, 'This item is no longer available.');
}
if ((int) $item['owner_id'] === $me['user_id']) {
    send_json(400, false, 'You cannot borrow your own item.');
}

// ---------- 2. Not promised to someone else, and only one open request per item ----------
$stmt = $pdo->prepare("SELECT COUNT(*) FROM borrow_requests WHERE item_id = ? AND status IN ('accepted','on_loan')");
$stmt->execute([$itemId]);
if ((int) $stmt->fetchColumn() > 0) {
    send_json(409, false, 'Someone else is borrowing this item right now.');
}

$stmt = $pdo->prepare(
    "SELECT COUNT(*) FROM borrow_requests
     WHERE item_id = ? AND borrower_id = ? AND status IN ('pending','accepted','on_loan')"
);
$stmt->execute([$itemId, $me['user_id']]);
if ((int) $stmt->fetchColumn() > 0) {
    send_json(409, false, 'You have already requested this item.');
}

// ---------- 3. Save the request + tell the owner ----------
$pdo->beginTransaction();

$pdo->prepare(
    'INSERT INTO borrow_requests (item_id, borrower_id, message, deposit_amount, lend_minutes)
     VALUES (?, ?, ?, ?, ?)'
)->execute([$itemId, $me['user_id'], $message !== '' ? $message : null, $item['deposit_amount'], $item['lend_minutes']]);
$requestId = (int) $pdo->lastInsertId();

$pdo->prepare(
    "INSERT INTO notifications (user_id, type, title, message, related_id)
     VALUES (?, 'borrow_request', 'New borrow request', ?, ?)"
)->execute([
    $item['owner_id'],
    substr($me['username'] . ' wants to borrow your ' . $item['title'] . '.', 0, 255),
    $requestId,
]);

$pdo->commit();

send_json(201, true, 'Request sent! The owner will accept or decline it.', [
    'request' => ['request_id' => $requestId, 'status' => 'pending'],
]);
