<?php
// =====================================================================
// GET /api/requests/list.php?role=borrowing   requests YOU sent
// GET /api/requests/list.php?role=lending     requests for YOUR items
// Header: Authorization: Bearer <token>
// Used by the My Activity tab. Newest first, at most 50.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../requests.php';

require_method('GET');
$me   = require_auth();
$role = ($_GET['role'] ?? 'borrowing') === 'lending' ? 'lending' : 'borrowing';

$where = $role === 'borrowing' ? 'br.borrower_id = ?' : 'i.owner_id = ?';

// Open requests first (pending, accepted, on loan), then finished ones
$stmt = get_db()->prepare(
    request_select_sql() . " WHERE $where
     ORDER BY FIELD(br.status, 'on_loan', 'accepted', 'pending') DESC, br.updated_at DESC, br.request_id DESC
     LIMIT 50"
);
$stmt->execute([$me['user_id']]);

$requests = array_map(fn ($row) => format_request($row, $role === 'borrowing'), $stmt->fetchAll());

send_json(200, true, 'Requests loaded.', ['role' => $role, 'requests' => $requests]);
