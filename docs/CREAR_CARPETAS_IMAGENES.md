# Crear y Asignar Carpetas de Imágenes a Productos

## Panel de Gestión de Imágenes - Cezeta Solar

### Flujo para Crear Nueva Carpeta e Imágenes

Para crear y asignar una nueva carpeta de imágenes a un producto, sigue estos pasos:

#### 1. Acceder al Endpoint de Creación

- Ve al **Panel de Gestión de Imágenes** (`test-image-management-api-v3.html`)
- Busca la sección: **POST /api/images/folders/create**
- Esta sección se llama: "Crear y asignar una nueva carpeta de imágenes a un producto"

#### 2. Completar los Campos Requeridos

**ID del Producto:**

- Ingresa el ID numérico del producto al que quieres asignar las imágenes
- Ejemplo: `42`

**Nombre de la Carpeta:**

- Ingresa el nombre que tendrá la carpeta de imágenes
- Debe seguir el patrón de nomenclatura del producto
- Ejemplo: `lx350_solar`

**Cantidad de Imágenes:**

- Especifica cuántas imágenes tendrá la carpeta
- Mínimo: 1 imagen
- Ejemplo: `4`

#### 3. Nomenclatura de las Imágenes

Las imágenes deben seguir esta convención:

```
[nombre_carpeta]_[numero].jpg
```

**Ejemplo:** Si la carpeta se llama `lx350_solar` y tiene 4 imágenes:

- `lx350_solar_01.jpg` ← **Imagen principal**
- `lx350_solar_02.jpg`
- `lx350_solar_03.jpg`
- `lx350_solar_04.jpg`

#### 4. Imagen Principal

⚠️ **IMPORTANTE:** La imagen `_01` siempre será la **imagen principal** del producto.

#### 5. Ejecutar la Operación

1. Haz clic en el botón **"Crear y Asignar Carpeta"**
2. El sistema creará la carpeta y la asignará automáticamente al producto
3. Revisa la respuesta para confirmar que la operación fue exitosa

---

### Ejemplo Completo

**Producto ID:** `25`  
**Nombre de Carpeta:** `lx470_premium`  
**Cantidad de Imágenes:** `3`

**Resultado:**

- Se crea la carpeta `lx470_premium`
- Se asigna al producto ID `25`
- Las imágenes deben ser:
  - `lx470_premium_01.jpg` (imagen principal)
  - `lx470_premium_02.jpg`
  - `lx470_premium_03.jpg`

---

_Documentación del Panel de Gestión de Imágenes - Cezeta Solar_
