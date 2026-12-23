<?php
// =====================================================================
// POST /api/requests/respond.php    (owner accepts or declines)
// Header: Authorization: Bearer <token>
// Body (JSON): { "request_id", "action": "accept" | "decline" }
// Accepting creates the QR code for the handover and declines the
// other waiting requests for the same item.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../requests.php';

require_method('POST');
$me        = require_auth();
$body      = read_json_body();
$requestId = (int) ($body['request_id'] ?? 0);
$action    = (string) ($body['action'] ?? '');

if (!in_array($action, ['accept', 'decline'], true)) {
    send_json(422, false, 'Choose accept or decline.');
}

$pdo = get_db();
$pdo->beginTransaction();

// Lock the request so two taps cannot accept it twice
$stmt = $pdo->prepare(
    'SELECT br.request_id, br.status, br.borrower_id, br.item_id, i.owner_id, i.title, i.status AS item_status
     FROM borrow_requests br JOIN items i ON i.item_id = br.item_id
     WHERE br.request_id = ? FOR UPDATE'
);
$stmt->execute([$requestId]);
$req = $stmt->fetch();

if (!$req || (int) $req['owner_id'] !== $me['user_id']) {
    $pdo->rollBack();
    send_json(404, false, 'Request not found.');
}
if ($req['status'] !== 'pending') {
    $pdo->rollBack();
    send_json(409, false, 'This request has already been answered.');
}

if ($action === 'decline') {
    $pdo->prepare("UPDATE borrow_requests SET status = 'rejected' WHERE request_id = ?")->execute([$requestId]);
    notify($pdo, (int) $req['borrower_id'], 'request_update', 'Request declined',
        'Your request for ' . $req['title'] . ' was declined. Try another gadget.', $requestId);
    $pdo->commit();
    send_json(200, true, 'Request declined.', ['status' => 'rejected']);
}

// ---------- Accept ----------
$stmt = $pdo->prepare('SELECT COUNT(*) FROM borrow_requests WHERE item_id = ? AND status IN ' . ACTIVE_REQUEST_STATUSES);
$stmt->execute([$req['item_id']]);
if ((int) $stmt->fetchColumn() > 0 || $req['item_status'] !== 'available') {
    $pdo->rollBack();
    send_json(409, false, 'You already accepted another request for this item.');
}

$qrToken = bin2hex(random_bytes(32));   // 64 random characters inside the QR code
$pdo->prepare("UPDATE borrow_requests SET status = 'accepted', qr_token = ? WHERE request_id = ?")
    ->execute([$qrToken, $requestId]);
notify($pdo, (int) $req['borrower_id'], 'qr_code', 'Request accepted',
    $req['title'] . ' is yours to collect. Open My Activity and show your QR code at the handover.', $requestId);

// Everyone else waiting for this item is told it has gone
$stmt = $pdo->prepare("SELECT request_id, borrower_id FROM borrow_requests WHERE item_id = ? AND status = 'pending'");
$stmt->execute([$req['item_id']]);
foreach ($stmt->fetchAll() as $other) {
    $pdo->prepare("UPDATE borrow_requests SET status = 'rejected' WHERE request_id = ?")->execute([$other['request_id']]);
    notify($pdo, (int) $other['borrower_id'], 'request_update', 'Request declined',
        $req['title'] . ' was lent to another student.', (int) $other['request_id']);
}

$pdo->commit();
send_json(200, true, 'Request accepted! Scan the borrower\'s QR code when you meet.', ['status' => 'accepted']);
