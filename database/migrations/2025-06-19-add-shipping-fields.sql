-- Migración: Agregar shipping_threshold a la tabla orders
-- Fecha: 2025-06-19
-- Descripción: Agregar campo shipping_threshold (shipping_amount ya existe)

-- Agregar solo el campo que falta
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS shipping_threshold DECIMAL(10, 2) DEFAULT 0;

-- Agregar comentario para documentar el campo
COMMENT ON COLUMN orders.shipping_threshold IS 'Monto mínimo para envío gratis en ARS';
COMMENT ON COLUMN orders.shipping_amount IS 'Costo de envío aplicado a esta orden en ARS';

-- Actualizar órdenes existentes con valor por defecto
UPDATE orders 
SET shipping_threshold = 50000.00  -- Ejemplo: $50,000 ARS para envío gratis
WHERE shipping_threshold IS NULL;
