<?php
// =====================================================================
// QuickSwapp API - verification code helpers
// Used by resend-code.php now, and by the Add Item verify step later.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/config.php';

const MAX_CODE_ATTEMPTS     = 5;   // wrong guesses allowed per code
const RESEND_WAIT_SECONDS   = 60;  // how long before another code can be sent

/** Make a 6-digit code, save its hash, and return the plain code (to email it). */
function create_verification_code(PDO $pdo, int $userId, string $purpose = 'account', ?int $itemId = null): string
{
    $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

    $stmt = $pdo->prepare(
        'INSERT INTO email_verifications (user_id, purpose, item_id, code_hash, expires_at)
         VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))'
    );
    $stmt->execute([$userId, $purpose, $itemId, password_hash($code, PASSWORD_DEFAULT), VERIFICATION_CODE_MINUTES]);

    return $code;
}

/** The newest unused code for this user/purpose, or null. Adds 'is_expired' (0/1). */
function latest_verification(PDO $pdo, int $userId, string $purpose = 'account', ?int $itemId = null): ?array
{
    $stmt = $pdo->prepare(
        'SELECT verification_id, code_hash, attempts, (expires_at < NOW()) AS is_expired
         FROM email_verifications
         WHERE user_id = ? AND purpose = ? AND used_at IS NULL
           AND (item_id <=> ?)
         ORDER BY verification_id DESC
         LIMIT 1'
    );
    $stmt->execute([$userId, $purpose, $itemId]);
    $row = $stmt->fetch();

    return $row ?: null;
}

/** Seconds the user must still wait before another code can be sent (0 = can send now). */
function seconds_until_resend(PDO $pdo, int $userId, string $purpose = 'account'): int
{
    $stmt = $pdo->prepare(
        'SELECT TIMESTAMPDIFF(SECOND, MAX(created_at), NOW())
         FROM email_verifications WHERE user_id = ? AND purpose = ?'
    );
    $stmt->execute([$userId, $purpose]);
    $since = $stmt->fetchColumn();

    if ($since === null) {
        return 0;
    }
    return max(0, RESEND_WAIT_SECONDS - (int) $since);
}
