-- Función RPC para obtener estadísticas de carpetas de imágenes
-- Esta función optimiza las consultas evitando múltiples roundtrips a la base de datos

CREATE OR REPLACE FUNCTION get_image_folder_stats()
RETURNS TABLE (
  folder_name TEXT,
  product_count BIGINT,
  image_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  WITH folder_products AS (
    -- Extraer carpetas de productos con conteo
    SELECT 
      REGEXP_REPLACE(image_folder, '^images/', '') AS folder_name,
      COUNT(*) AS product_count
    FROM products 
    WHERE image_folder IS NOT NULL 
      AND image_folder != ''
    GROUP BY REGEXP_REPLACE(image_folder, '^images/', '')
  ),
  folder_images AS (
    -- Contar imágenes por carpeta basado en la URL
    SELECT 
      REGEXP_REPLACE(
        REGEXP_REPLACE(image_url, '^/images/', ''), 
        '/.*$', ''
      ) AS folder_name,
      COUNT(*) AS image_count
    FROM product_images 
    WHERE image_url LIKE '/images/%'
    GROUP BY REGEXP_REPLACE(
      REGEXP_REPLACE(image_url, '^/images/', ''), 
      '/.*$', ''
    )
  )
  SELECT 
    COALESCE(fp.folder_name, fi.folder_name) AS folder_name,
    COALESCE(fp.product_count, 0) AS product_count,
    COALESCE(fi.image_count, 0) AS image_count
  FROM folder_products fp
  FULL OUTER JOIN folder_images fi ON fp.folder_name = fi.folder_name
  ORDER BY folder_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comentario sobre la función
COMMENT ON FUNCTION get_image_folder_stats() IS 
'Devuelve estadísticas de carpetas de imágenes con conteos de productos e imágenes por carpeta';
