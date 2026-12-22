<?php
// =====================================================================
// QuickSwapp API - login tokens
// The app sends:   Authorization: Bearer <token>
// Use require_auth() at the top of any API that needs a logged-in user.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/db.php';

const TOKEN_DAYS = 30;   // how long a login lasts

/** Create a new login token for a user and return it (only the hash is stored). */
function create_auth_token(PDO $pdo, int $userId): string
{
    $token = bin2hex(random_bytes(32));   // 64 random characters

    $stmt = $pdo->prepare(
        'INSERT INTO auth_tokens (user_id, token_hash, expires_at)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))'
    );
    $stmt->execute([$userId, hash('sha256', $token), TOKEN_DAYS]);

    return $token;
}

/** Read the token from the Authorization header ('' if there is none). */
function get_bearer_token(): string
{
    // Apache on XAMPP sometimes hides this header, so check every place it can be.
    $header = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';

    if ($header === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $name => $value) {
            if (strcasecmp($name, 'Authorization') === 0) {
                $header = $value;
                break;
            }
        }
    }

    return preg_match('/^Bearer\s+([a-f0-9]{64})$/i', trim($header), $m) ? strtolower($m[1]) : '';
}

/** Return the logged-in user, or stop with 401 if the token is missing/invalid/expired. */
function require_auth(): array
{
    $token = get_bearer_token();
    if ($token === '') {
        send_json(401, false, 'Please sign in.');
    }

    $stmt = get_db()->prepare(
        'SELECT u.user_id, u.username, u.email
         FROM auth_tokens t
         JOIN users u ON u.user_id = t.user_id
         WHERE t.token_hash = ? AND t.expires_at > NOW()'
    );
    $stmt->execute([hash('sha256', $token)]);
    $user = $stmt->fetch();

    if (!$user) {
        send_json(401, false, 'Your session has expired. Please sign in again.');
    }

    $user['user_id'] = (int) $user['user_id'];
    return $user;
}
