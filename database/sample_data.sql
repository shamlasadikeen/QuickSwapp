-- =====================================================================
-- QuickSwapp - SAMPLE DATA for testing the Home screen
-- phpMyAdmin: click quickswapp_db on the left -> SQL tab -> paste -> Go.
-- Adds one demo student and 8 demo gadgets. Safe to run again (it replaces them).
-- Demo login: demo.lender@study.beds.ac.uk / Password1
-- =====================================================================

USE quickswapp_db;

-- ---------- Demo student (already verified) ----------
INSERT IGNORE INTO users (username, email, password_hash, is_verified)
VALUES ('demo_lender', 'demo.lender@study.beds.ac.uk',
        '$2y$10$WXI.9ML23Yq.XYzAeyqMguUM2rWE0qwbJsQqB03dx1nFFHd88Tev6', 1);
SET @owner = (SELECT user_id FROM users WHERE username = 'demo_lender');

INSERT IGNORE INTO user_profiles (user_id, full_name, course) VALUES (@owner, 'Demo Lender', 'BSc Computer Science');

-- Remove this demo student's old items, so running the file again does not duplicate them
DELETE FROM items WHERE owner_id = @owner;

-- ---------- Look up ids (works whatever ids your database uses) ----------
SET @loc      = (SELECT MIN(location_id) FROM campus_locations);
SET @chargers = (SELECT category_id FROM categories WHERE name = 'Chargers & Cables');
SET @power    = (SELECT category_id FROM categories WHERE name = 'Power Banks');
SET @audio    = (SELECT category_id FROM categories WHERE name = 'Headphones & Earbuds');
SET @usb      = (SELECT category_id FROM categories WHERE name = 'USB & Storage');
SET @laptop   = (SELECT category_id FROM categories WHERE name = 'Laptop Accessories');
SET @adapters = (SELECT category_id FROM categories WHERE name = 'Adapters & Hubs');
SET @calc     = (SELECT category_id FROM categories WHERE name = 'Calculators');

-- ---------- Demo gadgets (no photos yet - the app shows a placeholder) ----------
INSERT INTO items (owner_id, category_id, location_id, location_note, title, description,
                   item_condition, deposit_amount, lend_minutes, is_borrowable, status)
VALUES
  (@owner, @chargers, @loc, '3rd Floor',    'Fast Phone Charger',      'USB-C 25W charger with cable.',               'good',     1500,  30, 1, 'available'),
  (@owner, @chargers, @loc, 'Library',      'iPhone Lightning Cable',  '1m Lightning to USB-C cable.',                'like_new',  800,  60, 1, 'available'),
  (@owner, @power,    @loc, '5th Floor',    'Anker Power Bank',        '10,000 mAh, charges a phone about twice.',    'good',     2500,  60, 1, 'available'),
  (@owner, @audio,    @loc, '5th Floor',    'Samsung Earbuds',         'Wireless earbuds with charging case.',        'like_new', 1500,  15, 1, 'available'),
  (@owner, @usb,      @loc, 'Library',      '64GB USB Flash Drive',    'USB 3.0 pen drive for assignments.',          'good',      500, 120, 1, 'available'),
  (@owner, @laptop,   @loc, 'Ground Floor', 'Wireless Mouse',          'Logitech mouse with USB receiver.',           'good',     1000, 120, 1, 'available'),
  (@owner, @adapters, @loc, 'Ground Floor', 'HDMI Adapter',            'USB-C to HDMI, for presentations.',           'like_new', 1200,  60, 1, 'available'),
  (@owner, @calc,     @loc, 'Library',      'Scientific Calculator',   'Casio scientific calculator, exam approved.', 'like_new', 1000, 120, 1, 'available');
