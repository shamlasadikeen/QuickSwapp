-- =====================================================================
-- QuickSwapp - switch to GADGET categories (run ONCE on your existing database)
-- phpMyAdmin: click quickswapp_db on the left -> SQL tab -> paste -> Go.
-- WARNING: deletes all items (only test items exist so far). Users stay.
-- =====================================================================

USE quickswapp_db;

-- 1. Remove everything that points to items, then the items
DELETE FROM email_verifications WHERE item_id IS NOT NULL;
DELETE FROM borrow_requests;
DELETE FROM swap_requests;
DELETE FROM reports WHERE reported_item_id IS NOT NULL;
DELETE FROM items;            -- photos and favourites are removed automatically

-- 2. Replace the categories
DELETE FROM categories;
ALTER TABLE categories AUTO_INCREMENT = 1;
INSERT INTO categories (name) VALUES
    ('Chargers & Cables'), ('Power Banks'), ('Headphones & Earbuds'), ('USB & Storage'),
    ('Laptop Accessories'), ('Adapters & Hubs'), ('Calculators'), ('Other Gadgets');
