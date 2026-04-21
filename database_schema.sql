-- ─────────────────────────────────────────────────────────────────────────────
-- GLH Database Schema
-- Import via phpMyAdmin: open user_test database → Import → select this file
-- Or run in XAMPP MySQL terminal: mysql -u root user_test < database_schema.sql
-- ─────────────────────────────────────────────────────────────────────────────

CREATE DATABASE IF NOT EXISTS `user_test`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `user_test`;

-- ── users ────────────────────────────────────────────────────────────────────
-- Stores all accounts: customers, producers, and admins.
CREATE TABLE IF NOT EXISTS `users` (
  `id`             INT          NOT NULL AUTO_INCREMENT,
  `name`           VARCHAR(100) NOT NULL,
  `surname`        VARCHAR(100) NOT NULL,
  `username`       VARCHAR(100) NOT NULL UNIQUE,
  `email`          VARCHAR(255) NOT NULL UNIQUE,
  `password`       VARCHAR(255) NOT NULL,          -- bcrypt hash only, never plain text
  `role`           ENUM('customer','producer','admin') NOT NULL DEFAULT 'customer',
  `loyalty_points` INT          NOT NULL DEFAULT 0,
  `created_at`     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

-- ── products ─────────────────────────────────────────────────────────────────
-- Products added by producers. active=1 means visible in the shop.
CREATE TABLE IF NOT EXISTS `products` (
  `id`                  INT            NOT NULL AUTO_INCREMENT,
  `producer_id`         INT                     DEFAULT NULL,  -- FK to users.id (producer)
  `name`                VARCHAR(200)   NOT NULL,
  `producer`            VARCHAR(200)   NOT NULL DEFAULT 'Local Producer',
  `category`            VARCHAR(100)   NOT NULL DEFAULT 'Vegetables',
  `description`         TEXT,
  `price`               VARCHAR(20)    NOT NULL,               -- display string e.g. "£1.20"
  `price_per_kg`        VARCHAR(30)             DEFAULT NULL,  -- e.g. "£2.40/kg"
  `grams`               VARCHAR(30)             DEFAULT NULL,  -- e.g. "500g"
  `amount`              VARCHAR(50)    NOT NULL DEFAULT '1 Unit',
  `cost`                DECIMAL(10,2)  NOT NULL DEFAULT 0.00,  -- numeric cost for calculations
  `points`              INT            NOT NULL DEFAULT 0,     -- optional product metadata; checkout points are calculated from basket total
  `quantity`            INT            NOT NULL DEFAULT 0,
  `low_stock_threshold` INT            NOT NULL DEFAULT 20,
  `expiry_date`         DATE                    DEFAULT NULL,
  `image`               VARCHAR(500)            DEFAULT NULL,
  `active`              TINYINT(1)     NOT NULL DEFAULT 1,
  `created_at`          DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`producer_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ── orders ───────────────────────────────────────────────────────────────────
-- One row per item purchased. customer_id ties each order to its buyer.
CREATE TABLE IF NOT EXISTS `orders` (
  `id`          INT            NOT NULL AUTO_INCREMENT,
  `customer_id` INT            NOT NULL,                        -- FK to users.id (customer)
  `product_id`  INT                     DEFAULT NULL,           -- FK to products.id
  `name`        VARCHAR(200)   NOT NULL,                        -- product name snapshot
  `producer`    VARCHAR(200)            DEFAULT NULL,
  `type`        VARCHAR(100)            DEFAULT NULL,           -- category
  `amount`      VARCHAR(50)             DEFAULT NULL,
  `cost`        DECIMAL(10,2)  NOT NULL DEFAULT 0.00,
  `points`      INT            NOT NULL DEFAULT 0,
  `order_type`    ENUM('Online','Delivery','Pickup') NOT NULL DEFAULT 'Online',
  `scheduled_for` DATETIME                          DEFAULT NULL,  -- NULL = immediate; set for Delivery/Pickup slots
  `created_at`    DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`customer_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`product_id`)  REFERENCES `products`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ── producer_requests ────────────────────────────────────────────────────────
-- Customers request to become producers. Admin approves/rejects.
CREATE TABLE IF NOT EXISTS `producer_requests` (
  `id`            INT    NOT NULL AUTO_INCREMENT,
  `user_id`       INT    NOT NULL,
  `business_info` TEXT   NOT NULL,
  `status`        ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `created_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ── product_requests ────────────────────────────────────────────────────────
-- Admin can request specific products from approved producers.
CREATE TABLE IF NOT EXISTS `product_requests` (
  `id`           INT NOT NULL AUTO_INCREMENT,
  `producer_id`  INT NOT NULL,
  `admin_id`     INT DEFAULT NULL,
  `item_name`    VARCHAR(200) NOT NULL,
  `request_note` TEXT DEFAULT NULL,
  `status`       ENUM('requested','accepted','declined','fulfilled') NOT NULL DEFAULT 'requested',
  `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`producer_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`admin_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────────────────────
-- Sample admin account (password: password — change immediately in production)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT IGNORE INTO `users` (name, surname, username, email, password, role)
VALUES (
  'Admin', 'GLH',
  'admin',
  'admin@greenlocalhub.com',
  '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: password
  'admin'
);
