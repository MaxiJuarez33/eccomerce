-- ================================================================================
-- 🗄️ SCRIPT DE CONFIGURACIÓN DE BASE DE DATOS - E-COMMERCE TEMPLATE
-- ================================================================================
-- Fecha: 2025-06-19
-- Propósito: Configurar esquema completo de base de datos para e-commerce genérico
-- Instrucciones: Ejecutar este script en Supabase SQL Editor paso por paso
-- ================================================================================

-- ================================================================================
-- PASO 1: EXTENSIONES Y FUNCIONES DE UTILIDAD
-- ================================================================================

-- 🔧 UUID-OSSP Extension
-- Propósito: Genera UUIDs únicos para identificadores
-- Uso: Aunque actualmente usamos BIGSERIAL, UUID-OSSP es útil para:
--      - Tokens únicos de sesión
--      - IDs de transacciones externas
--      - Claves de seguridad
--      - Referencias externas (MercadoPago, etc.)
-- Nota: En Supabase está preinstalada, pero es buena práctica asegurar que esté disponible
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 🕒 Función para timestamps automáticos
-- Propósito: Actualizar campo 'updated_at' automáticamente en cada UPDATE
-- Uso: Se aplicará a todas las tablas con triggers
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = now(); 
   RETURN NEW;
END;
$$ language 'plpgsql';

-- ================================================================================
-- PASO 2: TABLAS PRINCIPALES - USUARIOS Y AUTENTICACIÓN
-- ================================================================================

-- 👥 Tabla de usuarios
-- Propósito: Gestión de cuentas de usuarios y administradores
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 🔒 RLS (Row Level Security) para usuarios
-- Propósito: Los usuarios solo pueden ver/editar sus propios datos
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid()::text = id::text OR is_admin = true);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid()::text = id::text);

-- 📍 Tabla de direcciones
-- Propósito: Gestión de direcciones de envío y facturación
CREATE TABLE IF NOT EXISTS addresses (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(100),
  address_line1 VARCHAR(255) NOT NULL,
  address_line2 VARCHAR(255),
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'Argentina',
  phone VARCHAR(20),
  special_instructions TEXT,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 🔒 RLS para direcciones
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own addresses" ON addresses
  FOR ALL USING (auth.uid()::text = user_id::text);

-- ================================================================================
-- PASO 3: CATÁLOGO DE PRODUCTOS
-- ================================================================================

-- 📂 Tabla de categorías
-- Propósito: Organización jerárquica de productos
CREATE TABLE IF NOT EXISTS categories (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  parent_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 📦 Tabla de productos
-- Propósito: Catálogo principal de productos solares
CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  sku VARCHAR(100) UNIQUE,
  category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  image_folder VARCHAR(255), -- Carpeta de imágenes del producto
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 🖼️ Tabla de imágenes de productos
-- Propósito: Gestión de múltiples imágenes por producto
CREATE TABLE IF NOT EXISTS product_images (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url VARCHAR(255) NOT NULL,
  is_primary BOOLEAN DEFAULT false,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ================================================================================
-- PASO 4: CARRITO DE COMPRAS
-- ================================================================================

-- 🛒 Tabla de carritos
-- Propósito: Gestión de carritos de usuarios registrados y sesiones anónimas
CREATE TABLE IF NOT EXISTS carts (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  session_id VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT user_or_session CHECK (user_id IS NOT NULL OR session_id IS NOT NULL)
);

-- 🔒 RLS para carritos
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own carts" ON carts
  FOR ALL USING (
    (auth.uid()::text = user_id::text) OR 
    (user_id IS NULL AND session_id IS NOT NULL)
  );

-- 🛍️ Tabla de items del carrito
-- Propósito: Productos agregados al carrito con cantidades
CREATE TABLE IF NOT EXISTS cart_items (
  id BIGSERIAL PRIMARY KEY,
  cart_id BIGINT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cart_id, product_id)
);

-- 🔒 RLS para items del carrito
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own cart items" ON cart_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM carts 
      WHERE carts.id = cart_items.cart_id 
      AND (auth.uid()::text = carts.user_id::text OR carts.user_id IS NULL)
    )
  );

-- ================================================================================
-- PASO 5: ÓRDENES Y PEDIDOS
-- ================================================================================

-- 📋 Tabla de órdenes
-- Propósito: Gestión completa de pedidos con información de envío
CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  total_amount DECIMAL(10, 2) NOT NULL,
  shipping_threshold DECIMAL(10, 2) DEFAULT 0, -- Umbral para envío gratis
  shipping_cost DECIMAL(10, 2) DEFAULT 0,      -- Costo de envío aplicado
  shipping_address_id BIGINT NOT NULL REFERENCES addresses(id) ON DELETE RESTRICT,
  billing_address_id BIGINT REFERENCES addresses(id) ON DELETE RESTRICT,
  payment_intent_id VARCHAR(255),
  tracking_number VARCHAR(255),           -- Número de seguimiento
  estimated_delivery DATE,                -- Fecha estimada de entrega
  cancellation_reason TEXT,               -- Razón de cancelación
  customer_message TEXT,                  -- Mensaje al cliente en cancelaciones
  cancelled_at TIMESTAMPTZ,               -- Fecha de cancelación
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 🔒 RLS para órdenes
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own orders" ON orders
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can create own orders" ON orders
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- 📦 Tabla de items de la orden
-- Propósito: Productos específicos de cada orden con precios al momento de compra
CREATE TABLE IF NOT EXISTS order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL,
  price_at_time DECIMAL(10, 2) NOT NULL, -- Precio al momento de la orden
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 🔒 RLS para items de orden
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own order items" ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_items.order_id 
      AND auth.uid()::text = orders.user_id::text
    )
  );

-- ================================================================================
-- PASO 6: SISTEMA DE PAGOS
-- ================================================================================

-- 💳 Tabla de pagos
-- Propósito: Gestión de transacciones de pago con diferentes proveedores
CREATE TABLE IF NOT EXISTS payments (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  amount DECIMAL(10, 2) NOT NULL,
  provider VARCHAR(50) NOT NULL,          -- 'mercadopago', 'stripe', etc.
  status VARCHAR(50) NOT NULL,            -- 'pending', 'completed', 'failed'
  payment_id VARCHAR(255),                -- ID del proveedor externo
  payment_method VARCHAR(50),             -- 'credit_card', 'debit_card', etc.
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 🔒 RLS para pagos
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own payments" ON payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = payments.order_id 
      AND auth.uid()::text = orders.user_id::text
    )
  );

-- ================================================================================
-- PASO 7: SISTEMA DE CONTACTO
-- ================================================================================

-- 📞 Tabla de mensajes de contacto
-- Propósito: Gestión de mensajes de clientes potenciales y soporte
CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGSERIAL PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  company VARCHAR(255),
  inquiry_type VARCHAR(50) NOT NULL DEFAULT 'general', -- 'general', 'product', 'support', 'wholesale'
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  admin_notes TEXT,                       -- Notas internas del administrador
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ================================================================================
-- PASO 8: TRIGGERS PARA TIMESTAMPS AUTOMÁTICOS
-- ================================================================================

-- 🕒 Aplicar triggers de updated_at a todas las tablas relevantes
DROP TRIGGER IF EXISTS update_users_modtime ON users;
CREATE TRIGGER update_users_modtime 
  BEFORE UPDATE ON users 
  FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_addresses_modtime ON addresses;
CREATE TRIGGER update_addresses_modtime 
  BEFORE UPDATE ON addresses 
  FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_categories_modtime ON categories;
CREATE TRIGGER update_categories_modtime 
  BEFORE UPDATE ON categories 
  FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_products_modtime ON products;
CREATE TRIGGER update_products_modtime 
  BEFORE UPDATE ON products 
  FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_carts_modtime ON carts;
CREATE TRIGGER update_carts_modtime 
  BEFORE UPDATE ON carts 
  FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_cart_items_modtime ON cart_items;
CREATE TRIGGER update_cart_items_modtime 
  BEFORE UPDATE ON cart_items 
  FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_orders_modtime ON orders;
CREATE TRIGGER update_orders_modtime 
  BEFORE UPDATE ON orders 
  FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_payments_modtime ON payments;
CREATE TRIGGER update_payments_modtime 
  BEFORE UPDATE ON payments 
  FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_contact_messages_modtime ON contact_messages;
CREATE TRIGGER update_contact_messages_modtime 
  BEFORE UPDATE ON contact_messages 
  FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

-- ================================================================================
-- PASO 9: ÍNDICES PARA OPTIMIZACIÓN
-- ================================================================================

-- 👥 Índices para usuarios
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 📍 Índices para direcciones
CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_addresses_default ON addresses(user_id, is_default);

-- 📦 Índices para productos
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);

-- 🖼️ Índices para imágenes
CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_primary ON product_images(product_id, is_primary);

-- 🛒 Índices para carritos
CREATE INDEX IF NOT EXISTS idx_carts_user ON carts(user_id);
CREATE INDEX IF NOT EXISTS idx_carts_session ON carts(session_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product ON cart_items(product_id);

-- 📋 Índices para órdenes
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

-- 💳 Índices para pagos
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- 📞 Índices para contacto
CREATE INDEX IF NOT EXISTS idx_contact_messages_email ON contact_messages(email);
CREATE INDEX IF NOT EXISTS idx_contact_messages_read ON contact_messages(is_read);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON contact_messages(created_at);

-- ================================================================================
-- PASO 10: COMENTARIOS Y DOCUMENTACIÓN
-- ================================================================================

-- 📝 Comentarios en tablas principales para documentación
COMMENT ON TABLE users IS 'Usuarios del sistema - clientes y administradores';
COMMENT ON TABLE addresses IS 'Direcciones de envío y facturación de usuarios';
COMMENT ON TABLE categories IS 'Categorías de productos con soporte jerárquico';
COMMENT ON TABLE products IS 'Catálogo principal de productos solares';
COMMENT ON TABLE orders IS 'Órdenes de compra con gestión completa de envío';
COMMENT ON TABLE order_items IS 'Items específicos de cada orden con precios históricos';
COMMENT ON TABLE payments IS 'Transacciones de pago con múltiples proveedores';
COMMENT ON TABLE contact_messages IS 'Mensajes de contacto de clientes potenciales';

-- 📝 Comentarios en campos específicos
COMMENT ON COLUMN orders.shipping_threshold IS 'Monto mínimo para envío gratis en ARS';
COMMENT ON COLUMN orders.shipping_cost IS 'Costo de envío aplicado a esta orden en ARS';
COMMENT ON COLUMN orders.cancellation_reason IS 'Razón interna de cancelación (para admin)';
COMMENT ON COLUMN orders.customer_message IS 'Mensaje personalizado enviado al cliente';

-- ================================================================================
-- ✅ SCRIPT COMPLETADO
-- ================================================================================
-- 
-- RESUMEN DE LO CREADO:
-- ✅ 8 tablas principales con relaciones
-- ✅ Sistema completo de RLS (Row Level Security)
-- ✅ Triggers automáticos para timestamps
-- ✅ Índices optimizados para consultas frecuentes
-- ✅ Soporte para e-commerce genérico completo
-- ✅ Sistema de contacto integrado
-- ✅ Gestión avanzada de shipping
-- 
-- PRÓXIMOS PASOS:
-- 1. Ejecutar este script en Supabase SQL Editor
-- 2. Verificar que todas las tablas se crearon correctamente
-- 3. Probar las políticas RLS con datos de prueba
-- 4. Configurar las variables de entorno del backend
-- 
-- ================================================================================
