# Script para verificar estructura de tabla orders
# Ejecutar en Supabase SQL Editor para revisar la estructura actual

-- Ver estructura actual de la tabla orders
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'orders' 
ORDER BY ordinal_position;

-- Ver constraints de la tabla orders
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_name = 'orders';

-- Ver índices de la tabla orders
SELECT indexname, indexdef 
FROM pg_indexes 
WHERE tablename = 'orders';

-- Mostrar algunas órdenes de ejemplo (si existen)
SELECT id, order_number, status, subtotal, total_amount, payment_method, 
       shipping_threshold, shipping_cost, created_at
FROM orders 
LIMIT 5;
