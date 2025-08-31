# Actualizar shipping_threshold por defecto a 50k
# Ejecutar en Supabase SQL Editor

-- Cambiar el valor por defecto de shipping_threshold a 50,000 ARS
ALTER TABLE orders ALTER COLUMN shipping_threshold SET DEFAULT 50000.00;

-- Actualizar órdenes existentes que tengan 0 a 50k
UPDATE orders 
SET shipping_threshold = 50000.00 
WHERE shipping_threshold = 0 OR shipping_threshold IS NULL;

-- Verificar que se aplicó el cambio
SELECT column_name, column_default 
FROM information_schema.columns 
WHERE table_name = 'orders' AND column_name = 'shipping_threshold';
