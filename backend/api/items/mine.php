<?php
// =====================================================================
// GET /api/items/mine.php      (the gadgets YOU listed - "My listings")
// Header: Authorization: Bearer <token>
// Every status except 'removed', newest first, with what is happening now.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('GET');
$me = require_auth();

$stmt = get_db()->prepare(
    "SELECT i.item_id, i.title, i.status, i.deposit_amount, i.lend_minutes, i.location_note, i.created_at,
            l.name AS location_name,
            (SELECT im.image_url FROM item_images im WHERE im.item_id = i.item_id
              ORDER BY im.is_primary DESC, im.image_id ASC LIMIT 1) AS image_url,
            (SELECT COUNT(*) FROM borrow_requests br WHERE br.item_id = i.item_id AND br.status = 'pending') AS pending_requests,
            (SELECT br.status FROM borrow_requests br WHERE br.item_id = i.item_id
              AND br.status IN ('accepted','on_loan') LIMIT 1) AS active_status,
            (SELECT COUNT(*) FROM borrow_requests br WHERE br.item_id = i.item_id AND br.status = 'returned') AS times_lent
     FROM items i
     JOIN campus_locations l ON l.location_id = i.location_id
     WHERE i.owner_id = ? AND i.status <> 'removed'
     ORDER BY i.created_at DESC, i.item_id DESC"
);
$stmt->execute([$me['user_id']]);

$items = array_map(fn ($r) => [
    'item_id'          => (int) $r['item_id'],
    'title'            => $r['title'],
    'status'           => $r['status'],
    'deposit_amount'   => (float) $r['deposit_amount'],
    'lend_minutes'     => (int) $r['lend_minutes'],
    'location'         => $r['location_note'] ? $r['location_name'] . ', ' . $r['location_note'] : $r['location_name'],
    'image_url'        => $r['image_url'] ? backend_url($r['image_url']) : null,
    'pending_requests' => (int) $r['pending_requests'],
    'active_status'    => $r['active_status'],          // 'accepted', 'on_loan' or null
    'times_lent'       => (int) $r['times_lent'],
], $stmt->fetchAll());

send_json(200, true, 'Your listings.', ['items' => $items]);
