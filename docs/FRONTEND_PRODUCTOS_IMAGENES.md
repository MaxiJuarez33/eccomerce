# Frontend - Productos e Imágenes

Guía práctica para consumir productos y manejar imágenes en el frontend.

## 🔗 Endpoint Principal

**`GET /api/products`** - Lista productos con imagen principal

**URL Producción:** `https://api.cezetasolar.com/api/products`

### Parámetros Query

| Parámetro  | Tipo   | Default | Descripción                  |
| ---------- | ------ | ------- | ---------------------------- |
| `page`     | number | 1       | Número de página             |
| `limit`    | number | 20      | Productos por página         |
| `search`   | string | -       | Buscar en nombre/descripción |
| `category` | string | -       | Filtrar por categoría        |

### Respuesta

```json
{
  "success": true,
  "data": [
    {
      "id": 172,
      "name": "Luminaria LED Solar LX1070 60W",
      "description": "Descripción completa...",
      "short_description": "Descripción corta...",
      "slug": "luminaria-led-solar-lx1070-60w",
      "price": 89999,
      "stock_quantity": 15,
      "image_url": "/images/lx1070_60w/lx1070_60w_01.jpeg",
      "image_folder": "images/lx1070_60w",
      "category_id": 1,
      "category_name": "Luminarias",
      "power": "60W",
      "sku": "LX1070-60W",
      "is_active": true
    }
  ],
  "meta": { "total": 34, "page": 1, "limit": 20, "pages": 2 }
}
```

## 🖼️ Manejo de Imágenes

### Campo `image_url`

- **Tipo:** `string | null`
- **Casos:** URL relativa válida (ej: `/images/lx1070_60w/lx1070_60w_01.jpeg`) o `null` (sin imagen)
- **Formato:** `/images/{carpeta_producto}/{carpeta_producto}_01.jpeg`

### Campo `image_folder`

- **Tipo:** `string | null`
- **Formato:** `images/{carpeta_producto}` (ej: `images/lx1070_60w`)
- **Uso:** Para construir URLs de imágenes adicionales o validar rutas

### Implementación React

```jsx
function ProductCard({ producto }) {
  return (
    <div className="product-card">
      <img
        src={producto.image_url || "/placeholder.jpg"}
        alt={producto.name}
        onError={(e) => {
          e.target.src = "/placeholder.jpg";
        }}
        loading="lazy"
      />
      <h3>{producto.name}</h3>
      <p>{producto.short_description}</p>
      <span>Stock: {producto.stock_quantity}</span>
      <span>Precio: ${producto.price}</span>
    </div>
  );
}
```

### Vanilla JavaScript

```js
async function cargarProductos(page = 1, limit = 12) {
  try {
    const response = await fetch(`/api/products?page=${page}&limit=${limit}`);
    const data = await response.json();
    return data.success
      ? { productos: data.data, meta: data.meta }
      : { productos: [], meta: null };
  } catch (error) {
    console.error("Error:", error);
    return { productos: [], meta: null };
  }
}
```

## 🔍 Búsqueda y Filtros

```js
async function buscarProductos(termino, categoria = null, page = 1) {
  const params = new URLSearchParams({ page: page.toString(), limit: "12" });
  if (termino) params.append("search", termino);
  if (categoria) params.append("category", categoria);

  const response = await fetch(`/api/products?${params}`);
  const data = await response.json();
  return data.success ? data : { data: [], meta: {} };
}

// Con debounce
let timeoutId;
function handleSearch(termino) {
  clearTimeout(timeoutId);
  timeoutId = setTimeout(() => buscarProductos(termino), 300);
}
```

## 📋 Campos Disponibles

| Campo               | Tipo         | Descripción                   |
| ------------------- | ------------ | ----------------------------- |
| `id`                | number       | ID único                      |
| `nombre`            | string       | Nombre del producto           |
| `descripcion`       | string\|null | Descripción completa          |
| `short_description` | string\|null | Descripción corta (100 chars) |
| `slug`              | string       | URL-friendly                  |
| `stock`             | number       | Cantidad disponible           |
| `imagen_url`        | string\|null | URL imagen principal          |

## ⚠️ Mejores Prácticas

### Manejo de Errores de Imagen

```html
<img src={producto.imagen_url || "/placeholder.jpg"} alt={producto.nombre}
onError="this.src='/placeholder.jpg'; this.onerror=null;" loading="lazy" />
```

### Placeholder Recomendado

- Crear `/public/placeholder.jpg` (400x300px)
- Usar SVG para mejor performance
- Precargar placeholder común

### Performance

```js
// Precargar placeholder
const link = document.createElement("link");
link.rel = "preload";
link.href = "/placeholder.jpg";
link.as = "image";
document.head.appendChild(link);
```

### Responsive Images

```html
<picture>
  <source
    media="(max-width: 768px)"
    srcset="/api/images/thumb/${producto.id}"
  />
  <img src="${producto.imagen_url}" alt="${producto.nombre}" loading="lazy" />
</picture>
```

## 🛠️ Solución de Problemas

### Debug Imagen

```js
// Verificar URL
console.log("Imagen URL:", producto.imagen_url);
if (producto.imagen_url?.startsWith("http")) {
  // URL válida
} else {
  // Usar placeholder
}
```

### Debug API

```js
fetch("/api/products")
  .then((res) => res.json())
  .then((data) => {
    console.log("API Response:", data);
    if (!data.success) console.error("Error:", data);
  });
```

---

**URL Producción:** `https://api.cezetasolar.com/api`  
**Actualizado:** Junio 2025
