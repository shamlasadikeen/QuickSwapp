<?php
// =====================================================================
// QuickSwapp API - sending emails
// For now (MAIL_MODE = 'log') emails are written to logs/mail.log so you
// can test without an email account. Real sending comes in a later step.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/config.php';

function send_verification_email(string $toEmail, string $username, string $code): bool
{
    $subject = 'Your QuickSwapp verification code';
    $body    = "Hi $username,\n\n"
             . "Your QuickSwapp verification code is: $code\n"
             . 'It expires in ' . VERIFICATION_CODE_MINUTES . " minutes.\n\n"
             . "Share More. Spend Less. Connect Better.\n";

    if (MAIL_MODE === 'log') {
        $dir = __DIR__ . '/logs';
        if (!is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $entry = '[' . date('Y-m-d H:i:s') . "] To: $toEmail | Subject: $subject\n$body\n"
               . str_repeat('-', 60) . "\n";
        return file_put_contents($dir . '/mail.log', $entry, FILE_APPEND) !== false;
    }

    // 'smtp' mode is added in a later step.
    error_log('[QuickSwapp API] MAIL_MODE "' . MAIL_MODE . '" is not set up yet.');
    return false;
}
