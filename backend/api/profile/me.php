<?php
// =====================================================================
// GET /api/profile/me.php              (Profile tab - student card)
// Header: Authorization: Bearer <token>
// Returns your account, profile details and borrowing/lending numbers.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('GET');
$me  = require_auth();
$pdo = get_db();
$uid = $me['user_id'];

$stmt = $pdo->prepare('SELECT full_name, course, phone, bio FROM user_profiles WHERE user_id = ?');
$stmt->execute([$uid]);
$profile = $stmt->fetch() ?: ['full_name' => null, 'course' => null, 'phone' => null, 'bio' => null];

$count = function (string $sql) use ($pdo, $uid): int {
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$uid]);
    return (int) $stmt->fetchColumn();
};

// Things you borrowed and gave back
$borrowed = $count("SELECT COUNT(*) FROM borrow_requests WHERE borrower_id = ? AND status = 'returned'");
$onTime   = $count("SELECT COUNT(*) FROM borrow_requests WHERE borrower_id = ? AND status = 'returned' AND returned_at <= due_at");
// Your items that others borrowed and gave back
$lent     = $count("SELECT COUNT(*) FROM borrow_requests br JOIN items i ON i.item_id = br.item_id
                    WHERE i.owner_id = ? AND br.status = 'returned'");
$listed   = $count("SELECT COUNT(*) FROM items WHERE owner_id = ? AND status IN ('available','borrowed')");

send_json(200, true, 'Profile loaded.', [
    'user'    => $me,
    'profile' => $profile,
    'stats'   => [
        'borrowed'        => $borrowed,
        'lent'            => $lent,
        'listed'          => $listed,
        'on_time_percent' => $borrowed > 0 ? (int) round($onTime * 100 / $borrowed) : null,
    ],
]);
