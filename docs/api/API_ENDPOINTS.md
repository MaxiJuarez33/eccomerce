# API Endpoints - E-commerce Template

## Índice

1. [Información General](#información-general)
2. [Autenticación](#1-autenticación)
3. [Productos](#2-productos)
4. [Categorías (Admin)](#3-categorías-admin)
5. [Carrito](#4-carrito)
6. [Wishlist](#5-wishlist)
7. [Direcciones](#6-direcciones)
8. [Órdenes](#7-órdenes)
9. [Administración de Órdenes](#8-administración-de-órdenes)
10. [Pagos](#9-pagos)
11. [Gestión de Imágenes](#10-gestión-de-imágenes)
12. [Estados y Códigos](#11-estados-y-códigos)

---

## Información General

**Base URL:**

- Development: `http://localhost:3000/api`
- Production: `https://api.cezetasolar.com/api`

**Autenticación:** Bearer token en header `Authorization: Bearer {token}`

**Formato de Respuesta:**

```json
{
  "success": true|false,
  "data": { ... },
  "message": "Optional message",
  "error": { "message": "Error description", "code": "ERROR_CODE" }
}
```

### � Formato Unificado de Paginación (Lista de Recursos)

Desde Sept 2025 todas las respuestas paginadas usan el mismo shape:

```json
{
  "success": true,
  "data": [
    {
      /* entidad */
    }
  ],
  "meta": {
    "total": 125,
    "page": 2,
    "limit": 20,
    "pages": 7
  }
}
```

| Campo   | Descripción                               |
| ------- | ----------------------------------------- |
| `total` | Total de registros que cumplen el filtro. |
| `page`  | Página actual (1-based).                  |
| `limit` | Tamaño de página solicitado.              |
| `pages` | Total de páginas (`ceil(total / limit)`). |

Ventajas:

- Consistencia entre productos, categorías y futuros listados.
- Fácil cache & client-side normalization.
- Alineado con `buildPaginatedResponse<T>` helper en código (`src/types/domain.ts`).

Breaking Change: Reemplaza campos previos (`pageSize`, `pageCount`) en versiones anteriores (ahora `limit`, `pages`).

### �🔒 Seguridad de Autenticación

**Validación de Usuario Eliminado:**

El middleware de autenticación verifica automáticamente que el usuario aún existe en la base de datos en cada request autenticado. Si un usuario es eliminado, recibirá el siguiente error en su próxima petición:

```json
{
  "success": false,
  "error": {
    "message": "User account no longer exists",
    "code": "USER_NOT_FOUND"
  },
  "statusCode": 401
}
```

**Responsabilidades por Capas:**

- **Backend:** Detecta usuarios eliminados y retorna `401 USER_NOT_FOUND`
- **Frontend:** Debe capturar este error, limpiar tokens y redirigir al login

**Códigos de Error de Autenticación:**

| Código           | Descripción                         | Acción del Frontend                                |
| ---------------- | ----------------------------------- | -------------------------------------------------- |
| `TOKEN_MISSING`  | No se proporcionó token             | Redirigir a login                                  |
| `TOKEN_INVALID`  | Token malformado o expirado         | Limpiar tokens, redirigir a login                  |
| `USER_NOT_FOUND` | Usuario eliminado de la DB          | Limpiar tokens, mostrar mensaje, redirigir a login |
| `AUTH_REQUIRED`  | Endpoint requiere autenticación     | Redirigir a login                                  |
| `ADMIN_REQUIRED` | Endpoint requiere permisos de admin | Mostrar error de permisos                          |

### 🚨 **IMPORTANTE: Security Fix Implementado**

**Fecha:** Junio 2025  
**Cambio:** Se corrigieron vulnerabilidades críticas en endpoints administrativos.

**Endpoints afectados que ahora REQUIEREN autenticación admin:**

- `POST/PUT/DELETE /api/images/*` (gestión de imágenes)
- `GET/PUT/POST /api/contact/admin/*` (mensajes de contacto)

**📖 Documentación completa:** Ver [Admin Security Fix](../v2/admin-security-fix.md)

---

## 1. AUTENTICACIÓN

| Endpoint         | Método | Descripción       | Auth |
| ---------------- | ------ | ----------------- | ---- |
| `/auth/register` | POST   | Registrar usuario | ❌   |
| `/auth/login`    | POST   | Iniciar sesión    | ❌   |
| `/auth/profile`  | GET    | Obtener perfil    | ✅   |
| `/auth/profile`  | PUT    | Actualizar perfil | ✅   |

**Login:**

```json
// POST /auth/login
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Admin credentials:** `admin@cezeta.com` / `admin123`

---

## 2. PRODUCTOS

| Endpoint         | Método | Descripción         | Auth     |
| ---------------- | ------ | ------------------- | -------- |
| `/products`      | GET    | Listar productos    | ❌       |
| `/products/{id}` | GET    | Obtener por ID      | ❌       |
| `/products`      | POST   | Crear producto      | 🔒 Admin |
| `/products/{id}` | PUT    | Actualizar producto | 🔒 Admin |
| `/products/{id}` | DELETE | Eliminar producto   | 🔒 Admin |

**Crear/Actualizar producto:**

```json
{
  "name": "Producto Solar",
  "description": "Descripción del producto",
  "price": 299.99,
  "stock_quantity": 10,
  "sku": "PROD-001",
  "category_id": 1
}
```

---

## 3. CATEGORÍAS (Admin)

| Endpoint           | Método | Descripción          | Auth     |
| ------------------ | ------ | -------------------- | -------- |
| `/categories`      | GET    | Listar categorías    | ❌       |
| `/categories/{id}` | GET    | Obtener por ID       | ❌       |
| `/categories`      | POST   | Crear categoría      | 🔒 Admin |
| `/categories/{id}` | PUT    | Actualizar categoría | 🔒 Admin |
| `/categories/{id}` | DELETE | Eliminar categoría   | 🔒 Admin |

---

## 4. CARRITO

| Endpoint           | Método | Descripción         | Auth |
| ------------------ | ------ | ------------------- | ---- |
| `/cart`            | GET    | Ver carrito         | ✅   |
| `/cart/items`      | POST   | Agregar producto    | ✅   |
| `/cart/items/{id}` | PUT    | Actualizar cantidad | ✅   |
| `/cart/items/{id}` | DELETE | Eliminar producto   | ✅   |
| `/cart`            | DELETE | Vaciar carrito      | ✅   |

**Agregar al carrito:**

```json
{
  "product_id": 1,
  "quantity": 2
}
```

---

## 5. WISHLIST

| Endpoint               | Método | Descripción         | Auth |
| ---------------------- | ------ | ------------------- | ---- |
| `/wishlist`            | GET    | Ver lista de deseos | ✅   |
| `/wishlist/items`      | POST   | Agregar producto    | ✅   |
| `/wishlist/items/{id}` | DELETE | Eliminar producto   | ✅   |
| `/wishlist`            | DELETE | Vaciar wishlist     | ✅   |

**Agregar a wishlist:**

```json
{
  "product_id": 1
}
```

---

## 6. DIRECCIONES

| Endpoint          | Método | Descripción          | Auth |
| ----------------- | ------ | -------------------- | ---- |
| `/addresses`      | GET    | Listar direcciones   | ✅   |
| `/addresses`      | POST   | Crear dirección      | ✅   |
| `/addresses/{id}` | GET    | Obtener por ID       | ✅   |
| `/addresses/{id}` | PUT    | Actualizar dirección | ✅   |
| `/addresses/{id}` | DELETE | Eliminar dirección   | ✅   |

**Crear dirección:**

```json
{
  "name": "Casa",
  "address_line1": "Av. Corrientes 1234",
  "city": "Buenos Aires",
  "state": "CABA",
  "postal_code": "1043",
  "country": "Argentina",
  "is_default": false
}
```

---

## 7. ÓRDENES

| Endpoint              | Método | Descripción    | Auth |
| --------------------- | ------ | -------------- | ---- |
| `/orders`             | GET    | Listar órdenes | ✅   |
| `/orders`             | POST   | Crear orden    | ✅   |
| `/orders/{id}`        | GET    | Obtener por ID | ✅   |
| `/orders/{id}/cancel` | PUT    | Cancelar orden | ✅   |

**Crear orden:**

```json
{
  "shipping_address_id": 1,
  "billing_address_id": 1,
  "payment_method": "mercadopago"
}
```

**Estados:** `pending`, `processing`, `shipped`, `delivered`, `cancelled`

---

## 8. ADMINISTRACIÓN DE ÓRDENES

**🔒 Requiere privilegios de administrador (`isAdmin: true`)**

Para documentación completa de estos endpoints, ver: [ADMIN_ORDERS_ENDPOINTS.md](./ADMIN_ORDERS_ENDPOINTS.md)

| Endpoint                     | Método | Descripción                 | Auth     |
| ---------------------------- | ------ | --------------------------- | -------- |
| `/admin/orders`              | GET    | Listar todas las órdenes    | ✅ Admin |
| `/admin/orders/:id`          | GET    | Ver orden específica        | ✅ Admin |
| `/admin/orders/:id/status`   | PUT    | Actualizar estado           | ✅ Admin |
| `/admin/orders/:id/complete` | PUT    | **🆕 Gestión completa**     | ✅ Admin |
| `/admin/orders/:id/cancel`   | PUT    | **🆕 Cancelar con mensaje** | ✅ Admin |
| `/admin/orders/:id/shipping` | PUT    | **🆕 Actualizar shipping**  | ✅ Admin |
| `/admin/orders/stats`        | GET    | Estadísticas de órdenes     | ✅ Admin |
| `/admin/orders/search`       | GET    | Búsqueda avanzada           | ✅ Admin |
| `/admin/orders/bulk/status`  | PUT    | Actualización masiva        | ✅ Admin |

---

## 9. PAGOS

| Endpoint                                   | Método | Descripción                  | Auth |
| ------------------------------------------ | ------ | ---------------------------- | ---- |
| `/payments/create-payment-intent`          | POST   | Crear intención de pago      | ✅   |
| `/payments/orders/{order_id}`              | GET    | Estado de pago por orden     | ✅   |
| `/payments/orders/{order_id}/check-status` | POST   | Verificar estado manualmente | ✅   |
| `/payments/`                               | GET    | Listar pagos del usuario     | ✅   |
| `/payments/{payment_id}/refund`            | POST   | Solicitar reembolso          | ✅   |
| `/payments/webhook`                        | POST   | Webhook MercadoPago          | ❌   |

**Estados de pago:** `pending`, `approved`, `rejected`, `cancelled`, `refunded`

---

## 10. GESTIÓN DE IMÁGENES

| Endpoint                              | Método | Descripción              | Auth     |
| ------------------------------------- | ------ | ------------------------ | -------- |
| `/images/folders`                     | GET    | Listar carpetas          | ❌       |
| `/images/assignments`                 | GET    | Ver asignaciones         | ❌       |
| `/images/products/unassigned`         | GET    | Productos sin imágenes   | ❌       |
| `/images/assign/{product_id}`         | POST   | Asignar carpeta          | 🔒 Admin |
| `/images/update/{product_id}`         | PUT    | Actualizar asignación    | 🔒 Admin |
| `/images/unassign/{product_id}`       | DELETE | Remover asignación       | 🔒 Admin |
| `/images/folders/create`              | POST   | Crear carpeta            | 🔒 Admin |
| `/images/folders/{name}/availability` | GET    | Verificar disponibilidad | ❌       |
| `/images/folders/suggest`             | POST   | Sugerir nombre           | ❌       |

### Listar Carpetas de Imágenes

**GET** `/images/folders`  
❌ **No requiere autenticación**

Obtiene la lista de carpetas de imágenes disponibles con conteos dinámicos basados en la base de datos como fuente de verdad.

**✨ Funcionalidad Dinámica:**

- Usa función RPC `get_image_folder_stats()` para máxima eficiencia
- Fallback automático a consultas manuales si RPC no está disponible
- Datos siempre actualizados desde `products` y `product_images`
- Elimina dependencia de listas estáticas

**Respuesta:**

```json
{
  "success": true,
  "data": [
    {
      "name": "lx017_4g",
      "imageCount": 4,
      "hasMainImage": true,
      "productCount": 2
    },
    {
      "name": "lx027_wifi",
      "imageCount": 3,
      "hasMainImage": true,
      "productCount": 1
    }
  ],
  "metadata": {
    "totalFolders": 24,
    "totalProductsWithImages": 45,
    "source": "rpc_function"
  }
}
```

**Campos de respuesta:**

- `name` (string): Nombre de la carpeta de imágenes (sin prefijo "images/")
- `imageCount` (number): Número real de imágenes en `product_images` para esta carpeta
- `hasMainImage` (boolean): Si tiene al menos una imagen disponible
- `productCount` (number): Número de productos que usan esta carpeta
- `metadata.totalFolders` (number): Total de carpetas únicas encontradas
- `metadata.totalProductsWithImages` (number): Total de productos con carpetas asignadas
- `metadata.source` (string): `"rpc_function"` o `"manual_query"` según el método usado

**Crear carpeta:**

```json
{
  "productId": 1,
  "folderName": "lx350_solar",
  "imageCount": 4,
  "image_format": "jpeg"
}
```

### Crear Carpeta de Producto

**POST** `/images/folders/create`  
🔒 **Requiere autenticación de Admin**

**Body:**

```json
{
  "productId": 1,
  "folderName": "lx350_solar",
  "imageCount": 4,
  "image_format": "png"
}
```

**Parámetros:**

- `productId` (number, requerido): ID del producto
- `folderName` (string, requerido): Nombre de la carpeta de imágenes
- `imageCount` (number, opcional): Cantidad de imágenes a crear. Default: 1
- `image_format` (string, opcional): Formato de imagen (jpeg, jpg, png, webp). Default: "jpeg"

**Respuesta:**

```json
{
  "success": true,
  "message": "Folder lx350_solar assigned to product Luminaria Solar LX350 with 4 images",
  "data": {
    "productId": 1,
    "productName": "Luminaria Solar LX350",
    "folderName": "lx350_solar",
    "imageFormat": "png",
    "imageUrl": "/images/lx350_solar/lx350_solar_01.png",
    "imagesCreated": 4,
    "expectedImages": [
      "/images/lx350_solar/lx350_solar_01.png",
      "/images/lx350_solar/lx350_solar_02.png",
      "/images/lx350_solar/lx350_solar_03.png",
      "/images/lx350_solar/lx350_solar_04.png"
    ]
  }
}
```

### Asignar Carpeta a Producto

**POST** `/images/assign/{product_id}`  
🔒 **Requiere autenticación de Admin**

**Body:**

```json
{
  "imageFolder": "lx350_solar",
  "image_format": "jpeg"
}
```

**Parámetros:**

- `imageFolder` (string, requerido): Nombre de la carpeta de imágenes
- `image_format` (string, opcional): Formato de imagen (jpeg, jpg, png, webp). Default: "jpeg"

**Respuesta:**

```json
{
  "success": true,
  "message": "Image folder assigned to product Luminaria Solar LX350",
  "data": {
    "productId": 1,
    "productName": "Luminaria Solar LX350",
    "imageFolder": "lx350_solar",
    "imageFormat": "jpeg",
    "imageUrl": "/images/lx350_solar/lx350_solar_01.jpeg"
  }
}
```

### Actualizar Asignación de Imagen

**PUT** `/images/update/{product_id}`  
🔒 **Requiere autenticación de Admin**

**Body:**

```json
{
  "newImageFolder": "lx350_solar_v2",
  "image_format": "png"
}
```

**Parámetros:**

- `newImageFolder` (string, requerido): Nueva carpeta de imágenes
- `image_format` (string, opcional): Formato de imagen (jpeg, jpg, png, webp). Default: "jpeg"

**Respuesta:**

```json
{
  "success": true,
  "message": "Image folder updated for product Luminaria Solar LX350",
  "data": {
    "productId": 1,
    "productName": "Luminaria Solar LX350",
    "previousFolder": "lx350_solar",
    "newFolder": "lx350_solar_v2",
    "imageFormat": "png",
    "imageUrl": "/images/lx350_solar_v2/lx350_solar_v2_01.png"
  }
}
```

**Errores Comunes:**

- `400` - Bad Request: Carpeta requerida o formato de imagen inválido
- `404` - Product not found: Producto no encontrado
- `409` - Conflict: La carpeta ya está asignada a otro producto

---

## 11. ESTADOS Y CÓDIGOS

### Estados de Órdenes

- `pending` - Pendiente de pago
- `processing` - En procesamiento
- `shipped` - Enviado
- `delivered` - Entregado
- `cancelled` - Cancelado

### Estados de Pagos

- `pending` - Pendiente
- `approved` - Aprobado
- `rejected` - Rechazado
- `cancelled` - Cancelado
- `refunded` - Reembolsado

### Códigos de Error Comunes

- `400` - Datos inválidos
- `401` - No autenticado
- `403` - Sin permisos
- `404` - No encontrado
- `409` - Conflicto/Duplicado
- `422` - Error de validación
- `500` - Error del servidor

---

## Notas de Desarrollo

1. **Rate Limiting:** Implementado en producción
2. **CORS:** Configurado para dominios autorizados
3. **HTTPS:** Obligatorio en producción
4. **Webhooks:** Deben ser accesibles públicamente
5. **Testing:** Usar credenciales de prueba en desarrollo
6. **Logs:** Webhooks registrados para debugging

**Última actualización:** Enero 2025
"code": "ERROR_CODE",
"details": { ... }
}
}

`````markdown
---

## 1. AUTENTICACIÓN

### Registrar Usuario

**POST** `/auth/register`

**Body:**

```json
{
  "first_name": "Juan",
  "last_name": "Pérez",
  "email": "juan@email.com",
  "password": "password123",
  "phone": "+5491123456789" // opcional
}
````

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "email": "juan@email.com",
      "first_name": "Juan",
      "last_name": "Pérez",
      "is_admin": false,
      "created_at": "2025-01-24T10:00:00Z"
    },
    "token": "jwt_token_here"
  },
  "message": "User registered successfully"
}
```

**Errores Comunes:**

- `400` - EMAIL_EXISTS: Email ya registrado
- `400` - VALIDATION_ERROR: Datos inválidos

---

### Iniciar Sesión

**POST** `/auth/login`

**Body:**

```json
{
  "email": "juan@email.com",
  "password": "password123"
}
```

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "email": "juan@email.com",
      "first_name": "Juan",
      "last_name": "Pérez",
      "is_admin": false
    },
    "token": "jwt_token_here"
  },
  "message": "Login successful"
}
```

**Credenciales de Administrador para Pruebas:**

Para probar endpoints de administrador, use estas credenciales válidas:

```json
{
  "email": "admin@cezeta.com",
  "password": "admin123"
}
```

**Respuesta de Login Admin:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 5,
      "email": "admin@cezeta.com",
      "first_name": "Admin",
      "last_name": "User",
      "is_admin": true
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Login successful"
}
```

**Errores Comunes:**

- `401` - INVALID_CREDENTIALS: Email o contraseña incorrectos

---

### Obtener Perfil

**GET** `/auth/me`  
🔒 **Requiere autenticación**

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "email": "juan@email.com",
    "first_name": "Juan",
    "last_name": "Pérez",
    "phone": "+5491123456789",
    "is_admin": false,
    "created_at": "2025-01-24T10:00:00Z",
    "updated_at": "2025-01-24T10:00:00Z"
  }
}
```

---

### Actualizar Perfil

**PUT** `/auth/me`  
🔒 **Requiere autenticación**

**Body:**

```json
{
  "first_name": "Juan Carlos", // opcional
  "last_name": "Pérez García", // opcional
  "phone": "+5491123456789" // opcional
}
```

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "email": "juan@email.com",
    "first_name": "Juan Carlos",
    "last_name": "Pérez García",
    "phone": "+5491123456789",
    "is_admin": false,
    "updated_at": "2025-01-24T11:00:00Z"
  },
  "message": "Profile updated successfully"
}
```

---

## 2. PRODUCTOS

### Listar Productos

**GET** `/products`

**Query Parameters:**

- `page` (number, default: 1): Página actual
- `limit` (number, default: 10, max: 100): Elementos por página
- `search` (string): Búsqueda por nombre o descripción
- `category` (number): ID de categoría
- `minPrice` (number): Precio mínimo
- `maxPrice` (number): Precio máximo
- `sort` (string): Campo de ordenamiento (`name`, `price`, `created_at`)
- `order` (string): Dirección (`asc`, `desc`)

**Ejemplo:** `GET /products?page=1&limit=10&search=monitor&sort=price&order=asc`

**Respuesta:**

```json
{
  "success": true,
  "data": [
    {
      "id": 204,
      "name": "Test Product",
      "description": "Test description",
      "short_description": "Test description",
      "slug": "test-product",
      "price": 99.99,
      "stock_quantity": 5,
      "image_url": null,
      "image_folder": null,
      "category_id": 1,
      "category_name": "Electrónicos",
      "power": null,
      "sku": "TST-001",
      "is_active": true
    },
    {
      "id": 172,
      "name": "Monitor Gamer 27\"",
      "description": "Monitor gaming de alta calidad con 144Hz y resolución 1440p",
      "short_description": "Monitor gaming de alta calidad con 144Hz y resolución 1440p. Perfecto para gaming competitivo...",
      "slug": "monitor-gamer-27",
      "price": 299.99,
      "stock_quantity": 15,
      "image_url": "/images/monitor-gamer-27/monitor-gamer-27_01.jpeg",
      "image_folder": "images/monitor-gamer-27",
      "category_id": 1,
      "category_name": "Monitores",
      "power": "65W",
      "sku": "MGM27-001",
      "is_active": true
    }
  ],
  "meta": {
    "total": 35,
    "page": 1,
    "limit": 2,
    "pages": 18
  }
}
```

**Formato de Respuesta Confirmado:**

- Los productos incluyen los campos: `id`, `name`, `description`, `short_description`, `slug`, `price`, `stock_quantity`, `image_url`, `image_folder`, `category_id`, `category_name`, `power`, `sku`, `is_active`
- La paginación se incluye en el objeto `meta` con: `total`, `page`, `limit`, `pages`
- Solo se muestran productos activos (`is_active: true`)
- Las URLs de imágenes son rutas relativas (ej: `/images/producto-x/producto-x_01.jpeg`)
- El campo `image_folder` contiene el path completo de la carpeta (ej: `images/producto-x`)
- **Los campos con valor `null` no aparecen en la respuesta** para mantenerla limpia
  "slug": "monitor-gamer-27",
  "stock": 15,
  "imagen_url": "/images/monitor-gamer-27.jpg"
  }
  ],
  "meta": {
  "page": 1,
  "limit": 10,
  "total": 50,
  "pages": 5
  }
  }

````

---

### Obtener Producto por ID

**GET** `/products/{id}`

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "id": 172,
    "name": "Monitor Gamer 27\"",
    "description": "Monitor gaming de alta calidad con 144Hz y resolución 1440p",
    "short_description": "Monitor gaming de alta calidad con 144Hz y resolución 1440p. Perfecto para gaming competitivo...",
    "slug": "monitor-gamer-27",
    "price": 299.99,
    "stock_quantity": 15,
    "image_url": "/images/monitor-gamer-27/monitor-gamer-27_01.jpeg",
    "image_folder": "images/monitor-gamer-27",
    "category_id": 1,
    "category_name": "Monitores",
    "power": "65W",
    "sku": "MGM27-001",
    "is_active": true,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
}
````

**Errores Comunes:**

- `404` - PRODUCT_NOT_FOUND: Producto no encontrado

**Notas:**

- Los campos con valor `null` no aparecen en la respuesta para mantenerla limpia
- La respuesta incluye solo los campos que tienen valores válidos
- Los campos opcionales como `power`, `sku`, `image_url`, etc. solo aparecen si tienen datos

---

### Obtener Categorías

**GET** `/products/categories`

**Respuesta:**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Monitores",
      "slug": "monitores",
      "description": "Monitores gaming y profesionales"
    }
  ]
}
```

---

### Crear Producto (Admin)

**POST** `/products`  
🔒 **Requiere autenticación de admin**

**Headers:**

```
Authorization: Bearer {admin_token}
Content-Type: application/json
```

**Body:**

```json
{
  "name": "Monitor Gamer 27\"",
  "description": "Monitor gaming de alta calidad",
  "price": 299.99,
  "stock_quantity": 10,
  "sku": "MON-27-001",
  "category_id": 1
}
```

**Ejemplo de Prueba Exitoso:**

```json
{
  "name": "Producto Test CRUD",
  "description": "Producto para pruebas de CRUD completo",
  "price": 149.99,
  "stock_quantity": 25
}
```

**Respuesta:**

```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": 206,
    "name": "Producto Test CRUD",
    "slug": "producto-test-crud",
    "description": "Producto para pruebas de CRUD completo",
    "short_description": "Producto para pruebas de CRUD completo",
    "price": 149.99,
    "stock": 25,
    "sku": null,
    "category_id": null,
    "imagen_url": null,
    "activo": true,
    "created_at": "2025-01-24T10:00:00Z",
    "updated_at": "2025-01-24T10:00:00Z"
  }
}
```

**Errores Comunes:**

- `401` - UNAUTHORIZED: Token de admin requerido
- `403` - FORBIDDEN: Usuario no es administrador
- `400` - VALIDATION_ERROR: Datos requeridos faltantes

---

### Actualizar Producto (Admin)

**PUT** `/products/{id}`  
🔒 **Requiere autenticación de admin**

**Headers:**

```
Authorization: Bearer {admin_token}
Content-Type: application/json
```

**Body:** (Todos los campos son opcionales)

```json
{
  "name": "Monitor Gamer 27\" Pro",
  "description": "Monitor gaming de alta calidad mejorado",
  "price": 349.99,
  "stock_quantity": 15,
  "sku": "MON-27-002",
  "category_id": 1
}
```

**Ejemplo de Prueba Exitoso (ID: 206):**

```json
{
  "name": "Producto Test CRUD - Actualizado",
  "price": 199.99,
  "stock_quantity": 50
}
```

**Respuesta:**

```json
{
  "success": true,
  "message": "Product updated successfully",
  "data": {
    "id": 206,
    "name": "Producto Test CRUD - Actualizado",
    "slug": "producto-test-crud-actualizado",
    "description": "Producto para pruebas de CRUD completo",
    "short_description": "Producto para pruebas de CRUD completo",
    "price": 199.99,
    "stock": 50,
    "sku": null,
    "category_id": null,
    "imagen_url": null,
    "activo": true,
    "created_at": "2025-01-24T10:00:00Z",
    "updated_at": "2025-01-24T10:30:00Z"
  }
}
```

**Errores Comunes:**

- `401` - UNAUTHORIZED: Token de admin requerido
- `403` - FORBIDDEN: Usuario no es administrador
- `404` - PRODUCT_NOT_FOUND: Producto no encontrado
  "data": {
  "id": 173,
  "name": "Monitor Gamer 27\" Pro",
  "slug": "monitor-gamer-27-pro",
  "description": "Monitor gaming de alta calidad mejorado",
  "price": 349.99,
  "stock_quantity": 15,
  "sku": "MON-27-002",
  "category_id": 1,
  "updated_at": "2025-01-24T11:00:00Z"
  }
  }

```

---

### Eliminar Producto (Admin)

**DELETE** `/products/{id}`
🔒 **Requiere autenticación de admin**

**Headers:**
```

Authorization: Bearer {admin_token}

````

**Nota:** Esta operación realiza un "soft delete" - el producto se marca como inactivo (`activo: false`) pero no se elimina físicamente de la base de datos.

**Ejemplo de Prueba Exitoso (ID: 206):**

**Respuesta:**

```json
{
  "success": true,
  "message": "Product deleted successfully"
}
````

**Verificación:** Después del soft delete, el producto seguirá existiendo en la base de datos pero con `activo: false`, por lo que no aparecerá en las consultas públicas de productos.

**Errores Comunes:**

- `401` - UNAUTHORIZED: Token de admin requerido
- `403` - FORBIDDEN: Usuario no es administrador
- `404` - PRODUCT_NOT_FOUND: Producto no encontrado

---

## 3. GESTIÓN DE CATEGORÍAS (ADMIN)

### Listar Categorías

**GET** `/categories`

**Parámetros de Query:**

- `page` (opcional): Página (por defecto: 1)
- `limit` (opcional): Límite por página (por defecto: 50)
- `search` (opcional): Buscar en nombre y descripción
- `parent_id` (opcional): Filtrar por categoría padre

**Respuesta:**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Luminarias Solares",
      "slug": "luminarias-solares",
      "description": "Luminarias LED Solares",
      "created_at": "2025-05-27T23:04:50.046671+00:00",
      "updated_at": "2025-05-27T23:04:50.046671+00:00"
    }
  ],
  "meta": {
    "total": 8,
    "page": 1,
    "limit": 50,
    "pages": 1
  }
}
```

---

### Obtener Categoría por ID

**GET** `/categories/:id`

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Luminarias Solares",
    "slug": "luminarias-solares",
    "description": "Luminarias LED Solares",
    "created_at": "2025-05-27T23:04:50.046671+00:00",
    "updated_at": "2025-05-27T23:04:50.046671+00:00"
  }
}
```

**Errores Comunes:**

- `404` - NOT_FOUND: Categoría no encontrada

---

### Crear Categoría (Admin)

**POST** `/categories`  
🔒 **Requiere autenticación de administrador**

**Cuerpo de la petición:**

```json
{
  "name": "Nueva Categoría",
  "description": "Descripción de la categoría",
  "parent_id": null
}
```

**Respuesta:**

```json
{
  "success": true,
  "message": "Category created successfully",
  "data": {
    "id": 9,
    "name": "Nueva Categoría",
    "slug": "nueva-categoria",
    "description": "Descripción de la categoría",
    "created_at": null,
    "updated_at": null
  }
}
```

**Errores Comunes:**

- `400` - VALIDATION_ERROR: Datos de entrada inválidos
- `401` - UNAUTHORIZED: Token de acceso requerido
- `403` - FORBIDDEN: Se requiere acceso de administrador
- `409` - CONFLICT: Ya existe una categoría con ese nombre

---

### Actualizar Categoría (Admin)

**PUT** `/categories/:id`  
🔒 **Requiere autenticación de administrador**

**Cuerpo de la petición:**

```json
{
  "name": "Categoría Actualizada",
  "description": "Nueva descripción",
  "parent_id": null
}
```

**Respuesta:**

```json
{
  "success": true,
  "message": "Category updated successfully",
  "data": {
    "id": 9,
    "name": "Categoría Actualizada",
    "slug": "categoria-actualizada",
    "description": "Nueva descripción",
    "created_at": null,
    "updated_at": "2025-06-05T23:41:12.779+00:00"
  }
}
```

**Errores Comunes:**

- `400` - VALIDATION_ERROR: Datos de entrada inválidos
- `401` - UNAUTHORIZED: Token de acceso requerido
- `403` - FORBIDDEN: Se requiere acceso de administrador
- `404` - NOT_FOUND: Categoría no encontrada
- `409` - CONFLICT: Ya existe una categoría con ese nombre

---

### Eliminar Categoría (Admin)

**DELETE** `/categories/:id`  
🔒 **Requiere autenticación de administrador**

**Respuesta:**

```json
{
  "success": true,
  "message": "Category deleted successfully",
  "data": {
    "id": 9,
    "name": "Categoría Eliminada"
  }
}
```

**Errores Comunes:**

- `400` - CATEGORY_IN_USE: No se puede eliminar una categoría que tiene productos asociados
- `401` - UNAUTHORIZED: Token de acceso requerido
- `403` - FORBIDDEN: Se requiere acceso de administrador
- `404` - NOT_FOUND: Categoría no encontrada

---

## 4. CARRITO

### Obtener Carrito

**GET** `/cart`  
🔒 **Requiere autenticación**

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "cart": {
      "id": 1,
      "user_id": 1,
      "created_at": "2025-01-24T10:00:00Z",
      "updated_at": "2025-01-24T10:30:00Z"
    },
    "items": [
      {
        "id": 1,
        "cart_id": 1,
        "product_id": 172,
        "quantity": 2,
        "product": {
          "id": 172,
          "name": "Monitor Gamer 27\"",
          "price": 299.99,
          "image_url": "/images/monitor-gamer-27/monitor-gamer-27_01.jpeg"
        },
        "subtotal": 599.98
      }
    ],
    "total": 599.98,
    "item_count": 2
  }
}
```

---

### Agregar al Carrito

**POST** `/cart/items`  
🔒 **Requiere autenticación**

**Body:**

```json
{
  "product_id": 172,
  "quantity": 2
}
```

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "cart_item": {
      "id": 1,
      "cart_id": 1,
      "product_id": 172,
      "quantity": 2,
      "created_at": "2025-01-24T10:30:00Z"
    }
  },
  "message": "Product added to cart successfully"
}
```

**Errores Comunes:**

- `400` - INSUFFICIENT_STOCK: Stock insuficiente
- `404` - PRODUCT_NOT_FOUND: Producto no encontrado

---

### Actualizar Cantidad

**PUT** `/cart/items/{id}`  
🔒 **Requiere autenticación**

**Body:**

```json
{
  "quantity": 3
}
```

---

### Eliminar del Carrito

**DELETE** `/cart/items/{id}`  
🔒 **Requiere autenticación**

---

### Vaciar Carrito

**DELETE** `/cart`  
🔒 **Requiere autenticación**

---

## 5. DIRECCIONES

### Listar Direcciones

**GET** `/addresses`  
🔒 **Requiere autenticación**

**Respuesta:**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "user_id": 1,
      "name": "Casa",
      "address_line1": "Av. Corrientes 1234",
      "address_line2": "Piso 5, Depto B",
      "city": "Buenos Aires",
      "state": "CABA",
      "postal_code": "1043",
      "country": "Argentina",
      "phone": "+5491123456789",
      "special_instructions": "Portero eléctrico",
      "is_default": true,
      "created_at": "2025-01-24T10:00:00Z",
      "updated_at": "2025-01-24T10:00:00Z"
    }
  ],
  "meta": {
    "total": 1
  }
}
```

---

### Crear Dirección

**POST** `/addresses`  
🔒 **Requiere autenticación**

**Body:**

```json
{
  "name": "Casa", // opcional
  "address_line1": "Av. Corrientes 1234",
  "address_line2": "Piso 5, Depto B", // opcional
  "city": "Buenos Aires",
  "state": "CABA",
  "postal_code": "1043",
  "country": "Argentina",
  "phone": "+5491123456789", // opcional
  "special_instructions": "Portero eléctrico", // opcional
  "is_default": false // opcional
}
```

---

### Obtener Dirección por ID

**GET** `/addresses/{id}`  
🔒 **Requiere autenticación**

---

### Actualizar Dirección

**PUT** `/addresses/{id}`  
🔒 **Requiere autenticación**

**Body:** Mismos campos que crear dirección, todos opcionales

---

### Eliminar Dirección

**DELETE** `/addresses/{id}`  
🔒 **Requiere autenticación**

---

## 6. ÓRDENES

### Listar Órdenes

**GET** `/orders`  
🔒 **Requiere autenticación**

**Respuesta:**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "user_id": 1,
      "status": "pending",
      "total_amount": 599.98,
      "shipping_address": {
        "id": 1,
        "name": "Casa",
        "address_line1": "Av. Corrientes 1234",
        "city": "Buenos Aires",
        "state": "CABA",
        "postal_code": "1043",
        "country": "Argentina"
      },
      "items": [
        {
          "id": 1,
          "product_id": 172,
          "quantity": 2,
          "price_at_time": 299.99,
          "product_name": "Monitor Gamer 27\""
        }
      ],
      "created_at": "2025-01-24T10:00:00Z",
      "updated_at": "2025-01-24T10:00:00Z"
    }
  ]
}
```

---

### Crear Orden

**POST** `/orders`  
🔒 **Requiere autenticación**

**Body:**

```json
{
  "shipping_address_id": 1,
  "billing_address_id": 1, // opcional, por defecto usa shipping_address_id
  "notes": "Entregar por la mañana" // opcional
}
```

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "order": {
      "id": 1,
      "user_id": 1,
      "status": "pending",
      "total_amount": 599.98,
      "shipping_address_id": 1,
      "billing_address_id": 1,
      "notes": "Entregar por la mañana",
      "created_at": "2025-01-24T10:00:00Z"
    }
  },
  "message": "Order created successfully"
}
```

**Errores Comunes:**

- `400` - EMPTY_CART: Carrito vacío
- `400` - INSUFFICIENT_STOCK: Stock insuficiente para algún producto
- `404` - ADDRESS_NOT_FOUND: Dirección no encontrada

---

### Obtener Orden por ID

**GET** `/orders/{id}`  
🔒 **Requiere autenticación**

---

### Cancelar Orden

**PUT** `/orders/{id}/cancel`  
🔒 **Requiere autenticación**

**Nota:** Solo se pueden cancelar órdenes en estado 'pending' o 'confirmed'

---

## 7. PAGOS

### Crear Intención de Pago

**POST** `/payments/create-payment-intent`  
🔒 **Requiere autenticación**

**Body:**

```json
{
  "order_id": 1
}
```

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "preference_id": "123456789",
    "init_point": "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=123456789",
    "payment_id": 1,
    "amount": 599.98
  },
  "message": "Payment preference created successfully"
}
```

**🛍️ Visualización en MercadoPago:**

Los productos se muestran individualmente en MercadoPago para máxima transparencia:

```
Items mostrados en el checkout:
- Panel Solar 400W X1 - $72,500.00
- Panel Solar 400W X2 - $72,500.00
- Inversor Solar 1000W X1 - $25,000.00
- Envío: GRATUITO - $0.00

TOTAL: $170,000.00
```

**Reglas de Visualización:**

- **Productos**: Cada unidad aparece como línea separada con formato `Nombre X1`, `Nombre X2`, etc.
- **Envío Gratis**: Se muestra como "Envío: GRATUITO" con valor $0.00
- **Envío con Costo**: Se muestra como "Envío: $5,000.00" con el costo real
- **Transparencia Total**: El usuario ve exactamente qué está pagando

**Errores Comunes:**

- `404` - ORDER_NOT_FOUND: Orden no encontrada
- `400` - INVALID_ORDER_STATE: Orden no está en estado válido para pago
- `403` - PERMISSION_DENIED: No tienes permiso para pagar esta orden

---

### Obtener Estado de Pago

**GET** `/payments/orders/{order_id}`  
🔒 **Requiere autenticación**

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "order_id": 1,
    "payment": {
      "id": 1,
      "amount": 599.98,
      "status": "completed",
      "provider": "mercadopago",
      "external_id": "123456789",
      "payment_method": "credit_card",
      "created_at": "2025-01-24T10:00:00Z",
      "updated_at": "2025-01-24T10:05:00Z",
      "payment_data": {
        "status": "approved",
        "status_detail": "accredited",
        "payment_method_id": "visa"
      }
    }
  }
}
```

---

### Verificar Estado Manualmente

**POST** `/payments/orders/{order_id}/check-status`  
🔒 **Requiere autenticación**

Consulta directamente con MercadoPago y actualiza el estado local si es necesario.

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "order_id": 1,
    "previous_status": "pending",
    "current_status": "completed",
    "payment_data": {
      "status": "approved",
      "status_detail": "accredited",
      "payment_method_id": "visa",
      "payment_type_id": "credit_card"
    }
  },
  "message": "Payment status updated successfully"
}
```

---

### Listar Pagos del Usuario

**GET** `/payments`  
🔒 **Requiere autenticación**

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "payments": [
      {
        "id": 1,
        "order_id": 1,
        "amount": 599.98,
        "status": "completed",
        "provider": "mercadopago",
        "external_id": "123456789",
        "payment_method": "credit_card",
        "created_at": "2025-01-24T10:00:00Z",
        "updated_at": "2025-01-24T10:05:00Z",
        "order_status": "confirmed"
      }
    ]
  }
}
```

---

### Solicitar Reembolso

**POST** `/payments/{payment_id}/refund`  
🔒 **Requiere autenticación**

**Body:**

```json
{
  "amount": 299.99, // opcional, por defecto reembolso completo
  "reason": "requested_by_customer" // opcional: "duplicate", "fraudulent", "requested_by_customer"
}
```

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "payment_id": 1
  },
  "message": "Payment refunded successfully"
}
```

---

### Webhook de MercadoPago

**POST** `/payments/webhook`

**⚠️ Uso interno:** Este endpoint es llamado automáticamente por MercadoPago para notificar cambios en el estado de los pagos. No está destinado para uso directo del frontend.

---

### Test de Webhook

**GET/POST** `/payments/webhook/test`

Endpoint para testing del webhook en entorno de desarrollo.

---

## Estados de Órdenes

- `pending`: Orden creada, esperando pago
- `confirmed`: Pago confirmado
- `processing`: Orden en preparación
- `shipped`: Orden enviada
- `delivered`: Orden entregada
- `cancelled`: Orden cancelada
- `refunded`: Orden reembolsada

## Estados de Pagos

- `pending`: Pago pendiente
- `processing`: Pago en proceso
- `completed`: Pago completado
- `failed`: Pago fallido
- `cancelled`: Pago cancelado
- `refunded`: Pago reembolsado

## Códigos de Error Comunes

### Autenticación y Autorización

- `AUTH_REQUIRED` (401): Token JWT requerido
- `INVALID_TOKEN` (401): Token inválido o expirado
- `PERMISSION_DENIED` (403): Sin permisos para la acción
- `ADMIN_REQUIRED` (403): Se requieren permisos de administrador

### Validación

- `VALIDATION_ERROR` (400): Error en validación de datos
- `PARAM_VALIDATION_ERROR` (400): Error en parámetros de URL
- `QUERY_VALIDATION_ERROR` (400): Error en parámetros de query

### Recursos

- `PRODUCT_NOT_FOUND` (404): Producto no encontrado
- `ORDER_NOT_FOUND` (404): Orden no encontrada
- `PAYMENT_NOT_FOUND` (404): Pago no encontrado
- `ADDRESS_NOT_FOUND` (404): Dirección no encontrada
- `USER_NOT_FOUND` (404): Usuario no encontrado

### Negocio

- `INSUFFICIENT_STOCK` (400): Stock insuficiente
- `EMPTY_CART` (400): Carrito vacío
- `INVALID_ORDER_STATE` (400): Estado de orden inválido
- `INVALID_PAYMENT_STATE` (400): Estado de pago inválido
- `EMAIL_EXISTS` (400): Email ya registrado
- `INVALID_CREDENTIALS` (401): Credenciales inválidas

### Pagos

- `PAYMENT_FAILED` (400): Pago fallido
- `MP_SERVICE_ERROR` (500): Error en servicio de MercadoPago
- `PAYMENT_REF_MISSING` (400): Referencia de pago faltante

### Sistema

- `DB_ERROR` (500): Error de base de datos
- `INTERNAL_ERROR` (500): Error interno del servidor

---

## 10. PRUEBAS CRUD ADMINISTRATIVO

### Flujo Completo de Prueba

Esta sección documenta el flujo completo de pruebas CRUD para administradores que ha sido exitosamente validado:

#### 1. Autenticación de Administrador

```bash
POST /auth/login
Content-Type: application/json

{
  "email": "admin@cezeta.com",
  "password": "admin123"
}
```

**Resultado:** Token JWT válido para user_id: 5 con permisos de administrador.

#### 2. Crear Producto (CREATE)

```bash
POST /products
Authorization: Bearer {admin_token}
Content-Type: application/json

{
  "name": "Producto Test CRUD",
  "description": "Producto para pruebas de CRUD completo",
  "price": 149.99,
  "stock_quantity": 25
}
```

**Resultado:** Producto creado exitosamente con ID 206.

#### 3. Leer Producto (READ)

```bash
GET /products/206
Authorization: Bearer {admin_token}
```

**Resultado:** Producto recuperado exitosamente con todos los datos.

#### 4. Actualizar Producto (UPDATE)

```bash
PUT /products/206
Authorization: Bearer {admin_token}
Content-Type: application/json

{
  "name": "Producto Test CRUD - Actualizado",
  "price": 199.99,
  "stock_quantity": 50
}
```

**Resultado:** Producto actualizado exitosamente.

#### 5. Eliminar Producto (DELETE)

```bash
DELETE /products/206
Authorization: Bearer {admin_token}
```

**Resultado:** Soft delete exitoso (producto marcado como `activo: false`).

### Casos de Uso Probados

✅ **Login de administrador:** Credenciales válidas confirmadas  
✅ **Autorización:** Token JWT funcional para endpoints admin  
✅ **Creación:** Nuevos productos se crean correctamente  
✅ **Lectura:** Productos individuales se recuperan por ID  
✅ **Actualización:** Campos de productos se modifican exitosamente  
✅ **Eliminación:** Soft delete funciona correctamente  
✅ **Validación:** Productos eliminados no aparecen en listados públicos

### Estado de Pruebas

- **Entorno:** Desarrollo local (localhost:3000)
- **Base de datos:** PostgreSQL funcional
- **Autenticación:** JWT tokens válidos
- **CRUD completo:** Todas las operaciones funcionan correctamente

---

## Notas Importantes

1. **Rate Limiting:** Se recomienda implementar rate limiting en producción
2. **CORS:** Asegúrate de configurar CORS correctamente para tu dominio frontend
3. **HTTPS:** Usar HTTPS en producción para proteger tokens JWT
4. **Webhooks:** Los webhooks de MercadoPago deben ser accesibles públicamente
5. **Testing:** Usar las tarjetas de prueba de MercadoPago en desarrollo
6. **Logs:** Todos los webhooks se registran en archivos de log para debugging
7. **Transacciones:** Las operaciones críticas usan transacciones de base de datos
8. **Documentación Actualizada:** Los endpoints de administrador han sido completamente probados y documentados con ejemplos reales
9. **Credenciales de Prueba:** Se han proporcionado credenciales de administrador válidas para testing (`admin@cezeta.com` / `admin123`)

---

## Actualizaciones Recientes

### Enero 2025 - Validación Completa de Endpoints Administrativos

- ✅ **Pruebas CRUD Completas:** Todos los endpoints de administrador han sido probados exitosamente
- ✅ **Credenciales Validadas:** Se confirmaron las credenciales de administrador funcionales
- ✅ **Ejemplos Reales:** Se agregaron ejemplos de requests/responses basados en pruebas exitosas
- ✅ **Documentación Específica:** Se creó guía dedicada para pruebas de administrador
- ✅ **Formato de Respuesta:** Se actualizó la documentación con el formato real de respuestas de la API

**Credenciales de Administrador Confirmadas:**

- Email: `admin@cezeta.com`
- Password: `admin123`
- User ID: `5`
- Permisos: Administrador completo

**Endpoints Probados y Funcionales:**

- `POST /auth/login` - Login de administrador
- `POST /products` - Crear producto
- `GET /products/{id}` - Leer producto
- `PUT /products/{id}` - Actualizar producto
- `DELETE /products/{id}` - Eliminar producto (soft delete)
- `GET /products` - Listar productos (formato confirmado)

8. **Timeout:** Los webhooks tienen timeout de 15 segundos para evitar bloqueos

---

**Última actualización:** Junio 2025  
**Base URL Producción:** `https://api.cezetasolar.com/api`  
**Estado:** Documentación actualizada y validada
`````
