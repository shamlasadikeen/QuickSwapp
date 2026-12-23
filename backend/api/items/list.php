<?php
// =====================================================================
// GET /api/items/list.php
// Header: Authorization: Bearer <token>
// Optional: ?category_id=2   only this category
//           ?search=charger  title or description contains this text
//           ?limit=20        how many items (1-50, default 20)
// Returns AVAILABLE items, newest first, for the Home screen.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('GET');
$me = require_auth();

// ---------- 1. Read the filters ----------
$categoryId = (int) ($_GET['category_id'] ?? 0);
$search     = trim((string) ($_GET['search'] ?? ''));
$limit      = max(1, min(50, (int) ($_GET['limit'] ?? 20)));

$where  = [
    "i.status = 'available'",
    // hide items already promised to someone (accepted, waiting for the handover)
    "NOT EXISTS (SELECT 1 FROM borrow_requests br WHERE br.item_id = i.item_id AND br.status IN ('accepted','on_loan'))",
];
$params = [];

if ($categoryId > 0) {
    $where[]  = 'i.category_id = ?';
    $params[] = $categoryId;
}
if ($search !== '') {
    // Escape % and _ so they are searched as normal characters
    $like     = '%' . addcslashes($search, '%_\\') . '%';
    $where[]  = '(i.title LIKE ? OR i.description LIKE ?)';
    $params[] = $like;
    $params[] = $like;
}

// ---------- 2. Load the items (+ category, location, owner, cover photo) ----------
$sql = 'SELECT i.item_id, i.title, i.description, i.item_condition,
               i.deposit_amount, i.lend_minutes, i.location_note,
               i.is_borrowable, i.is_swappable, i.created_at,
               c.category_id, c.name AS category_name,
               l.name AS location_name, l.latitude, l.longitude,
               u.user_id AS owner_id, u.username AS owner_username, u.email AS owner_email,
               (SELECT im.image_url FROM item_images im
                 WHERE im.item_id = i.item_id
                 ORDER BY im.is_primary DESC, im.image_id ASC
                 LIMIT 1) AS image_url
        FROM items i
        JOIN categories       c ON c.category_id = i.category_id
        JOIN campus_locations l ON l.location_id = i.location_id
        JOIN users            u ON u.user_id     = i.owner_id
        WHERE ' . implode(' AND ', $where) . '
        ORDER BY i.created_at DESC, i.item_id DESC
        LIMIT ' . $limit;

$stmt = get_db()->prepare($sql);
$stmt->execute($params);

// ---------- 3. Send them in a tidy format ----------
$items = array_map(fn ($row) => [
    'item_id'        => (int) $row['item_id'],
    'title'          => $row['title'],
    'description'    => $row['description'],
    'condition'      => $row['item_condition'],
    'deposit_amount' => (float) $row['deposit_amount'],
    'lend_minutes'   => (int) $row['lend_minutes'],
    'is_borrowable'  => (bool) $row['is_borrowable'],
    'is_swappable'   => (bool) $row['is_swappable'],
    'category'       => ['category_id' => (int) $row['category_id'], 'name' => $row['category_name']],
    'location'       => [
        'name'      => $row['location_name'],
        'note'      => $row['location_note'],
        'latitude'  => $row['latitude']  !== null ? (float) $row['latitude']  : null,
        'longitude' => $row['longitude'] !== null ? (float) $row['longitude'] : null,
    ],
    'owner'          => [
        'user_id'  => (int) $row['owner_id'],
        'username' => $row['owner_username'],
        'email'    => $row['owner_email'],
    ],
    'is_mine'        => (int) $row['owner_id'] === $me['user_id'],
    'image_url'      => $row['image_url'] ? backend_url($row['image_url']) : null,
    'created_at'     => $row['created_at'],
], $stmt->fetchAll());

send_json(200, true, 'Items loaded.', ['items' => $items]);
