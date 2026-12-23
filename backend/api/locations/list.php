<?php
// =====================================================================
// GET /api/locations/list.php
// Header: Authorization: Bearer <token>
// Returns the campus locations where gadgets are handed over.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('GET');
require_auth();

$rows = get_db()
    ->query('SELECT location_id, name, latitude, longitude FROM campus_locations ORDER BY name')
    ->fetchAll();

$locations = array_map(fn ($row) => [
    'location_id' => (int) $row['location_id'],
    'name'        => $row['name'],
    'latitude'    => $row['latitude']  !== null ? (float) $row['latitude']  : null,
    'longitude'   => $row['longitude'] !== null ? (float) $row['longitude'] : null,
], $rows);

send_json(200, true, 'Locations loaded.', ['locations' => $locations]);
