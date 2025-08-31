-- Script para poblar la base de datos de Supabase con datos iniciales
-- Ejecutar DESPUÉS del script supabase-schema.sql

-- Insertar categorías por defecto
INSERT INTO categories (name, slug, description) VALUES
('Electronics', 'electronics', 'Electronic devices and gadgets'),
('Clothing', 'clothing', 'Fashion and apparel'),
('Books', 'books', 'Books and reading materials'),
('Home & Garden', 'home-garden', 'Home improvement and garden supplies'),
('Sports', 'sports', 'Sports equipment and accessories')
ON CONFLICT (slug) DO NOTHING;

-- Insertar usuario administrador por defecto
-- NOTA: Esta contraseña debe cambiarse en producción
INSERT INTO users (email, password_hash, first_name, last_name, is_admin) VALUES
('admin@yourcompany.com', '$2b$12$K2Q8nqzE8oJ9fJhZ1vP8MeG7YvXlFpQrNsH5Dk3wE2M8qT7uR6vC1', 'Admin', 'User', true)
ON CONFLICT (email) DO NOTHING;

-- Insertar productos de ejemplo (genéricos para e-commerce)
INSERT INTO products (name, slug, description, price, stock_quantity, sku, category_id) VALUES
-- Electronics
('Wireless Bluetooth Headphones', 'wireless-bluetooth-headphones', 'High-quality wireless headphones with noise cancellation', 89.99, 25, 'WBH-001', 1),
('Smartphone 128GB', 'smartphone-128gb', 'Latest generation smartphone with 128GB storage', 699.99, 15, 'SP-128-001', 1),
('Gaming Laptop', 'gaming-laptop', 'High-performance gaming laptop with RTX graphics', 1299.99, 8, 'GL-001', 1),
('Wireless Mouse', 'wireless-mouse', 'Ergonomic wireless mouse with precision tracking', 29.99, 50, 'WM-001', 1),

-- Clothing
('Classic T-Shirt', 'classic-t-shirt', 'Comfortable cotton t-shirt in various colors', 19.99, 100, 'CT-001', 2),
('Denim Jeans', 'denim-jeans', 'Classic fit denim jeans in multiple sizes', 49.99, 75, 'DJ-001', 2),
('Running Shoes', 'running-shoes', 'Lightweight running shoes for everyday use', 79.99, 40, 'RS-001', 2),
('Winter Jacket', 'winter-jacket', 'Warm winter jacket with water-resistant coating', 129.99, 20, 'WJ-001', 2),

-- Books
('Programming Guide', 'programming-guide', 'Complete guide to modern programming languages', 39.99, 30, 'PG-001', 3),
('Science Fiction Novel', 'science-fiction-novel', 'Award-winning science fiction novel', 14.99, 60, 'SF-001', 3),
('Cookbook Collection', 'cookbook-collection', 'Collection of international recipes', 24.99, 35, 'CC-001', 3),
('History Encyclopedia', 'history-encyclopedia', 'Comprehensive world history encyclopedia', 59.99, 15, 'HE-001', 3),

-- Home & Garden
('LED Desk Lamp', 'led-desk-lamp', 'Adjustable LED desk lamp with USB charging', 34.99, 45, 'LDL-001', 4),
('Garden Tool Set', 'garden-tool-set', 'Complete set of essential garden tools', 89.99, 25, 'GTS-001', 4),
('Coffee Maker', 'coffee-maker', 'Programmable coffee maker with thermal carafe', 119.99, 18, 'CM-001', 4),
('Throw Pillow Set', 'throw-pillow-set', 'Set of decorative throw pillows', 29.99, 55, 'TPS-001', 4),

-- Sports
('Yoga Mat', 'yoga-mat', 'Non-slip yoga mat with carrying strap', 24.99, 40, 'YM-001', 5),
('Basketball', 'basketball', 'Official size basketball for indoor/outdoor use', 19.99, 30, 'BB-001', 5),
('Resistance Bands Set', 'resistance-bands-set', 'Set of resistance bands for home workouts', 19.99, 50, 'RBS-001', 5),
('Water Bottle', 'water-bottle', 'Insulated stainless steel water bottle', 14.99, 80, 'WB-001', 5)
ON CONFLICT (slug) DO NOTHING;

-- Insertar imágenes de productos (usando imágenes genéricas)
INSERT INTO product_images (product_id, image_url, is_primary, display_order) VALUES
-- Electronics (1-4)
(1, '/images/products/headphones.jpg', true, 1),
(2, '/images/products/smartphone.jpg', true, 1),
(3, '/images/products/laptop.jpg', true, 1),
(4, '/images/products/mouse.jpg', true, 1),
-- Clothing (5-8)
(5, '/images/products/tshirt.jpg', true, 1),
(6, '/images/products/jeans.jpg', true, 1),
(7, '/images/products/shoes.jpg', true, 1),
(8, '/images/products/jacket.jpg', true, 1),
-- Books (9-12)
(9, '/images/products/programming-book.jpg', true, 1),
(10, '/images/products/novel.jpg', true, 1),
(11, '/images/products/cookbook.jpg', true, 1),
(12, '/images/products/encyclopedia.jpg', true, 1),
-- Home & Garden (13-16)
(13, '/images/products/desk-lamp.jpg', true, 1),
(14, '/images/products/garden-tools.jpg', true, 1),
(15, '/images/products/coffee-maker.jpg', true, 1),
(16, '/images/products/pillows.jpg', true, 1),
-- Sports (17-20)
(17, '/images/products/yoga-mat.jpg', true, 1),
(18, '/images/products/basketball.jpg', true, 1),
(19, '/images/products/resistance-bands.jpg', true, 1),
(20, '/images/products/water-bottle.jpg', true, 1)
ON CONFLICT DO NOTHING;

-- Crear un usuario de prueba
INSERT INTO users (email, password_hash, first_name, last_name, is_admin) VALUES
('test@yourcompany.com', '$2b$12$K2Q8nqzE8oJ9fJhZ1vP8MeG7YvXlFpQrNsH5Dk3wE2M8qT7uR6vC1', 'Test', 'User', false)
ON CONFLICT (email) DO NOTHING;

-- Crear una dirección de ejemplo para el usuario de prueba
INSERT INTO addresses (user_id, name, address_line1, city, state, postal_code, country, phone, is_default) 
SELECT 
  u.id,
  'Home Address',
  '123 Main Street',
  'Sample City',
  'State',
  '12345',
  'Country',
  '+1234567890',
  true
FROM users u 
WHERE u.email = 'test@yourcompany.com'
ON CONFLICT DO NOTHING;
