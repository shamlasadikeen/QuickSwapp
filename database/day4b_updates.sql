-- =====================================================================
-- QuickSwapp - Day 4b database update (run ONCE in phpMyAdmin, on quickswapp_db)
-- 1. items.status gets 'removed'   (owner deleted the listing; history is kept)
-- 2. borrow_requests.status gets 'lost' (gadget was never returned)
-- No data is deleted.
-- =====================================================================
ALTER TABLE items
    MODIFY status ENUM('pending','available','borrowed','swapped','hidden','removed') NOT NULL DEFAULT 'pending';

ALTER TABLE borrow_requests
    MODIFY status ENUM('pending','accepted','rejected','cancelled','on_loan','returned','lost') NOT NULL DEFAULT 'pending';
