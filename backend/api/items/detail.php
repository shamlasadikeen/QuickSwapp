<?php
// =====================================================================
// GET /api/items/detail.php?id=12        (Item Details screen)
// Header: Authorization: Bearer <token>
// Returns one item with all its photos, the owner, your favourite and
// your latest open request for it.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('GET');
$me     = require_auth();
$itemId = (int) ($_GET['id'] ?? 0);
$pdo    = get_db();

// ---------- 1. The item ----------
$stmt = $pdo->prepare(
    'SELECT i.item_id, i.owner_id, i.title, i.description, i.item_condition, i.deposit_amount,
            i.lend_minutes, i.location_note, i.status, i.created_at,
            c.category_id, c.name AS category_name,
            l.name AS location_name, l.latitude, l.longitude,
            u.username, u.email, p.full_name, p.course
     FROM items i
     JOIN categories       c ON c.category_id = i.category_id
     JOIN campus_locations l ON l.location_id = i.location_id
     JOIN users            u ON u.user_id     = i.owner_id
     LEFT JOIN user_profiles p ON p.user_id   = i.owner_id
     WHERE i.item_id = ?'
);
$stmt->execute([$itemId]);
$row = $stmt->fetch();

$isMine = $row && (int) $row['owner_id'] === $me['user_id'];

// ---------- 2. Your latest open request for it ----------
$myRequest = null;
if ($row && !$isMine) {
    $stmt = $pdo->prepare(
        "SELECT request_id, status FROM borrow_requests
         WHERE item_id = ? AND borrower_id = ? AND status IN ('pending','accepted','on_loan')
         ORDER BY request_id DESC LIMIT 1"
    );
    $stmt->execute([$itemId, $me['user_id']]);
    $req = $stmt->fetch();
    if ($req) {
        $myRequest = ['request_id' => (int) $req['request_id'], 'status' => $req['status']];
    }
}

// Other students only see available items (or ones they have a request for)
if (!$row || $row['status'] === 'removed' || (!$isMine && $row['status'] !== 'available' && $myRequest === null)) {
    send_json(404, false, 'This item is no longer available.');
}

// ---------- 3. Photos ----------
$stmt = $pdo->prepare('SELECT image_url FROM item_images WHERE item_id = ? ORDER BY is_primary DESC, image_id ASC');
$stmt->execute([$itemId]);
$images = array_map(fn ($url) => backend_url($url), $stmt->fetchAll(PDO::FETCH_COLUMN));

// ---------- 4. Owner's lending record + your favourite ----------
$stmt = $pdo->prepare(
    "SELECT COUNT(*) FROM borrow_requests br JOIN items i ON i.item_id = br.item_id
     WHERE i.owner_id = ? AND br.status = 'returned'"
);
$stmt->execute([$row['owner_id']]);
$completedLends = (int) $stmt->fetchColumn();

$stmt = $pdo->prepare('SELECT COUNT(*) FROM favourites WHERE user_id = ? AND item_id = ?');
$stmt->execute([$me['user_id'], $itemId]);
$isFavourite = (int) $stmt->fetchColumn() > 0;

send_json(200, true, 'Item loaded.', ['item' => [
    'item_id'        => (int) $row['item_id'],
    'title'          => $row['title'],
    'description'    => $row['description'],
    'condition'      => $row['item_condition'],
    'deposit_amount' => (float) $row['deposit_amount'],
    'lend_minutes'   => (int) $row['lend_minutes'],
    'status'         => $row['status'],
    'category'       => ['category_id' => (int) $row['category_id'], 'name' => $row['category_name']],
    'location'       => [
        'name'      => $row['location_name'],
        'note'      => $row['location_note'],
        'latitude'  => $row['latitude']  !== null ? (float) $row['latitude']  : null,
        'longitude' => $row['longitude'] !== null ? (float) $row['longitude'] : null,
    ],
    'images'         => $images,
    'owner'          => [
        'user_id'         => (int) $row['owner_id'],
        'username'        => $row['username'],
        'full_name'       => $row['full_name'],
        'course'          => $row['course'],
        'completed_lends' => $completedLends,
    ],
    'is_mine'        => $isMine,
    'is_favourite'   => $isFavourite,
    'my_request'     => $myRequest,
    'created_at'     => $row['created_at'],
]]);
