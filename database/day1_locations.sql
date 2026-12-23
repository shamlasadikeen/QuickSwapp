-- =====================================================================
-- QuickSwapp - Day 1: campus locations for Add Item
-- phpMyAdmin: click quickswapp_db on the left -> SQL tab -> paste -> Go.
-- Safe to run more than once. Rename them later in the campus_locations table.
-- =====================================================================

USE quickswapp_db;

INSERT IGNORE INTO campus_locations (name) VALUES
    ('Turrent Tower'), ('Library'), ('Main Building'), ('Student Union'), ('Cafeteria');
