-- Consulta SQL optimizada para obtener carpetas de imágenes con conteos
-- Esta consulta puede ser usada como alternativa más eficiente en el endpoint GET /images/folders

-- FUNCIÓN RPC PRINCIPAL (IMPLEMENTADA)
-- La función get_image_folder_stats() está implementada en /database/functions/get_image_folder_stats.sql
-- Uso: SELECT * FROM get_image_folder_stats();

-- Opción 1: Consulta combinada con LEFT JOIN (más eficiente para consulta directa)
SELECT 
    REPLACE(p.image_folder, 'images/', '') as folder_name,
    COUNT(DISTINCT p.id) as product_count,
    COUNT(DISTINCT pi.id) as image_count,
    CASE WHEN COUNT(DISTINCT pi.id) > 0 THEN true ELSE false END as has_main_image
FROM products p
LEFT JOIN product_images pi ON pi.image_url LIKE CONCAT('/images/', REPLACE(p.image_folder, 'images/', ''), '/%')
WHERE p.image_folder IS NOT NULL 
    AND p.image_folder != ''
GROUP BY p.image_folder
ORDER BY folder_name;

-- Opción 2: Subconsulta para conteo de imágenes (más precisa si hay patrones complejos)
SELECT 
    folder_name,
    product_count,
    COALESCE(image_count, 0) as image_count,
    CASE WHEN COALESCE(image_count, 0) > 0 THEN true ELSE false END as has_main_image
FROM (
    SELECT 
        REPLACE(image_folder, 'images/', '') as folder_name,
        COUNT(*) as product_count
    FROM products 
    WHERE image_folder IS NOT NULL 
        AND image_folder != ''
    GROUP BY image_folder
) p
LEFT JOIN (
    SELECT 
        -- Extraer nombre de carpeta del path de imagen
        REGEXP_REPLACE(
            REGEXP_REPLACE(image_path, '^.*/([^/]+)/[^/]+$', '\\1'),
            '_\\d+\\.(jpg|jpeg|png|webp)$', ''
        ) as folder_name,
        COUNT(*) as image_count
    FROM product_images
    GROUP BY folder_name
) i ON p.folder_name = i.folder_name
ORDER BY folder_name;

-- Opción 3: Vista materializada para mejor performance (recomendado para producción)
CREATE MATERIALIZED VIEW image_folder_summary AS
SELECT 
    REPLACE(p.image_folder, 'images/', '') as folder_name,
    COUNT(DISTINCT p.id) as product_count,
    COUNT(DISTINCT pi.id) as image_count,
    CASE WHEN COUNT(DISTINCT pi.id) > 0 THEN true ELSE false END as has_main_image,
    NOW() as last_updated
FROM products p
LEFT JOIN product_images pi ON pi.image_path LIKE CONCAT('%', REPLACE(p.image_folder, 'images/', ''), '%')
WHERE p.image_folder IS NOT NULL 
    AND p.image_folder != ''
GROUP BY p.image_folder;

-- Índices recomendados para optimizar las consultas
CREATE INDEX IF NOT EXISTS idx_products_image_folder ON products(image_folder) WHERE image_folder IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_product_images_path ON product_images(image_path);

-- Para refrescar la vista materializada (ejecutar periódicamente o en triggers)
-- REFRESH MATERIALIZED VIEW image_folder_summary;
