<?php
// =====================================================================
// Shared helpers for borrow requests (used by api/requests/*.php)
// =====================================================================
declare(strict_types=1);

/** Statuses where the item is promised to someone (nobody else may request it). */
const ACTIVE_REQUEST_STATUSES = "('accepted','on_loan')";

/** Adds a notification for a user (shown on the Notifications screen later). */
function notify(PDO $pdo, int $userId, string $type, string $title, string $message, ?int $relatedId = null): void
{
    $pdo->prepare('INSERT INTO notifications (user_id, type, title, message, related_id) VALUES (?, ?, ?, ?, ?)')
        ->execute([$userId, $type, substr($title, 0, 100), substr($message, 0, 255), $relatedId]);
}

/**
 * The columns every request list needs. Seconds are worked out by the database,
 * so the phone's clock or time zone never matters.
 */
function request_select_sql(): string
{
    return 'SELECT br.request_id, br.status, br.message, br.deposit_amount, br.lend_minutes,
                   br.qr_token, br.deposit_status, br.return_condition,
                   br.created_at, br.handed_over_at, br.due_at, br.returned_at,
                   TIMESTAMPDIFF(SECOND, NOW(), br.due_at) AS due_in_seconds,
                   (br.returned_at <= br.due_at) AS returned_on_time,
                   i.item_id, i.title, i.owner_id, i.location_note,
                   l.name AS location_name,
                   (SELECT im.image_url FROM item_images im WHERE im.item_id = i.item_id
                     ORDER BY im.is_primary DESC, im.image_id ASC LIMIT 1) AS image_url,
                   o.username AS owner_username,
                   b.user_id AS borrower_id, b.username AS borrower_username, b.email AS borrower_email,
                   bp.full_name AS borrower_full_name, bp.course AS borrower_course
            FROM borrow_requests br
            JOIN items            i  ON i.item_id     = br.item_id
            JOIN campus_locations l  ON l.location_id = i.location_id
            JOIN users            o  ON o.user_id     = i.owner_id
            JOIN users            b  ON b.user_id     = br.borrower_id
            LEFT JOIN user_profiles bp ON bp.user_id  = br.borrower_id';
}

/** One request in the format the app expects. The QR code is only shown to the borrower. */
function format_request(array $row, bool $isBorrower): array
{
    return [
        'request_id'     => (int) $row['request_id'],
        'status'         => $row['status'],
        'message'        => $row['message'],
        'deposit_amount' => (float) $row['deposit_amount'],
        'lend_minutes'   => (int) $row['lend_minutes'],
        'deposit_status' => $row['deposit_status'],
        'qr_token'       => $isBorrower && $row['status'] === 'accepted' ? $row['qr_token'] : null,
        'created_at'     => $row['created_at'],
        'handed_over_at' => $row['handed_over_at'],
        'due_at'         => $row['due_at'],
        'returned_at'    => $row['returned_at'],
        'due_in_seconds' => $row['due_in_seconds'] !== null ? (int) $row['due_in_seconds'] : null,
        'return_condition' => $row['return_condition'],
        'returned_on_time' => $row['returned_on_time'] !== null ? (bool) $row['returned_on_time'] : null,
        'item'           => [
            'item_id'   => (int) $row['item_id'],
            'title'     => $row['title'],
            'location'  => $row['location_note'] ? $row['location_name'] . ', ' . $row['location_note'] : $row['location_name'],
            'image_url' => $row['image_url'] ? backend_url($row['image_url']) : null,
        ],
        'owner'          => ['user_id' => (int) $row['owner_id'], 'username' => $row['owner_username']],
        'borrower'       => [
            'user_id'   => (int) $row['borrower_id'],
            'username'  => $row['borrower_username'],
            'full_name' => $row['borrower_full_name'],
            'course'    => $row['borrower_course'],
        ],
    ];
}
