<?php
// =====================================================================
// POST /api/requests/cancel.php     (borrower changes their mind)
// Header: Authorization: Bearer <token>
// Body (JSON): { "request_id" }
// Only before the handover (status pending or accepted).
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../requests.php';

require_method('POST');
$me        = require_auth();
$body      = read_json_body();
$requestId = (int) ($body['request_id'] ?? 0);
$pdo       = get_db();

$stmt = $pdo->prepare(
    'SELECT br.status, br.borrower_id, i.owner_id, i.title
     FROM borrow_requests br JOIN items i ON i.item_id = br.item_id WHERE br.request_id = ?'
);
$stmt->execute([$requestId]);
$req = $stmt->fetch();

if (!$req || (int) $req['borrower_id'] !== $me['user_id']) {
    send_json(404, false, 'Request not found.');
}
if (!in_array($req['status'], ['pending', 'accepted'], true)) {
    send_json(409, false, 'This request can no longer be cancelled.');
}

$pdo->prepare("UPDATE borrow_requests SET status = 'cancelled', qr_token = NULL WHERE request_id = ?")->execute([$requestId]);
notify($pdo, (int) $req['owner_id'], 'request_update', 'Request cancelled',
    $me['username'] . ' cancelled their request for ' . $req['title'] . '.', $requestId);

send_json(200, true, 'Request cancelled.', ['status' => 'cancelled']);
