<?php
// =====================================================================
// GET /api/categories/list.php
// Header: Authorization: Bearer <token>
// Returns every category (for the chips on the Home screen).
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('GET');
require_auth();

$rows = get_db()
    ->query('SELECT category_id, name FROM categories ORDER BY category_id')
    ->fetchAll();

$categories = array_map(fn ($row) => [
    'category_id' => (int) $row['category_id'],
    'name'        => $row['name'],
], $rows);

send_json(200, true, 'Categories loaded.', ['categories' => $categories]);
