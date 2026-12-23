<?php
// =====================================================================
// POST /api/items/create.php      (Add Item - after the Details step)
// Header: Authorization: Bearer <token>
// Body: multipart/form-data
//   title, category_id, location_id, location_note (optional),
//   description (optional), condition, deposit_amount, lend_minutes,
//   photos[]  (2 to 5 pictures: JPG, PNG or WEBP, max 8 MB each)
// Saves the item as 'pending' and emails a 6-digit code to the owner.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../verification.php';
require_once __DIR__ . '/../../mailer.php';

const MIN_PHOTOS      = 2;
const MAX_PHOTOS      = 5;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;   // 8 MB
const PHOTO_TYPES     = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

/** Length in characters (works even if PHP's mbstring add-on is switched off). */
function text_length(string $text): int
{
    return function_exists('mb_strlen') ? mb_strlen($text, 'UTF-8') : strlen($text);
}

require_method('POST');
$me = require_auth();

// If the photos are bigger than PHP allows, PHP throws the whole form away
if (empty($_POST) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    send_json(413, false, 'The photos are too large. Please choose smaller pictures.');
}

// ---------- 1. Read and check the details ----------
$title        = trim((string) ($_POST['title'] ?? ''));
$categoryId   = (int) ($_POST['category_id'] ?? 0);
$locationId   = (int) ($_POST['location_id'] ?? 0);
$locationNote = trim((string) ($_POST['location_note'] ?? ''));
$description  = trim((string) ($_POST['description'] ?? ''));
$condition    = (string) ($_POST['condition'] ?? 'good');
$deposit      = trim((string) ($_POST['deposit_amount'] ?? ''));
$lendMinutes  = (int) ($_POST['lend_minutes'] ?? 0);

$pdo    = get_db();
$errors = [];

if (text_length($title) < 3 || text_length($title) > 100) {
    $errors['title'] = 'Item name must be 3 to 100 characters.';
}
$check = $pdo->prepare('SELECT COUNT(*) FROM categories WHERE category_id = ?');
$check->execute([$categoryId]);
if ((int) $check->fetchColumn() === 0) {
    $errors['category_id'] = 'Choose a category.';
}
$check = $pdo->prepare('SELECT COUNT(*) FROM campus_locations WHERE location_id = ?');
$check->execute([$locationId]);
if ((int) $check->fetchColumn() === 0) {
    $errors['location_id'] = 'Choose a campus location.';
}
if (text_length($locationNote) > 100) {
    $errors['location_note'] = 'Location note must be 100 characters or fewer.';
}
if (text_length($description) > 1000) {
    $errors['description'] = 'Description must be 1000 characters or fewer.';
}
if (!in_array($condition, ['new', 'like_new', 'good', 'fair'], true)) {
    $errors['condition'] = 'Choose the condition.';
}
if (!preg_match('/^\d{1,6}(\.\d{1,2})?$/', $deposit) || (float) $deposit > 100000) {
    $errors['deposit_amount'] = 'Enter a deposit between Rs. 0 and Rs. 100,000.';
}
if ($lendMinutes < 5 || $lendMinutes > 10080) {
    $errors['lend_minutes'] = 'Choose how long it can be borrowed.';
}

// ---------- 2. Check the photos ----------
$photos = [];
$files  = $_FILES['photos'] ?? null;

if ($files && is_array($files['name'])) {
    foreach ($files['name'] as $i => $name) {
        $photos[] = [
            'tmp'   => $files['tmp_name'][$i],
            'size'  => (int) $files['size'][$i],
            'error' => (int) $files['error'][$i],
        ];
    }
}

if (count($photos) < MIN_PHOTOS || count($photos) > MAX_PHOTOS) {
    $errors['photos'] = 'Add ' . MIN_PHOTOS . ' to ' . MAX_PHOTOS . ' photos.';
} else {
    foreach ($photos as $i => $photo) {
        if ($photo['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($photo['tmp'])) {
            $errors['photos'] = 'A photo could not be uploaded. Please try again.';
            break;
        }
        if ($photo['size'] > MAX_PHOTO_BYTES) {
            $errors['photos'] = 'Each photo must be 8 MB or smaller.';
            break;
        }
        // Look at the file's real contents, not its name, to be sure it is a picture
        $info = @getimagesize($photo['tmp']);
        $mime = $info['mime'] ?? '';
        if (!isset(PHOTO_TYPES[$mime])) {
            $errors['photos'] = 'Photos must be JPG, PNG or WEBP pictures.';
            break;
        }
        $photos[$i]['ext'] = PHOTO_TYPES[$mime];
    }
}

if ($errors) {
    send_json(422, false, 'Please fix the highlighted fields.', ['errors' => $errors]);
}

// ---------- 3. Save the photos with random names ----------
$folder = __DIR__ . '/../../uploads/items';
if (!is_dir($folder)) {
    mkdir($folder, 0775, true);
}

$saved = [];
foreach ($photos as $photo) {
    $fileName = bin2hex(random_bytes(16)) . '.' . $photo['ext'];
    if (!move_uploaded_file($photo['tmp'], $folder . '/' . $fileName)) {
        foreach ($saved as $old) {
            @unlink($folder . '/' . $old);
        }
        send_json(500, false, 'Could not save the photos. Please try again.');
    }
    $saved[] = $fileName;
}

// ---------- 4. Save the item (pending) + photos + code ----------
try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        'INSERT INTO items (owner_id, category_id, location_id, location_note, title, description,
                            item_condition, deposit_amount, lend_minutes, is_borrowable, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, \'pending\')'
    );
    $stmt->execute([
        $me['user_id'], $categoryId, $locationId,
        $locationNote !== '' ? $locationNote : null,
        $title,
        $description !== '' ? $description : null,
        $condition, $deposit, $lendMinutes,
    ]);
    $itemId = (int) $pdo->lastInsertId();

    $stmt = $pdo->prepare('INSERT INTO item_images (item_id, image_url, is_primary) VALUES (?, ?, ?)');
    foreach ($saved as $i => $fileName) {
        $stmt->execute([$itemId, 'uploads/items/' . $fileName, $i === 0 ? 1 : 0]);   // 1st photo = cover
    }

    $code = create_verification_code($pdo, $me['user_id'], 'listing', $itemId);

    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    foreach ($saved as $fileName) {
        @unlink($folder . '/' . $fileName);
    }
    throw $e;   // the shared error handler logs it and sends "Server error"
}

// ---------- 5. Email the code ----------
$sent = send_listing_code_email($me['email'], $me['username'], $code, $title);

send_json(201, true,
    $sent ? 'Item saved. Check your email for the code.' : 'Item saved, but the email could not be sent. Tap "Resend Code".',
    ['item_id' => $itemId, 'email' => $me['email']]
);
