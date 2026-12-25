<?php
// =====================================================================
// POST /api/items/manage.php    (owner pauses, resumes or deletes a listing)
// Header: Authorization: Bearer <token>
// Body (JSON): { "item_id", "action": "pause" | "resume" | "delete" }
//   pause  - hide it from Home while you don't have it (status 'hidden')
//   resume - show it on Home again (status 'available')
//   delete - remove the listing (status 'removed'; loan history is kept)
// Not allowed while the gadget is promised to someone or on loan.
// Waiting requests are declined automatically on pause/delete.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../requests.php';

require_method('POST');
$me     = require_auth();
$body   = read_json_body();
$itemId = (int) ($body['item_id'] ?? 0);
$action = (string) ($body['action'] ?? '');

if (!in_array($action, ['pause', 'resume', 'delete'], true)) {
    send_json(422, false, 'Choose pause, resume or delete.');
}

$pdo = get_db();
$pdo->beginTransaction();

$stmt = $pdo->prepare('SELECT item_id, owner_id, title, status FROM items WHERE item_id = ? FOR UPDATE');
$stmt->execute([$itemId]);
$item = $stmt->fetch();

if (!$item || (int) $item['owner_id'] !== $me['user_id'] || $item['status'] === 'removed') {
    $pdo->rollBack();
    send_json(404, false, 'Item not found.');
}

$stmt = $pdo->prepare("SELECT COUNT(*) FROM borrow_requests WHERE item_id = ? AND status IN ('accepted','on_loan')");
$stmt->execute([$itemId]);
if ((int) $stmt->fetchColumn() > 0) {
    $pdo->rollBack();
    send_json(409, false, 'Someone is borrowing this gadget (or about to). Finish the loan first.');
}

if ($action === 'resume') {
    if ($item['status'] !== 'hidden') {
        $pdo->rollBack();
        send_json(409, false, $item['status'] === 'pending' ? 'Finish posting this item first.' : 'This item is already available.');
    }
    $pdo->prepare("UPDATE items SET status = 'available' WHERE item_id = ?")->execute([$itemId]);
    $pdo->commit();
    send_json(200, true, $item['title'] . ' is available on Home again.', ['status' => 'available']);
}

if ($action === 'pause' && $item['status'] !== 'available') {
    $pdo->rollBack();
    send_json(409, false, 'Only available items can be paused.');
}

// Pause or delete: tell everyone who is still waiting
$stmt = $pdo->prepare("SELECT request_id, borrower_id FROM borrow_requests WHERE item_id = ? AND status = 'pending'");
$stmt->execute([$itemId]);
foreach ($stmt->fetchAll() as $waiting) {
    $pdo->prepare("UPDATE borrow_requests SET status = 'rejected' WHERE request_id = ?")->execute([$waiting['request_id']]);
    notify($pdo, (int) $waiting['borrower_id'], 'request_update', 'Request declined',
        $item['title'] . ' is no longer available to borrow.', (int) $waiting['request_id']);
}

$newStatus = $action === 'pause' ? 'hidden' : 'removed';
$pdo->prepare('UPDATE items SET status = ? WHERE item_id = ?')->execute([$newStatus, $itemId]);
if ($action === 'delete') {
    $pdo->prepare('DELETE FROM favourites WHERE item_id = ?')->execute([$itemId]); // saved lists stay tidy
}
$pdo->commit();

send_json(200, true, $action === 'pause' ? $item['title'] . ' is hidden from Home.' : $item['title'] . ' was deleted.', ['status' => $newStatus]);
