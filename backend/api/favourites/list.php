<?php
// =====================================================================
// GET /api/favourites/list.php         (Profile -> Saved gadgets)
// Header: Authorization: Bearer <token>
// Returns the items you saved with the heart, newest first.
// Items that are borrowed right now are included (status 'borrowed').
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('GET');
$me = require_auth();

$stmt = get_db()->prepare(
    "SELECT i.item_id, i.title, i.description, i.item_condition, i.status,
            i.deposit_amount, i.lend_minutes, i.location_note,
            i.is_borrowable, i.is_swappable, i.created_at,
            c.category_id, c.name AS category_name,
            l.name AS location_name, l.latitude, l.longitude,
            u.user_id AS owner_id, u.username AS owner_username, u.email AS owner_email,
            (SELECT im.image_url FROM item_images im
              WHERE im.item_id = i.item_id
              ORDER BY im.is_primary DESC, im.image_id ASC
              LIMIT 1) AS image_url
     FROM favourites f
     JOIN items            i ON i.item_id     = f.item_id
     JOIN categories       c ON c.category_id = i.category_id
     JOIN campus_locations l ON l.location_id = i.location_id
     JOIN users            u ON u.user_id     = i.owner_id
     WHERE f.user_id = ? AND i.status IN ('available', 'borrowed')
     ORDER BY f.created_at DESC"
);
$stmt->execute([$me['user_id']]);

$items = array_map(fn ($row) => [
    'item_id'        => (int) $row['item_id'],
    'title'          => $row['title'],
    'description'    => $row['description'],
    'condition'      => $row['item_condition'],
    'status'         => $row['status'],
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

send_json(200, true, 'Saved gadgets loaded.', ['items' => $items]);
