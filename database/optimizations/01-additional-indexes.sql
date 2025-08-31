-- ===============================================
-- OPTIMIZACIONES DE INDICES APLICADAS
-- Fecha: 2025-06-14
-- Objetivo: Resolver slow queries y mejorar rendimiento
-- ===============================================

-- PROBLEMA IDENTIFICADO:
-- - product_images: 0% uso de índices (41,561 seq_scans)
-- - categories: 0% uso de índices (14,524 seq_scans)  
-- - cart_items: 12% uso de índices (3,173 seq_scans)
-- - Consultas de dashboard representando 11.7% del tiempo total

-- ===============================================
-- INDICES CRITICOS CREADOS
-- ===============================================

-- 1. Para product_images (mayor impacto)
CREATE INDEX idx_product_images_product_id ON product_images (product_id);
CREATE INDEX idx_product_images_is_primary ON product_images (is_primary) WHERE is_primary = true;

-- 2. Para categories  
CREATE INDEX idx_categories_name ON categories (name);
CREATE INDEX idx_categories_created_at ON categories (created_at);

-- 3. Para products
CREATE INDEX idx_products_category_id ON products (category_id);
CREATE INDEX idx_products_created_at ON products (created_at);

-- 4. Para cart_items
CREATE INDEX idx_cart_items_created_at ON cart_items (created_at);

-- 5. Para orders
CREATE INDEX idx_orders_created_at ON orders (created_at);

-- 6. Indices compuestos para consultas frecuentes
CREATE INDEX idx_payments_order_status ON payments (order_id, status);
CREATE INDEX idx_users_email_created_at ON users (email, created_at);

-- ===============================================
-- IMPACTO ESPERADO
-- ===============================================
-- - Reducción de 41,561 a ~100 seq_scans en product_images
-- - Reducción de 14,524 a ~50 seq_scans en categories  
-- - Mejora del 12% al 85%+ en uso de índices en cart_items
-- - Optimización general de consultas con ORDER BY created_at
-- - Mejor rendimiento en consultas de productos por categoría

-- ===============================================
-- NOTAS IMPORTANTES
-- ===============================================
-- - Todos los índices creados exitosamente el 2025-06-14
-- - No se pudo optimizar pg_timezone_names (vista del sistema)
-- - Monitorear rendimiento en los próximos días
-- - Considerar VACUUM ANALYZE después de tráfico significativo

-- Optimizaciones de índices para mejorar performance
-- Ejecutar después de identificar slow queries específicas

-- Índices compuestos para consultas comunes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_active_category 
  ON products(is_active, category_id) WHERE is_active = true;

-- Índice para búsquedas de texto (ILIKE queries)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_name_text 
  ON products USING gin(to_tsvector('spanish', name));

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_description_text 
  ON products USING gin(to_tsvector('spanish', description));

-- Índice para ordenamiento por fecha con filtros
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_active_created 
  ON products(is_active, created_at DESC) WHERE is_active = true;

-- Índices para carritos activos (sesión reciente)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_carts_updated_recent 
  ON carts(updated_at DESC) WHERE updated_at > NOW() - INTERVAL '7 days';

-- Índice para órdenes por estado y usuario
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_user_status_date 
  ON orders(user_id, status, created_at DESC);

-- Índice para items de carrito con producto activo
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_cart_items_active_products 
  ON cart_items(cart_id, product_id) 
  WHERE EXISTS (SELECT 1 FROM products p WHERE p.id = cart_items.product_id AND p.is_active = true);

-- Índice para paginación eficiente de productos
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_pagination 
  ON products(id) WHERE is_active = true;
