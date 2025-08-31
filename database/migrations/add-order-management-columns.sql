-- 🔧 Migration: Agregar columnas para gestión avanzada de órdenes
-- Fecha: 18 de Junio, 2025
-- Descripción: Agregar campos para cancelaciones, tracking, y gestión completa

-- 1. Agregar columnas para cancelación
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_message TEXT;

-- 2. Agregar columnas para tracking y envío
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_method VARCHAR(50);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS estimated_delivery TIMESTAMP WITH TIME ZONE;

-- 3. Agregar notas internas y públicas
ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS internal_notes TEXT;

-- 4. Agregar timestamps específicos para cada estado
ALTER TABLE orders ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS processing_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipped_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE;

-- 5. Comentarios para documentación
COMMENT ON COLUMN orders.cancellation_reason IS 'Razón de cancelación de la orden (visible para el admin)';
COMMENT ON COLUMN orders.customer_message IS 'Mensaje personalizado enviado al cliente';
COMMENT ON COLUMN orders.tracking_number IS 'Número de seguimiento del envío';
COMMENT ON COLUMN orders.shipping_method IS 'Método de envío utilizado';
COMMENT ON COLUMN orders.estimated_delivery IS 'Fecha estimada de entrega';
COMMENT ON COLUMN orders.notes IS 'Notas públicas de la orden';
COMMENT ON COLUMN orders.internal_notes IS 'Notas internas para el equipo';
COMMENT ON COLUMN orders.confirmed_at IS 'Timestamp cuando se confirmó la orden';
COMMENT ON COLUMN orders.processing_at IS 'Timestamp cuando empezó el procesamiento';
COMMENT ON COLUMN orders.shipped_at IS 'Timestamp cuando se envió';
COMMENT ON COLUMN orders.delivered_at IS 'Timestamp cuando se entregó';
COMMENT ON COLUMN orders.cancelled_at IS 'Timestamp cuando se canceló';

-- 6. Verificar que las columnas se agregaron correctamente
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'orders' 
AND column_name IN (
    'cancellation_reason', 
    'customer_message', 
    'tracking_number', 
    'shipping_method', 
    'estimated_delivery',
    'notes',
    'internal_notes',
    'confirmed_at',
    'processing_at', 
    'shipped_at', 
    'delivered_at', 
    'cancelled_at'
)
ORDER BY column_name;
