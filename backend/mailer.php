<?php
// =====================================================================
// QuickSwapp API - sending emails
// MAIL_MODE 'log'  -> emails are written to logs/mail.log (testing)
// MAIL_MODE 'smtp' -> emails are really sent through Gmail (PHPMailer)
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/lib/PHPMailer/Exception.php';
require_once __DIR__ . '/lib/PHPMailer/PHPMailer.php';
require_once __DIR__ . '/lib/PHPMailer/SMTP.php';

use PHPMailer\PHPMailer\Exception as MailException;
use PHPMailer\PHPMailer\PHPMailer;

/** Send any email. Returns true if it was sent (or logged). */
function send_email(string $toEmail, string $subject, string $html, string $text): bool
{
    if (MAIL_MODE === 'log') {
        return write_mail_log($toEmail, $subject, $text);
    }

    $mail = new PHPMailer(true);   // true = throw exceptions on errors

    try {
        $mail->isSMTP();
        $mail->Host       = SMTP_HOST;
        $mail->Port       = SMTP_PORT;
        $mail->SMTPAuth   = SMTP_USERNAME !== '';
        $mail->Username   = SMTP_USERNAME;
        $mail->Password   = str_replace(' ', '', SMTP_PASSWORD);  // Google shows it with spaces
        $mail->SMTPSecure = SMTP_SECURE === 'ssl' ? PHPMailer::ENCRYPTION_SMTPS
                          : (SMTP_SECURE === 'tls' ? PHPMailer::ENCRYPTION_STARTTLS : '');
        $mail->SMTPAutoTLS = SMTP_SECURE !== '';
        $mail->Timeout    = 15;
        $mail->CharSet    = PHPMailer::CHARSET_UTF8;

        $mail->setFrom(MAIL_FROM_ADDRESS, MAIL_FROM_NAME);
        $mail->addAddress($toEmail);

        $mail->isHTML(true);
        $mail->Subject = $subject;
        $mail->Body    = $html;
        $mail->AltBody = $text;   // plain version for email apps without HTML

        $mail->send();
        return true;
    } catch (MailException $e) {
        // The real reason goes to the Apache error log (XAMPP > Apache > Logs > error.log)
        error_log('[QuickSwapp API] Email to ' . $toEmail . ' failed: ' . $mail->ErrorInfo);
        return false;
    }
}

/** The 6-digit verification code email (used by register and resend-code). */
function send_verification_email(string $toEmail, string $username, string $code): bool
{
    $subject = 'Your QuickSwapp verification code';
    $minutes = VERIFICATION_CODE_MINUTES;

    $text = "Hi $username,\n\n"
          . "Your QuickSwapp verification code is: $code\n"
          . "It expires in $minutes minutes.\n\n"
          . "If you did not create a QuickSwapp account, you can ignore this email.\n\n"
          . "Share More. Spend Less. Connect Better.\n";

    $safeName = htmlspecialchars($username, ENT_QUOTES, 'UTF-8');
    $html = <<<HTML
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#F2EDFA;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2EDFA;padding:30px 0;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFFFF;border-radius:16px;overflow:hidden;">
        <tr><td style="background:#5423A5;padding:22px;text-align:center;">
          <span style="color:#FFFFFF;font-size:26px;font-weight:bold;letter-spacing:1px;">QuickSwapp</span>
        </td></tr>
        <tr><td style="padding:30px 32px;color:#29243A;">
          <p style="font-size:18px;font-weight:bold;margin:0 0 12px;">Verify your email</p>
          <p style="font-size:15px;line-height:22px;margin:0 0 22px;">Hi {$safeName}, enter this code in the QuickSwapp app to finish creating your account:</p>
          <p style="text-align:center;margin:0 0 22px;">
            <span style="display:inline-block;background:#F2EDFA;border:2px solid #DDD3EE;border-radius:12px;padding:14px 22px;font-size:32px;font-weight:bold;letter-spacing:8px;color:#5423A5;">{$code}</span>
          </p>
          <p style="font-size:13px;color:#716B7D;margin:0 0 6px;">This code expires in {$minutes} minutes.</p>
          <p style="font-size:13px;color:#716B7D;margin:0;">If you did not create a QuickSwapp account, you can ignore this email.</p>
        </td></tr>
        <tr><td style="background:#F7F5FF;padding:16px;text-align:center;font-size:12px;color:#9992AA;">
          Share More. Spend Less. Connect Better.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;

    return send_email($toEmail, $subject, $html, $text);
}

/** Testing mode: write the email to logs/mail.log instead of sending it. */
function write_mail_log(string $toEmail, string $subject, string $text): bool
{
    $dir = __DIR__ . '/logs';
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    $entry = '[' . date('Y-m-d H:i:s') . "] To: $toEmail | Subject: $subject\n$text\n"
           . str_repeat('-', 60) . "\n";
    return file_put_contents($dir . '/mail.log', $entry, FILE_APPEND) !== false;
}

/** The 6-digit code email for the Add Item "Verify" step. */
function send_listing_code_email(string $toEmail, string $username, string $code, string $itemTitle): bool
{
    $subject = 'Confirm your QuickSwapp listing';
    $minutes = VERIFICATION_CODE_MINUTES;

    $text = "Hi $username,\n\n"
          . "Your code to confirm the listing \"$itemTitle\" is: $code\n"
          . "It expires in $minutes minutes.\n\n"
          . "If you did not add this item, you can ignore this email.\n\n"
          . "Share More. Spend Less. Connect Better.\n";

    $safeName  = htmlspecialchars($username, ENT_QUOTES, 'UTF-8');
    $safeTitle = htmlspecialchars($itemTitle, ENT_QUOTES, 'UTF-8');
    $html = <<<HTML
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#F2EDFA;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2EDFA;padding:30px 0;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFFFF;border-radius:16px;overflow:hidden;">
        <tr><td style="background:#5423A5;padding:22px;text-align:center;">
          <span style="color:#FFFFFF;font-size:26px;font-weight:bold;letter-spacing:1px;">QuickSwapp</span>
        </td></tr>
        <tr><td style="padding:30px 32px;color:#29243A;">
          <p style="font-size:18px;font-weight:bold;margin:0 0 12px;">Confirm your listing</p>
          <p style="font-size:15px;line-height:22px;margin:0 0 22px;">Hi {$safeName}, enter this code in the app to confirm your item <b>{$safeTitle}</b>:</p>
          <p style="text-align:center;margin:0 0 22px;">
            <span style="display:inline-block;background:#F2EDFA;border:2px solid #DDD3EE;border-radius:12px;padding:14px 22px;font-size:32px;font-weight:bold;letter-spacing:8px;color:#5423A5;">{$code}</span>
          </p>
          <p style="font-size:13px;color:#716B7D;margin:0 0 6px;">This code expires in {$minutes} minutes.</p>
          <p style="font-size:13px;color:#716B7D;margin:0;">If you did not add this item, you can ignore this email.</p>
        </td></tr>
        <tr><td style="background:#F7F5FF;padding:16px;text-align:center;font-size:12px;color:#9992AA;">
          Share More. Spend Less. Connect Better.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;

    return send_email($toEmail, $subject, $html, $text);
}
