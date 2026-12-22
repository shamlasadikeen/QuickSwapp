<?php
// =====================================================================
// QuickSwapp API - shared helpers used by every API file
// =====================================================================
declare(strict_types=1);

// Every response is JSON
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// If anything crashes, send a clean JSON error instead of an HTML page.
// The real error is written to the Apache/PHP error log for you to read.
set_exception_handler(function (Throwable $e): void {
    error_log('[QuickSwapp API] ' . $e);
    send_json(500, false, 'Server error. Please try again later.');
});

/** Send a JSON response and stop the script. */
function send_json(int $status, bool $success, string $message, array $data = []): void
{
    http_response_code($status);
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data'    => (object) $data,
    ]);
    exit;
}

/** Only allow one HTTP method (e.g. 'POST') for this file. */
function require_method(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        send_json(405, false, "Use $method for this request.");
    }
}

/** Read the JSON body the app sent, as an array. */
function read_json_body(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($data)) {
        send_json(400, false, 'Request body must be valid JSON.');
    }
    return $data;
}

/** True if $text ends with $ending (works on every PHP version). */
function ends_with(string $text, string $ending): bool
{
    return $ending === '' || substr($text, -strlen($ending)) === $ending;
}

/** Full web address of a file inside the backend folder, e.g. 'uploads/items/a.jpg'
 *  -> 'http://192.168.1.5/QuickSwapp/backend/uploads/items/a.jpg' (works from the phone too). */
function backend_url(string $path): string
{
    $script = $_SERVER['SCRIPT_NAME'] ?? '';
    $pos    = strpos($script, '/api/');
    $base   = $pos === false ? '' : substr($script, 0, $pos);   // e.g. '/QuickSwapp/backend'
    $host   = $_SERVER['HTTP_HOST'] ?? 'localhost';

    return 'http://' . $host . $base . '/' . ltrim($path, '/');
}
