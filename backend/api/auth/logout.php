<?php
// =====================================================================
// POST /api/auth/logout.php
// Header: Authorization: Bearer <token>
// Deletes this login token, so it can't be used again.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('POST');
require_auth();   // must be a valid token

get_db()->prepare('DELETE FROM auth_tokens WHERE token_hash = ?')
        ->execute([hash('sha256', get_bearer_token())]);

send_json(200, true, 'Signed out.');
