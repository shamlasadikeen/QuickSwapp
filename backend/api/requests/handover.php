<?php
// =====================================================================
// POST /api/requests/handover.php   (lender scans the borrower's QR code)
// Header: Authorization: Bearer <token>   <- the LENDER's login
// Body (JSON): { "qr_token" }
// Starts the loan: status 'on_loan', deposit held, due time = now + lend time.
// (The campus geofence check is added to this file on Day 5.)
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../requests.php';

require_method('POST');
$me      = require_auth();
$body    = read_json_body();
$qrToken = strtolower(trim((string) ($body['qr_token'] ?? '')));

if (!preg_match('/^[0-9a-f]{64}$/', $qrToken)) {
    send_json(422, false, 'This is not a QuickSwapp handover QR code.');
}

$pdo = get_db();
$pdo->beginTransaction();

$stmt = $pdo->prepare(
    'SELECT br.request_id, br.status, br.borrower_id, br.item_id, br.lend_minutes, i.owner_id, i.title, b.username AS borrower
     FROM borrow_requests br
     JOIN items i ON i.item_id = br.item_id
     JOIN users b ON b.user_id = br.borrower_id
     WHERE br.qr_token = ? FOR UPDATE'
);
$stmt->execute([$qrToken]);
$req = $stmt->fetch();

if (!$req) {
    $pdo->rollBack();
    send_json(404, false, 'QR code not recognised. Ask the borrower to refresh My Activity.');
}
if ((int) $req['owner_id'] !== $me['user_id']) {
    $pdo->rollBack();
    send_json(403, false, 'Only the owner of ' . $req['title'] . ' can scan this code.');
}
if ($req['status'] !== 'accepted') {
    $pdo->rollBack();
    send_json(409, false, 'This handover has already been done.');
}

// Start the loan. The QR code is cleared so it cannot be used twice.
$pdo->prepare(
    "UPDATE borrow_requests
     SET status = 'on_loan', qr_token = NULL, deposit_status = 'held',
         handed_over_at = NOW(), due_at = NOW() + INTERVAL lend_minutes MINUTE
     WHERE request_id = ?"
)->execute([$req['request_id']]);
$pdo->prepare("UPDATE items SET status = 'borrowed' WHERE item_id = ?")->execute([$req['item_id']]);

$stmt = $pdo->prepare("SELECT DATE_FORMAT(due_at, '%H:%i') FROM borrow_requests WHERE request_id = ?");
$stmt->execute([$req['request_id']]);
$dueTime = $stmt->fetchColumn();

notify($pdo, (int) $req['borrower_id'], 'request_update', 'Handover complete',
    'You have ' . $req['title'] . '. Please return it by ' . $dueTime . '.', (int) $req['request_id']);

$pdo->commit();

send_json(200, true, 'Handover complete!', [
    'request_id' => (int) $req['request_id'],
    'item'       => $req['title'],
    'borrower'   => $req['borrower'],
    'due_time'   => $dueTime,
    'lend_minutes' => (int) $req['lend_minutes'],
]);
