# Renombrar shipping_amount a shipping_cost en la base de datos
# Ejecutar en Supabase SQL Editor

-- Renombrar la columna de shipping_amount a shipping_cost
ALTER TABLE orders RENAME COLUMN shipping_amount TO shipping_cost;

-- Verificar que el cambio se aplicó correctamente
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'orders' AND column_name = 'shipping_cost';

-- Verificar que shipping_amount ya no existe
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'orders' AND column_name = 'shipping_amount';
