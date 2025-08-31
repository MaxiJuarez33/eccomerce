# Dynamic Image Folders Implementation

## Resumen

El endpoint `GET /api/images/folders` ha sido refactorizado para obtener las carpetas de imágenes y sus conteos de forma dinámica desde la base de datos, eliminando la lista estática previa.

## Implementación

### Controlador: `getAvailableImageFolders`

**Archivo**: `src/controllers/image-management.controller.ts`

**Funcionamiento**:

1. **Opción principal**: Utiliza la función RPC `get_image_folder_stats()` para obtener estadísticas optimizadas
2. **Fallback**: Si la función RPC no está disponible, ejecuta consultas manuales
3. **Fuente de datos**:
   - Tabla `products` para carpetas asignadas
   - Tabla `product_images` para conteo real de imágenes

### Función RPC de Base de Datos

**Archivo**: `database/functions/get_image_folder_stats.sql`

**Función**: `get_image_folder_stats()`

**Retorna**:

```sql
RETURNS TABLE (
  folder_name TEXT,
  product_count BIGINT,
  image_count BIGINT
)
```

**Características**:

- Combina datos de `products` y `product_images`
- Extrae nombres de carpetas automáticamente
- Maneja casos donde productos tienen carpetas pero no imágenes
- Performance optimizada con una sola consulta

## Respuesta del Endpoint

```json
{
  "success": true,
  "data": [
    {
      "name": "lx450_4g",
      "imageCount": 3,
      "hasMainImage": true,
      "productCount": 1
    },
    {
      "name": "lx600_wifi",
      "imageCount": 0,
      "hasMainImage": false,
      "productCount": 2
    }
  ],
  "metadata": {
    "totalFolders": 2,
    "totalProductsWithImages": 3,
    "source": "rpc_function"
  }
}
```

## Campos de Respuesta

- **name**: Nombre de la carpeta (sin prefijo "images/")
- **imageCount**: Número real de imágenes en `product_images`
- **hasMainImage**: `true` si tiene al menos una imagen
- **productCount**: Número de productos que usan esta carpeta
- **metadata.source**: `"rpc_function"` o `"manual_query"`

## Instalación de la Función RPC

Para instalar la función RPC en la base de datos:

```sql
-- Ejecutar el contenido del archivo database/functions/get_image_folder_stats.sql
```

## Ventajas de la Implementación

1. **Dinámica**: No requiere mantener listas estáticas
2. **Consistente**: Los datos siempre reflejan el estado actual de la BD
3. **Optimizada**: Una sola consulta vs múltiples roundtrips
4. **Resiliente**: Fallback manual si la función RPC no está disponible
5. **Informativa**: Proporciona estadísticas detalladas

## Compatibilidad

- **Backend**: Compatible con la estructura existente
- **Frontend**: Respuesta compatible con formato previo
- **Base de datos**: Requiere PostgreSQL (para función RPC)

## Notas de Desarrollo

- La función RPC debe ejecutarse una vez en la base de datos
- El endpoint maneja automáticamente el fallback a consultas manuales
- Los logs indican qué método se está utilizando
- La implementación es compatible con el esquema actual de la BD

## Testing

El endpoint puede probarse directamente:

```bash
GET http://localhost:3000/api/images/folders
```

No se requiere autenticación para este endpoint.
