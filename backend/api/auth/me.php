<?php
// =====================================================================
// GET /api/auth/me.php
// Header: Authorization: Bearer <token>
// Returns the signed-in user (the app uses this to check the token).
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('GET');
$user = require_auth();

send_json(200, true, 'Signed in.', ['user' => $user]);
