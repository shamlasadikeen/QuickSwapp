<?php

declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';

require_method('GET');
$user = require_auth();

send_json(200, true, 'Signed in.', ['user' => $user]);
