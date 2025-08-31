-- Script para poblar la base de datos de Supabase con datos iniciales
-- Ejecutar DESPUÉS del script supabase-schema.sql

-- Insertar categorías por defecto
INSERT INTO categories (name, slug, description) VALUES
('Paneles Solares', 'paneles-solares', 'Paneles solares de alta eficiencia'),
('Inversores', 'inversores', 'Inversores para sistemas solares'),
('Baterías', 'baterias', 'Sistemas de almacenamiento de energía'),
('Accesorios', 'accesorios', 'Cables, conectores y accesorios'),
('Kits Completos', 'kits-completos', 'Kits de instalación completa')
ON CONFLICT (slug) DO NOTHING;

-- Insertar usuario administrador por defecto
-- NOTA: Esta contraseña debe cambiarse en producción
INSERT INTO users (email, password_hash, first_name, last_name, is_admin) VALUES
('admin@cezeta.com', '$2b$12$K2Q8nqzE8oJ9fJhZ1vP8MeG7YvXlFpQrNsH5Dk3wE2M8qT7uR6vC1', 'Admin', 'Cezeta', true)
ON CONFLICT (email) DO NOTHING;

-- Insertar productos de ejemplo (basados en los productos Cezeta)
INSERT INTO products (name, slug, description, price, stock_quantity, sku, category_id) VALUES
-- Paneles Solares
('Panel Solar LX050 20W', 'panel-lx050-20w', 'Panel solar monocristalino de 20W, ideal para aplicaciones pequeñas', 89.99, 25, 'LX050-20W', 1),
('Panel Solar LX070 40W', 'panel-lx070-40w', 'Panel solar de 40W con alta eficiencia para sistemas medianos', 159.99, 20, 'LX070-40W', 1),
('Panel Solar LX1010 25W', 'panel-lx1010-25w', 'Panel solar compacto de 25W perfecto para cargas ligeras', 119.99, 30, 'LX1010-25W', 1),
('Panel Solar LX1010 40W', 'panel-lx1010-40w', 'Panel solar de 40W con diseño optimizado', 179.99, 18, 'LX1010-40W', 1),
('Panel Solar LX1070 60W', 'panel-lx1070-60w', 'Panel solar de alta potencia 60W para sistemas grandes', 249.99, 15, 'LX1070-60W', 1),
('Panel Solar LX127', 'panel-lx127', 'Panel solar LX127 con tecnología avanzada', 299.99, 12, 'LX127', 1),
('Panel Solar LX240', 'panel-lx240', 'Panel solar de alta capacidad LX240', 399.99, 10, 'LX240', 1),
('Panel Solar LX470', 'panel-lx470', 'Panel solar premium LX470 para aplicaciones industriales', 699.99, 8, 'LX470', 1),
('Panel Solar LX813', 'panel-lx813', 'Panel solar LX813 con máxima eficiencia', 449.99, 14, 'LX813', 1),
('Panel Solar LX830', 'panel-lx830', 'Panel solar LX830 para sistemas residenciales', 489.99, 12, 'LX830', 1),
('Panel Solar LX910 10W', 'panel-lx910-10w', 'Panel solar compacto de 10W', 59.99, 40, 'LX910-10W', 1),
('Panel Solar LX910 30W', 'panel-lx910-30w', 'Panel solar LX910 de 30W', 139.99, 22, 'LX910-30W', 1),
('Panel Solar LX910 60W', 'panel-lx910-60w', 'Panel solar LX910 de alta potencia 60W', 269.99, 16, 'LX910-60W', 1),
('Panel Solar LX920 15W', 'panel-lx920-15w', 'Panel solar LX920 de 15W eficiente', 79.99, 35, 'LX920-15W', 1),

-- Inversores
('Inversor 300W', 'inversor-300w', 'Inversor de onda sinusoidal pura 300W', 199.99, 20, 'INV-300W', 2),
('Inversor 500W', 'inversor-500w', 'Inversor de onda sinusoidal pura 500W', 299.99, 15, 'INV-500W', 2),
('Inversor 1000W', 'inversor-1000w', 'Inversor de alta potencia 1000W', 499.99, 10, 'INV-1000W', 2),
('Micro Inversor 250W', 'micro-inversor-250w', 'Micro inversor para instalación por panel', 149.99, 25, 'MINV-250W', 2),

-- Baterías
('Batería Litio 12V 100Ah', 'bateria-litio-12v-100ah', 'Batería de litio de larga duración 12V 100Ah', 799.99, 8, 'BAT-LI-12V-100', 3),
('Batería Litio 12V 200Ah', 'bateria-litio-12v-200ah', 'Batería de litio de alta capacidad 12V 200Ah', 1299.99, 5, 'BAT-LI-12V-200', 3),
('Batería AGM 12V 100Ah', 'bateria-agm-12v-100ah', 'Batería AGM sellada 12V 100Ah', 299.99, 12, 'BAT-AGM-12V-100', 3),

-- Accesorios
('Cable Solar 4mm² (50m)', 'cable-solar-4mm-50m', 'Cable solar de cobre 4mm² rollo de 50 metros', 89.99, 15, 'CAB-SOL-4MM-50', 4),
('Conector MC4 Par', 'conector-mc4-par', 'Par de conectores MC4 macho y hembra', 12.99, 50, 'CONN-MC4-PAR', 4),
('Fusible 20A', 'fusible-20a', 'Fusible de protección 20A para sistemas solares', 8.99, 100, 'FUS-20A', 4),
('Regulador PWM 30A', 'regulador-pwm-30a', 'Regulador de carga PWM 30A', 69.99, 18, 'REG-PWM-30A', 4),
('Regulador MPPT 40A', 'regulador-mppt-40a', 'Regulador de carga MPPT 40A alta eficiencia', 149.99, 12, 'REG-MPPT-40A', 4),

-- Kits Completos
('Kit Solar Básico 100W', 'kit-solar-basico-100w', 'Kit solar completo de 100W para iniciación', 499.99, 10, 'KIT-BAS-100W', 5),
('Kit Solar Intermedio 300W', 'kit-solar-intermedio-300w', 'Kit solar de 300W para hogares pequeños', 999.99, 8, 'KIT-INT-300W', 5),
('Kit Solar Avanzado 500W', 'kit-solar-avanzado-500w', 'Kit solar completo de 500W para hogares medianos', 1699.99, 5, 'KIT-AVZ-500W', 5),
('Kit Solar Premium 1000W', 'kit-solar-premium-1000w', 'Kit solar premium de 1000W para grandes consumos', 2999.99, 3, 'KIT-PREM-1000W', 5)
ON CONFLICT (slug) DO NOTHING;

-- Insertar imágenes de productos (usando las imágenes que ya están en el proyecto)
INSERT INTO product_images (product_id, image_url, is_primary, display_order) VALUES
-- Panel LX050 20W
(1, '/images/lx050_20w.png', true, 1),
-- Panel LX070 40W  
(2, '/images/lx070_40w.png', true, 1),
-- Panel LX1010 25W
(3, '/images/lx1010_25w.png', true, 1),
-- Panel LX1010 40W
(4, '/images/lx1010_40w.png', true, 1),
-- Panel LX1070 60W
(5, '/images/lx1070_60w.png', true, 1),
-- Panel LX127
(6, '/images/lx127.png', true, 1),
-- Panel LX240
(7, '/images/lx240.png', true, 1),
-- Panel LX470
(8, '/images/lx470.png', true, 1),
-- Panel LX813
(9, '/images/lx813.png', true, 1),
-- Panel LX830
(10, '/images/lx830.png', true, 1),
-- Panel LX910 10W
(11, '/images/lx910_10w.png', true, 1),
-- Panel LX910 30W
(12, '/images/lx910_30w.png', true, 1),
-- Panel LX910 60W
(13, '/images/lx910_60w.png', true, 1),
-- Panel LX920 15W
(14, '/images/lx920_15w.png', true, 1),
-- Imagen genérica para productos sin imagen específica
(15, '/images/solar_panel.png', true, 1),
(16, '/images/solar_panel.png', true, 1),
(17, '/images/solar_panel.png', true, 1),
(18, '/images/solar_panel.png', true, 1),
(19, '/images/solar_panel.png', true, 1),
(20, '/images/solar_panel.png', true, 1),
(21, '/images/solar_panel.png', true, 1),
(22, '/images/solar_panel.png', true, 1),
(23, '/images/solar_panel.png', true, 1),
(24, '/images/solar_panel.png', true, 1),
(25, '/images/solar_panel.png', true, 1),
(26, '/images/solar_panel.png', true, 1),
(27, '/images/solar_panel.png', true, 1),
(28, '/images/solar_panel.png', true, 1),
(29, '/images/solar_panel.png', true, 1),
(30, '/images/solar_panel.png', true, 1)
ON CONFLICT DO NOTHING;

-- Crear un usuario de prueba
INSERT INTO users (email, password_hash, first_name, last_name, is_admin) VALUES
('test@cezeta.com', '$2b$12$K2Q8nqzE8oJ9fJhZ1vP8MeG7YvXlFpQrNsH5Dk3wE2M8qT7uR6vC1', 'Usuario', 'Prueba', false)
ON CONFLICT (email) DO NOTHING;

-- Crear una dirección de ejemplo para el usuario de prueba
INSERT INTO addresses (user_id, name, address_line1, city, state, postal_code, country, phone, is_default) 
SELECT 
  u.id,
  'Casa Principal',
  'Av. Ejemplo 123',
  'Ciudad de México',
  'CDMX',
  '01234',
  'México',
  '+52 55 1234 5678',
  true
FROM users u 
WHERE u.email = 'test@cezeta.com'
ON CONFLICT DO NOTHING;
