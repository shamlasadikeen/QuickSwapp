<?php
// =====================================================================
// POST /api/requests/not-returned.php   (lender: the gadget was never given back)
// Header: Authorization: Bearer <token>   <- the LENDER's login
// Body (JSON): { "request_id", "details": "what happened (10-1000 characters)" }
// What happens:
//   - the loan is closed as 'lost'
//   - the deposit is kept by the lender (if there was one)
//   - the gadget is hidden from Home (the lender can show it again from
//     My listings if it turns up)
//   - a 'not_returned' report about the borrower goes to the admin (Day 7)
//   - the borrower is notified
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../requests.php';

require_method('POST');
$me        = require_auth();
$body      = read_json_body();
$requestId = (int) ($body['request_id'] ?? 0);
$details   = trim((string) ($body['details'] ?? ''));

if (mb_strlen($details) < 10 || mb_strlen($details) > 1000) {
    send_json(422, false, 'Please check the details.', [
        'errors' => ['details' => 'Say briefly what happened (at least 10 characters).'],
    ]);
}

$pdo = get_db();
$pdo->beginTransaction();

$stmt = $pdo->prepare(
    'SELECT br.request_id, br.status, br.borrower_id, br.item_id, br.deposit_amount, i.owner_id, i.title
     FROM borrow_requests br JOIN items i ON i.item_id = br.item_id
     WHERE br.request_id = ? FOR UPDATE'
);
$stmt->execute([$requestId]);
$req = $stmt->fetch();

if (!$req || (int) $req['owner_id'] !== $me['user_id']) {
    $pdo->rollBack();
    send_json(404, false, 'Loan not found.');
}
if ($req['status'] !== 'on_loan') {
    $pdo->rollBack();
    send_json(409, false, 'This gadget is not on loan.');
}

$hasDeposit = (float) $req['deposit_amount'] > 0;

$pdo->prepare(
    "UPDATE borrow_requests SET status = 'lost', deposit_status = ? WHERE request_id = ?"
)->execute([$hasDeposit ? 'kept' : 'not_paid', $requestId]);
$pdo->prepare("UPDATE items SET status = 'hidden' WHERE item_id = ?")->execute([$req['item_id']]);
$pdo->prepare(
    "INSERT INTO reports (reporter_id, reported_user_id, reported_item_id, reason, details)
     VALUES (?, ?, ?, 'not_returned', ?)"
)->execute([$me['user_id'], $req['borrower_id'], $req['item_id'], $details]);

notify($pdo, (int) $req['borrower_id'], 'request_update', 'Gadget reported as not returned',
    'The owner reported that ' . $req['title'] . ' was not returned'
    . ($hasDeposit ? ' and kept your Rs. ' . number_format((float) $req['deposit_amount']) . ' deposit' : '')
    . '. QuickSwapp will review this. Please contact the owner.', $requestId);

$pdo->commit();

send_json(200, true, 'Reported. The loan is closed and QuickSwapp will review it.', [
    'deposit_status' => $hasDeposit ? 'kept' : 'not_paid',
]);
