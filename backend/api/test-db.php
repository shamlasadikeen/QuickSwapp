<?php
// =====================================================================
// GET /api/test-db.php  -  checks PHP can reach the database.
// Open it in your browser. Delete this file before you hand in the project.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../helpers.php';
require_once __DIR__ . '/../db.php';

$count = (int) get_db()->query('SELECT COUNT(*) FROM categories')->fetchColumn();

send_json(200, true, 'Connected to quickswapp_db.', ['categories' => $count]);
