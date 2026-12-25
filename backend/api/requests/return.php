<?php
// =====================================================================
// POST /api/requests/return.php    (lender confirms the gadget came back)
// Header: Authorization: Bearer <token>   <- the LENDER's login
// Body (JSON): { "request_id", "condition": "same" | "minor_wear" | "damaged",
//                "deposit": "refund" | "keep" }
// Ends the loan: status 'returned', item available again, deposit refunded or kept.
// Fair-play rule: the deposit can only be kept if the gadget came back
// damaged or late. (The campus geofence check is added on Day 5.)
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../requests.php';

require_method('POST');
$me        = require_auth();
$body      = read_json_body();
$requestId = (int) ($body['request_id'] ?? 0);
$condition = (string) ($body['condition'] ?? '');
$deposit   = (string) ($body['deposit'] ?? '');
$report    = !empty($body['report']);                              // report the student (damaged only)
$details   = trim((string) ($body['report_details'] ?? ''));

$errors = [];
if (!in_array($condition, ['same', 'minor_wear', 'damaged'], true)) {
    $errors['condition'] = 'Choose the condition the gadget came back in.';
}
if (!in_array($deposit, ['refund', 'keep'], true)) {
    $errors['deposit'] = 'Choose whether to refund or keep the deposit.';
}
if ($report && $condition !== 'damaged') {
    $errors['report'] = 'You can only report the student if the gadget came back damaged.';
}
if ($report && mb_strlen($details) < 10) {
    $errors['report_details'] = 'Describe the damage in a few words (at least 10 characters).';
}
if (mb_strlen($details) > 1000) {
    $errors['report_details'] = 'Keep the description under 1000 characters.';
}
if ($errors) {
    send_json(422, false, 'Please check the return details.', ['errors' => $errors]);
}

$pdo = get_db();
$pdo->beginTransaction();

$stmt = $pdo->prepare(
    'SELECT br.request_id, br.status, br.borrower_id, br.item_id, br.deposit_amount,
            br.due_at < NOW() AS is_late,
            GREATEST(TIMESTAMPDIFF(MINUTE, br.due_at, NOW()), 0) AS minutes_late,
            i.owner_id, i.title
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

$late = (bool) $req['is_late'];
if ($deposit === 'keep' && $condition !== 'damaged' && !$late) {
    $pdo->rollBack();
    send_json(422, false, 'The deposit can only be kept if the gadget came back damaged or late.', [
        'errors' => ['deposit' => 'Returned on time and not damaged, so the deposit must be refunded.'],
    ]);
}

$depositStatus = (float) $req['deposit_amount'] > 0 ? ($deposit === 'keep' ? 'kept' : 'refunded') : 'not_paid';

$pdo->prepare(
    "UPDATE borrow_requests
     SET status = 'returned', returned_at = NOW(), return_condition = ?, deposit_status = ?
     WHERE request_id = ?"
)->execute([$condition, $depositStatus, $requestId]);
$pdo->prepare("UPDATE items SET status = 'available' WHERE item_id = ?")->execute([$req['item_id']]);

$amount = 'Rs. ' . number_format((float) $req['deposit_amount']);
$depositText = match ($depositStatus) {
    'refunded' => "Your $amount deposit is refunded.",
    'kept'     => "The owner kept your $amount deposit" . ($condition === 'damaged' ? ' (returned damaged).' : ' (returned late).'),
    default    => '',
};
$lateText = $late ? ' It was ' . (int) $req['minutes_late'] . ' min late.' : ' Returned on time - thank you!';

if ($report) {
    // Goes to the admin dashboard (Day 7) for review
    $pdo->prepare(
        "INSERT INTO reports (reporter_id, reported_user_id, reported_item_id, reason, details)
         VALUES (?, ?, ?, 'damaged_item', ?)"
    )->execute([$me['user_id'], $req['borrower_id'], $req['item_id'], $details]);
}

notify($pdo, (int) $req['borrower_id'], 'request_update', 'Return confirmed',
    trim($req['title'] . ' is back with its owner.' . $lateText . ' ' . $depositText), $requestId);

$pdo->commit();

send_json(200, true, 'Return confirmed!', [
    'request_id'     => $requestId,
    'on_time'        => !$late,
    'minutes_late'   => (int) $req['minutes_late'],
    'condition'      => $condition,
    'deposit_status' => $depositStatus,
    'reported'       => $report,
]);
