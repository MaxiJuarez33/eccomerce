# 💖 Wishlist (Lista de Deseos) - Endpoints

## 📋 Índice

1. [Descripción](#descripción)
2. [Endpoints](#endpoints)
3. [Ejemplos de Uso](#ejemplos-de-uso)
4. [Configuración Requerida](#configuración-requerida)

## Descripción

Sistema de lista de deseos que permite a los usuarios autenticados guardar productos para comprar más tarde.

**Funcionalidades:**

- ✅ Agregar productos a wishlist
- ✅ Ver lista completa de productos guardados
- ✅ Eliminar productos específicos
- ✅ Limpiar toda la wishlist

## Endpoints

### **GET** `/api/wishlist`

Obtener la wishlist del usuario autenticado

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Response (200):**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 3, // ← ID único del item (usar para DELETE)
        "product_id": 15, // ← ID del producto (NO usar para DELETE)
        "created_at": "2025-06-30T10:00:00Z",
        "products": {
          "id": 15,
          "name": "Panel Solar 400W",
          "slug": "panel-solar-400w",
          "price": 89900.0,
          "stock_quantity": 25,
          "is_active": true
        }
      }
    ],
    "total_items": 1
  },
  "message": "Wishlist retrieved successfully"
}
```

---

### **POST** `/api/wishlist/items`

Agregar producto a la wishlist

**Headers:**

```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Body:**

```json
{
  "product_id": 15
}
```

**Response (201):**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "user_id": 123,
    "product_id": 15,
    "created_at": "2025-06-30T10:00:00Z"
  },
  "message": "Product added to wishlist successfully"
}
```

**Errores:**

- `404`: Producto no encontrado o inactivo
- `409`: Producto ya está en la wishlist

---

### **DELETE** `/api/wishlist/items/:id`

Eliminar producto específico de la wishlist

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**URL Parameters:**

- `id` (number): **ID único del item en la tabla wishlist** (NO es el product_id, NI la posición en el array). Este ID se auto-genera cuando se agrega el producto y se obtiene del campo `id` en la respuesta de GET `/api/wishlist`

**Response (200):**

```json
{
  "success": true,
  "message": "Product removed from wishlist successfully"
}
```

**Errores:**

- `404`: Item de wishlist no encontrado

**⚠️ Importante:**

- Usar el campo `id` del item de wishlist (auto-generado por la base de datos)
- **NO** usar el `product_id`
- **NO** es la posición en el array (no es índice 0, 1, 2...)
- Para obtener el ID correcto, consultar primero `GET /api/wishlist` y usar el campo `"id"` de cada item

---

### **DELETE** `/api/wishlist`

Limpiar toda la wishlist del usuario

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Response (200):**

```json
{
  "success": true,
  "message": "Wishlist cleared successfully"
}
```

## Ejemplos de Uso

### Agregar producto a wishlist

```javascript
const response = await fetch("/api/wishlist/items", {
  method: "POST",
  headers: {
    Authorization: "Bearer " + userToken,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    product_id: 15,
  }),
});
```

### Ver wishlist completa

```javascript
const response = await fetch("/api/wishlist", {
  method: "GET",
  headers: {
    Authorization: "Bearer " + userToken,
  },
});
```

### Eliminar producto de wishlist

```javascript
// Paso 1: Obtener la wishlist para ver los IDs únicos de los items
const wishlistResponse = await fetch("/api/wishlist", {
  method: "GET",
  headers: {
    Authorization: "Bearer " + userToken,
  },
});

const wishlistData = await wishlistResponse.json();
console.log("Items en wishlist:", wishlistData.data.items);

// Ejemplo de respuesta:
// {
//   "data": {
//     "items": [
//       { "id": 3, "product_id": 52, "products": {...} },    // ← Usar id: 3
//       { "id": 7, "product_id": 89, "products": {...} },    // ← Usar id: 7
//       { "id": 12, "product_id": 21, "products": {...} }    // ← Usar id: 12
//     ]
//   }
// }

// Paso 2: Usar el campo "id" del item (NO el product_id, NO la posición del array)
const wishlistItemId = 3; // Campo "id" del item, auto-generado por BD
const response = await fetch(`/api/wishlist/items/${wishlistItemId}`, {
  method: "DELETE",
  headers: {
    Authorization: "Bearer " + userToken,
  },
});

// ❌ INCORRECTO: usar product_id (52)
// ❌ INCORRECTO: usar posición del array (0, 1, 2)
// ✅ CORRECTO: usar campo "id" del item (3, 7, 12)
```

## Configuración Requerida

### Base de Datos

Ejecutar la migración para crear la tabla `wishlist`:

```sql
-- Ejecutar en Supabase SQL Editor
ALTER TABLE IF EXISTS wishlist ENABLE ROW LEVEL SECURITY;

-- Verificar que la tabla existe o crearla
CREATE TABLE IF NOT EXISTS wishlist (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);
```

### Políticas RLS

Las políticas de Row Level Security están configuradas para que cada usuario solo pueda ver y manejar su propia wishlist.

---

**Estado:** ✅ Implementado y listo para usar  
**Autenticación:** Requerida en todos los endpoints  
**Validaciones:** Producto válido y activo, no duplicados
