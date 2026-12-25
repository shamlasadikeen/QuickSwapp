-- =====================================================================
-- QuickSwapp - MySQL / MariaDB database schema  (version 2 - matches Figma)
-- Run this whole file once in phpMyAdmin (SQL tab).
-- WARNING: it deletes and re-creates the quickswapp_db database,
--          so all test data is removed.
-- Money is stored as a plain number; the app shows it as LKR (Rs.).
-- =====================================================================

DROP DATABASE IF EXISTS quickswapp_db;
CREATE DATABASE quickswapp_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE quickswapp_db;

-- ---------------------------------------------------------------------
-- 1. USERS  (login details only)
-- ---------------------------------------------------------------------
CREATE TABLE users (
    user_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username       VARCHAR(30)  NOT NULL UNIQUE,
    email          VARCHAR(255) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,              -- from PHP password_hash()
    is_verified    TINYINT(1)   NOT NULL DEFAULT 0,    -- 0 = cannot log in yet
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_users_email_domain CHECK (email LIKE '%@study.beds.ac.uk')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. USER PROFILES  (one profile per user)
-- ---------------------------------------------------------------------
CREATE TABLE user_profiles (
    user_id        INT UNSIGNED PRIMARY KEY,
    full_name      VARCHAR(100) NULL,
    phone          VARCHAR(20)  NULL,
    course         VARCHAR(100) NULL,
    profile_image  VARCHAR(255) NULL,                  -- file path / URL
    bio            VARCHAR(500) NULL,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_profiles_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. AUTH TOKENS  (keeps a user logged in on their phone)
-- ---------------------------------------------------------------------
CREATE TABLE auth_tokens (
    token_id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     INT UNSIGNED NOT NULL,
    token_hash  CHAR(64)     NOT NULL UNIQUE,          -- SHA-256 of the token
    expires_at  DATETIME     NOT NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tokens_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. CATEGORIES
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    category_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name         VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

INSERT INTO categories (name) VALUES
    ('Chargers & Cables'), ('Power Banks'), ('Headphones & Earbuds'), ('USB & Storage'),
    ('Laptop Accessories'), ('Adapters & Hubs'), ('Calculators'), ('Other Gadgets');

-- ---------------------------------------------------------------------
-- 5. CAMPUS LOCATIONS  (NEW - fixed list of buildings for map + distance)
--    latitude/longitude can be filled in later (NULL = not on the map).
-- ---------------------------------------------------------------------
CREATE TABLE campus_locations (
    location_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name         VARCHAR(100)  NOT NULL UNIQUE,
    latitude     DECIMAL(9,6)  NULL,
    longitude    DECIMAL(9,6)  NULL,
    CONSTRAINT chk_loc_lat CHECK (latitude  IS NULL OR latitude  BETWEEN -90  AND 90),
    CONSTRAINT chk_loc_lng CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
) ENGINE=InnoDB;

-- Replace / add your real campus buildings here.
INSERT INTO campus_locations (name) VALUES
    ('Turrent Tower'), ('Library'), ('Main Building'), ('Student Union'), ('Cafeteria');

-- ---------------------------------------------------------------------
-- 6. ITEMS  (listings)
--    'pending' = posted but the listing email code is not verified yet.
-- ---------------------------------------------------------------------
CREATE TABLE items (
    item_id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    owner_id        INT UNSIGNED NOT NULL,
    category_id     INT UNSIGNED NOT NULL,
    location_id     INT UNSIGNED NOT NULL,                       -- NEW
    location_note   VARCHAR(100) NULL,                           -- NEW e.g. '5th Floor'
    title           VARCHAR(100) NOT NULL,
    description     TEXT NULL,
    item_condition  ENUM('new','like_new','good','fair') NOT NULL DEFAULT 'good',
    deposit_amount  DECIMAL(10,2) NOT NULL DEFAULT 0.00,         -- NEW (LKR)
    lend_minutes    SMALLINT UNSIGNED NOT NULL,                  -- NEW how long a borrower may keep it
    is_borrowable   TINYINT(1) NOT NULL DEFAULT 1,
    is_swappable    TINYINT(1) NOT NULL DEFAULT 0,
    status          ENUM('pending','available','borrowed','swapped','hidden','removed') NOT NULL DEFAULT 'pending',
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_items_owner    FOREIGN KEY (owner_id)    REFERENCES users(user_id),
    CONSTRAINT fk_items_category FOREIGN KEY (category_id) REFERENCES categories(category_id),
    CONSTRAINT fk_items_location FOREIGN KEY (location_id) REFERENCES campus_locations(location_id),
    CONSTRAINT chk_items_type    CHECK (is_borrowable = 1 OR is_swappable = 1),
    CONSTRAINT chk_items_deposit CHECK (deposit_amount >= 0),
    CONSTRAINT chk_items_minutes CHECK (lend_minutes BETWEEN 5 AND 10080),  -- 5 min to 7 days
    INDEX idx_items_status (status, created_at)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. ITEM IMAGES  (several photos per item; design needs at least 2)
-- ---------------------------------------------------------------------
CREATE TABLE item_images (
    image_id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    item_id     INT UNSIGNED NOT NULL,
    image_url   VARCHAR(255) NOT NULL,
    is_primary  TINYINT(1)   NOT NULL DEFAULT 0,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_images_item FOREIGN KEY (item_id)
        REFERENCES items(item_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. EMAIL VERIFICATION CODES  (a new row every time a code is sent)
--    purpose 'account' = registration, 'listing' = Add Item verify step.
-- ---------------------------------------------------------------------
CREATE TABLE email_verifications (
    verification_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         INT UNSIGNED NOT NULL,
    purpose         ENUM('account','listing') NOT NULL DEFAULT 'account',   -- NEW
    item_id         INT UNSIGNED NULL,                                      -- NEW (listing only)
    code_hash       VARCHAR(255) NOT NULL,             -- never store the plain code
    expires_at      DATETIME     NOT NULL,
    attempts        TINYINT UNSIGNED NOT NULL DEFAULT 0,
    used_at         DATETIME     NULL,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_verif_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_verif_item FOREIGN KEY (item_id)
        REFERENCES items(item_id),
    CONSTRAINT chk_verif_purpose CHECK (
        (purpose = 'account' AND item_id IS NULL) OR
        (purpose = 'listing' AND item_id IS NOT NULL)
    ),
    INDEX idx_verif_user (user_id, purpose, created_at)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 9. BORROW REQUESTS  (CHANGED - minutes-based lending with QR handover)
--    Flow: pending -> accepted -> on_loan (QR scanned) -> returned
--    deposit_amount and lend_minutes are copied from the item when the
--    request is made, so later edits to the item don't change this deal.
-- ---------------------------------------------------------------------
CREATE TABLE borrow_requests (
    request_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    item_id           INT UNSIGNED NOT NULL,
    borrower_id       INT UNSIGNED NOT NULL,
    message           VARCHAR(500) NULL,
    deposit_amount    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    lend_minutes      SMALLINT UNSIGNED NOT NULL,
    status            ENUM('pending','accepted','rejected','cancelled','on_loan','returned','lost') NOT NULL DEFAULT 'pending',
    qr_token          CHAR(64) NULL UNIQUE,                 -- created when the request is accepted
    handed_over_at    DATETIME NULL,                        -- set when the QR code is scanned
    due_at            DATETIME NULL,                        -- handed_over_at + lend_minutes
    returned_at       DATETIME NULL,
    return_condition  ENUM('same','minor_wear','damaged') NULL,
    deposit_status    ENUM('not_paid','held','refunded','kept') NOT NULL DEFAULT 'not_paid',
    created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_borrow_item     FOREIGN KEY (item_id)     REFERENCES items(item_id),
    CONSTRAINT fk_borrow_borrower FOREIGN KEY (borrower_id) REFERENCES users(user_id),
    CONSTRAINT chk_borrow_deposit CHECK (deposit_amount >= 0),
    CONSTRAINT chk_borrow_due     CHECK (due_at IS NULL OR due_at > handed_over_at),
    CONSTRAINT chk_borrow_return  CHECK (returned_at IS NULL OR returned_at >= handed_over_at),
    INDEX idx_borrow_borrower (borrower_id, status),
    INDEX idx_borrow_item (item_id, status)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 10. SWAP REQUESTS  (my item for your item - extra feature, no design yet)
-- ---------------------------------------------------------------------
CREATE TABLE swap_requests (
    swap_id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    requester_id       INT UNSIGNED NOT NULL,
    requested_item_id  INT UNSIGNED NOT NULL,          -- the item they want
    offered_item_id    INT UNSIGNED NOT NULL,          -- the item they give
    message            VARCHAR(500) NULL,
    status             ENUM('pending','accepted','rejected','cancelled','completed') NOT NULL DEFAULT 'pending',
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_swap_requester FOREIGN KEY (requester_id)      REFERENCES users(user_id),
    CONSTRAINT fk_swap_requested FOREIGN KEY (requested_item_id) REFERENCES items(item_id),
    CONSTRAINT fk_swap_offered   FOREIGN KEY (offered_item_id)   REFERENCES items(item_id),
    CONSTRAINT chk_swap_items CHECK (requested_item_id <> offered_item_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 11. CONVERSATIONS  (one chat per pair of students - extra feature)
--     PHP must always save the smaller user_id in user_one_id.
-- ---------------------------------------------------------------------
CREATE TABLE conversations (
    conversation_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_one_id      INT UNSIGNED NOT NULL,
    user_two_id      INT UNSIGNED NOT NULL,
    item_id          INT UNSIGNED NULL,                -- item the chat started about
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_conv_user_one FOREIGN KEY (user_one_id) REFERENCES users(user_id),
    CONSTRAINT fk_conv_user_two FOREIGN KEY (user_two_id) REFERENCES users(user_id),
    CONSTRAINT fk_conv_item     FOREIGN KEY (item_id)     REFERENCES items(item_id) ON DELETE SET NULL,
    CONSTRAINT chk_conv_order CHECK (user_one_id < user_two_id),
    CONSTRAINT uq_conv_pair UNIQUE (user_one_id, user_two_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 12. MESSAGES  (extra feature)
-- ---------------------------------------------------------------------
CREATE TABLE messages (
    message_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    conversation_id  INT UNSIGNED NOT NULL,
    sender_id        INT UNSIGNED NOT NULL,
    body             TEXT NOT NULL,
    is_read          TINYINT(1) NOT NULL DEFAULT 0,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_msg_conv   FOREIGN KEY (conversation_id)
        REFERENCES conversations(conversation_id) ON DELETE CASCADE,
    CONSTRAINT fk_msg_sender FOREIGN KEY (sender_id) REFERENCES users(user_id),
    INDEX idx_msg_conv (conversation_id, created_at)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 13. REVIEWS  (only after a real borrow OR swap - extra feature)
-- ---------------------------------------------------------------------
CREATE TABLE reviews (
    review_id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reviewer_id        INT UNSIGNED NOT NULL,
    reviewee_id        INT UNSIGNED NOT NULL,
    borrow_request_id  INT UNSIGNED NULL,
    swap_id            INT UNSIGNED NULL,
    rating             TINYINT UNSIGNED NOT NULL,
    comment            VARCHAR(500) NULL,
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rev_reviewer FOREIGN KEY (reviewer_id)       REFERENCES users(user_id),
    CONSTRAINT fk_rev_reviewee FOREIGN KEY (reviewee_id)       REFERENCES users(user_id),
    CONSTRAINT fk_rev_borrow   FOREIGN KEY (borrow_request_id) REFERENCES borrow_requests(request_id),
    CONSTRAINT fk_rev_swap     FOREIGN KEY (swap_id)           REFERENCES swap_requests(swap_id),
    CONSTRAINT chk_rev_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT chk_rev_self   CHECK (reviewer_id <> reviewee_id),
    CONSTRAINT chk_rev_source CHECK ((borrow_request_id IS NULL) <> (swap_id IS NULL)),
    CONSTRAINT uq_rev_borrow UNIQUE (reviewer_id, borrow_request_id),
    CONSTRAINT uq_rev_swap   UNIQUE (reviewer_id, swap_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 14. FAVOURITES  (NEW - the heart on Item Details)
-- ---------------------------------------------------------------------
CREATE TABLE favourites (
    user_id     INT UNSIGNED NOT NULL,
    item_id     INT UNSIGNED NOT NULL,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, item_id),                    -- can't favourite twice
    CONSTRAINT fk_fav_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_fav_item FOREIGN KEY (item_id) REFERENCES items(item_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 15. REPORTS  (NEW - Profile: report a problem / report an item or user)
--     Both targets NULL = a general "report a problem".
-- ---------------------------------------------------------------------
CREATE TABLE reports (
    report_id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reporter_id       INT UNSIGNED NOT NULL,
    reported_user_id  INT UNSIGNED NULL,
    reported_item_id  INT UNSIGNED NULL,
    reason            ENUM('inappropriate','scam','damaged_item','not_returned','app_problem','other') NOT NULL,
    details           VARCHAR(1000) NULL,
    status            ENUM('open','reviewed','closed') NOT NULL DEFAULT 'open',
    created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rep_reporter FOREIGN KEY (reporter_id)      REFERENCES users(user_id),
    CONSTRAINT fk_rep_user     FOREIGN KEY (reported_user_id) REFERENCES users(user_id),
    CONSTRAINT fk_rep_item     FOREIGN KEY (reported_item_id) REFERENCES items(item_id),
    INDEX idx_rep_status (status, created_at)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 16. NOTIFICATIONS  (shown as "ADMIN" messages in the design)
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
    notification_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id          INT UNSIGNED NOT NULL,
    type             ENUM('borrow_request','swap_request','request_update','listing','qr_code','message','review','system') NOT NULL,
    title            VARCHAR(100) NOT NULL,
    message          VARCHAR(255) NOT NULL,
    related_id       INT UNSIGNED NULL,                -- e.g. the request_id or item_id it is about
    is_read          TINYINT(1) NOT NULL DEFAULT 0,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_notif_user (user_id, is_read, created_at)
) ENGINE=InnoDB;
