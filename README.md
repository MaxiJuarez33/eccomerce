# E-commerce Backend API Template

API REST construida con Node.js, Express.js, TypeScript y Supabase.

## 📖 Documentación

**[Ver Documentación Completa de la API](docs/api/README.md)**
**[Guía de Testing Administrativo](docs/api/ADMIN_TESTING_GUIDE.md)**
**[Reporte de Optimización](docs/OPTIMIZATION_REPORT.md)**

La documentación incluye:

- Descripción detallada de todos los endpoints
- Formatos JSON para peticiones y respuestas
- Códigos de error y su manejo
- Guías de testing CRUD completo
- Guías específicas para integraciones como MercadoPago
- Reporte de optimización de dependencias

## 🚀 Características

- **TypeScript** - Tipado estático y desarrollo robusto
- **Supabase** - Base de datos PostgreSQL gestionada
- **JWT** - Autenticación y autorización segura
- **MercadoPago** - Procesamiento de pagos integrado
- **Class-validator** - Validación de datos con decoradores
- **Rate limiting** - Protección contra abuso de API
- **CORS** - Configurado para frontend
- **Error handling** - Manejo centralizado de errores
- **Helmet** - Seguridad HTTP mejorada
- **Morgan** - Logging de requests HTTP

## 📋 Prerrequisitos

- Node.js >= 18
- npm o yarn
- Cuenta de Supabase (base de datos)
- Cuenta de MercadoPago (para pagos)
- Variables de entorno configuradas (.env)

## 📂 Estructura del Proyecto

```
├── database/          # Scripts de base de datos
├── dist/              # Código compilado
├── docs/              # Documentación
├── logs/              # Logs generales
├── logs-webhook/      # Logs específicos de webhooks
├── src/               # Código fuente
│   ├── config/        # Configuración de la aplicación
│   ├── controllers/   # Controladores de la API
│   ├── middleware/    # Middlewares de Express
│   ├── routes/        # Rutas de la API
│   └── types/         # Tipos de TypeScript
└── tests/             # Scripts de prueba
```

## ⚡ Instalación Rápida

```bash
# Clonar el repositorio
git clone
cd ecommerce-backend

# Instalar dependencias
npm install

# Configurar variables de entorno
cp docs/.env.example.mercadopago .env

# Crear base de datos
createdb ecommerce_dev

# Aplicar esquema de base de datos
psql ecommerce_dev < database/schema.sql

## ⚙️ Configuración

La aplicación utiliza varios archivos de configuración en el directorio `src/config/`:

- **database.ts** - Conexión a PostgreSQL
- **jwt.ts** - Configuración de autenticación JWT
- **mercadopago.ts** - Integración con pasarela de pagos

Consulta el archivo `src/config/README.md` para más detalles sobre la configuración.

# Ejecutar migraciones (cuando estén disponibles)
npm run db:migrate

# Ejecutar seeders (opcional)
npm run db:seed

# Iniciar en modo desarrollo
npm run dev

# Ejecutar pruebas
npm test
```

## ✅ Pruebas

El proyecto utiliza Jest para pruebas unitarias y de integración. Las pruebas se ejecutan automáticamente antes de cada build para garantizar la calidad del código.

### Ejecutar pruebas

```bash
# Ejecutar todas las pruebas
npm test

# Ejecutar pruebas en modo watch (durante desarrollo)
npm run test:watch

# Ejecutar pruebas con reporte de cobertura
npm run test:coverage

# Configurar base de datos de pruebas y ejecutar pruebas (CI/CD)
npm run test:ci
```

### Estructura de pruebas

- `tests/*.test.ts` - Archivos de pruebas unitarias y de integración
- `tests/setup.ts` - Configuración global para pruebas
- `tests/utils.ts` - Utilidades compartidas para pruebas
- `tests/setup-test-db.ts` - Script para configurar base de datos de pruebas

Ver [tests/README.md](tests/README.md) para más información sobre las pruebas.

## 🔧 Configuración

### Variables de Entorno

Edita el archivo `.env` con tus configuraciones:

```env
# Base de datos
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ecommerce_dev
DB_USER=postgres
DB_PASSWORD=tu_password

# JWT
JWT_SECRET=tu_jwt_secret_muy_seguro
JWT_EXPIRE=7d

# Servidor
PORT=3000
NODE_ENV=development

# MercadoPago
MERCADOPAGO_ACCESS_TOKEN=TEST-0000000000000000-000000-00000000000000000000000000000000-000000000
MERCADOPAGO_PUBLIC_KEY=TEST-00000000-0000-0000-0000-000000000000

# Frontend
FRONTEND_URL=http://localhost:4321
BACKEND_URL=http://localhost:3000
```

### Base de Datos

Ejecuta el esquema SQL para crear las tablas:

```bash
psql ecommerce_dev < database/schema.sql
```

## 🏃‍♂️ Ejecución

```bash
# Desarrollo (con hot reload)
npm run dev

# Producción
npm run build
npm start

# Testing (cuando esté implementado)
npm test
```

El servidor estará disponible en `http://localhost:3000`

## 📚 API Documentation

### Base URL

```
http://localhost:3000/api
```

### Respuestas API

Todas las respuestas siguen este formato:

**Éxito:**

```json
{
  "success": true,
  "data": { ... },
  "message": "Mensaje descriptivo",
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "pages": 10
  }
}
```

**Error:**

```json
{
  "success": false,
  "error": {
    "message": "Descripción del error",
    "code": "ERROR_CODE",
    "details": { ... }
  }
}
```

## 🔐 Autenticación

### Registrar Usuario

```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "usuario@ejemplo.com",
  "password": "password123",
  "first_name": "Juan",
  "last_name": "Pérez",
  "phone": "+1234567890"
}
```

### Iniciar Sesión

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "usuario@ejemplo.com",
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
      "email": "usuario@ejemplo.com",
      "first_name": "Juan",
      "last_name": "Pérez",
      "is_admin": false
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Obtener Perfil

```http
GET /api/auth/me
Authorization: Bearer your_jwt_token
```

### Actualizar Perfil

```http
PUT /api/auth/me
Authorization: Bearer your_jwt_token
Content-Type: application/json

{
  "first_name": "Juan Carlos",
  "last_name": "Pérez García",
  "phone": "+1234567890"
}
```

## 🛍️ Productos

### Listar Productos

```http
GET /api/products?page=1&limit=10&search=laptop&category=1&minPrice=100&maxPrice=1000&sort=price&order=asc
```

**Parámetros de consulta:**

- `page` (opcional): Número de página (default: 1)
- `limit` (opcional): Productos por página (default: 10, max: 100)
- `search` (opcional): Búsqueda por nombre o descripción
- `category` (opcional): ID de categoría
- `minPrice` (opcional): Precio mínimo
- `maxPrice` (opcional): Precio máximo
- `sort` (opcional): Campo de ordenamiento (name, price, created_at)
- `order` (opcional): Orden (asc, desc)

### Obtener Producto por ID

```http
GET /api/products/:id
```

### Crear Producto (Admin)

```http
POST /api/products
Authorization: Bearer admin_jwt_token
Content-Type: application/json

{
  "name": "Laptop Gaming",
  "description": "Laptop para gaming de alto rendimiento",
  "price": 1299.99,
  "stock_quantity": 10,
  "sku": "LAP-001",
  "category_id": 1,
  "is_active": true
}
```

### Actualizar Producto (Admin)

```http
PUT /api/products/:id
Authorization: Bearer admin_jwt_token
Content-Type: application/json

{
  "name": "Laptop Gaming Pro",
  "price": 1399.99,
  "stock_quantity": 15
}
```

### Eliminar Producto (Admin)

```http
DELETE /api/products/:id
Authorization: Bearer admin_jwt_token
```

## 🛒 Carrito de Compras

### Ver Carrito

```http
GET /api/cart
Authorization: Bearer user_jwt_token
```

### Añadir al Carrito

```http
POST /api/cart/items
Authorization: Bearer user_jwt_token
Content-Type: application/json

{
  "product_id": 1,
  "quantity": 2
}
```

### Actualizar Cantidad

```http
PUT /api/cart/items/:id
Authorization: Bearer user_jwt_token
Content-Type: application/json

{
  "quantity": 3
}
```

### Eliminar del Carrito

```http
DELETE /api/cart/items/:id
Authorization: Bearer user_jwt_token
```

### Vaciar Carrito

```http
DELETE /api/cart
Authorization: Bearer user_jwt_token
```

## 📍 Direcciones

### Listar Direcciones

```http
GET /api/addresses
Authorization: Bearer user_jwt_token
```

### Crear Dirección

```http
POST /api/addresses
Authorization: Bearer user_jwt_token
Content-Type: application/json

{
  "name": "Casa",
  "address_line1": "Av. Siempreviva 742",
  "address_line2": "Depto 4B",
  "city": "Springfield",
  "state": "Springfield",
  "postal_code": "12345",
  "country": "Argentina",
  "phone": "+1234567890",
  "special_instructions": "Timbre roto, golpear la puerta",
  "is_default": true
}
```

### Actualizar Dirección

```http
PUT /api/addresses/:id
Authorization: Bearer user_jwt_token
Content-Type: application/json

{
  "name": "Oficina",
  "phone": "+0987654321",
  "is_default": false
}
```

### Eliminar Dirección

```http
DELETE /api/addresses/:id
Authorization: Bearer user_jwt_token
```

## 📦 Pedidos

### Listar Pedidos

```http
GET /api/orders
Authorization: Bearer user_jwt_token
```

### Crear Pedido

```http
POST /api/orders
Authorization: Bearer user_jwt_token
Content-Type: application/json

{
  "shipping_address_id": 1,
  "billing_address_id": 1,
  "payment_method": "mercadopago",
  "notes": "Entregar en horario de oficina"
}
```

### Obtener Pedido por ID

```http
GET /api/orders/:id
Authorization: Bearer user_jwt_token
```

### Cancelar Pedido

```http
PUT /api/orders/:id/cancel
Authorization: Bearer user_jwt_token
```

## 💳 Pagos

### Crear Payment Intent

```http
POST /api/payments/create-payment-intent
Authorization: Bearer user_jwt_token
Content-Type: application/json

{
  "order_id": 1
}
```

### Webhook de MercadoPago

```http
POST /api/payments/webhook
MercadoPago-Signature: webhook_signature
Content-Type: application/json

// MercadoPago webhook payload
```

## 💳 Sistema de Pagos

### Integración con MercadoPago

La API cuenta con una integración completa y optimizada con MercadoPago, diseñada para máxima transparencia y mejor experiencia de usuario.

#### 🎯 Características Principales

- **Checkout Transparente**: Cada producto se muestra individualmente
- **Envío Siempre Visible**: Aparece como ítem separado (gratis o con costo)
- **Formato Claro**: Productos con nomenclatura `Producto X1`, `Producto X2`, etc.
- **Validación de Totales**: Verificación automática de coincidencia de montos

#### 🛍️ Ejemplo de Visualización en MercadoPago

```
Items mostrados en el checkout:
- Panel Solar 400W X1 - $72,500.00
- Panel Solar 400W X2 - $72,500.00
- Inversor Solar 1000W X1 - $25,000.00
- Envío: GRATUITO - $0.00

TOTAL: $170,000.00
```

#### 📋 Endpoints de Pago

| Endpoint                          | Método | Descripción               |
| --------------------------------- | ------ | ------------------------- |
| `/payments/create-payment-intent` | POST   | Crear preferencia de pago |
| `/payments/orders/{order_id}`     | GET    | Estado de pago por orden  |
| `/payments/webhook`               | POST   | Webhook MercadoPago       |

**Estados de pago**: `pending`, `approved`, `rejected`, `cancelled`, `refunded`

#### 🔧 Configuración Requerida

```env
MERCADOPAGO_ACCESS_TOKEN=TEST-0000000000000000-000000-00000000000000000000000000000000-000000000
MERCADOPAGO_PUBLIC_KEY=TEST-00000000-0000-0000-0000-000000000000
```

**📖 [Ver documentación completa de pagos](docs/v2/mercadopago-ux.md)**

## ⚙️ Configuración

La configuración de la aplicación se realiza principalmente a través de variables de entorno. Asegúrate de tener un archivo `.env` configurado correctamente. Aquí hay un ejemplo de las variables más importantes:

```env
# Base de datos
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ecommerce_dev
DB_USER=postgres
DB_PASSWORD=tu_password

# JWT
JWT_SECRET=tu_jwt_secret_muy_seguro
JWT_EXPIRE=7d

# Servidor
PORT=3000
NODE_ENV=development

# MercadoPago
MERCADOPAGO_ACCESS_TOKEN=TEST-0000000000000000-000000-00000000000000000000000000000000-000000000
MERCADOPAGO_PUBLIC_KEY=TEST-00000000-0000-0000-0000-000000000000

# Frontend
FRONTEND_URL=http://localhost:4321
BACKEND_URL=http://localhost:3000
```

Asegúrate de cambiar los valores de ejemplo por los de tu propia configuración, especialmente las credenciales de la base de datos y las claves de MercadoPago.

## 📁 Estructura del Proyecto

```
src/
├── app.ts                    # Configuración de Express
├── server.ts                 # Punto de entrada
├── config/
│   ├── database.ts          # Configuración de PostgreSQL
│   ├── jwt.ts               # Configuración de JWT
│   └── mercadopago.ts       # Configuración de MercadoPago
├── controllers/
│   ├── auth.controller.ts   # Lógica de autenticación
│   ├── product.controller.ts# Lógica de productos
│   ├── cart.controller.ts   # Lógica de carrito
│   ├── address.controller.ts# Lógica de direcciones
│   ├── order.controller.ts  # Lógica de pedidos
│   └── payment.controller.ts# Lógica de pagos
├── dto/
│   ├── auth.dto.ts          # Validaciones de auth
│   ├── product.dto.ts       # Validaciones de productos
│   ├── cart.dto.ts          # Validaciones de carrito
│   └── address.dto.ts       # Validaciones de direcciones
├── middleware/
│   ├── auth.middleware.ts   # Middleware de autenticación
│   ├── error.middleware.ts  # Manejo de errores
│   ├── validation.middleware.ts # Validación de DTOs
│   └── not-found.middleware.ts # 404 handler
├── routes/
│   ├── auth.routes.ts       # Rutas de autenticación
│   ├── product.routes.ts    # Rutas de productos
│   ├── cart.routes.ts       # Rutas de carrito
│   ├── address.routes.ts    # Rutas de direcciones
│   ├── order.routes.ts      # Rutas de pedidos
│   └── payment.routes.ts    # Rutas de pagos
└── types/
    └── index.ts             # Tipos TypeScript
```

## 🚀 Despliegue

### Variables de Entorno de Producción

```env
NODE_ENV=production
DB_HOST=tu_host_de_db
DB_SSL=true
JWT_SECRET=clave_super_secreta
MERCADOPAGO_ACCESS_TOKEN=LIVE-0000000000000000-000000-00000000000000000000000000000000-000000000
MERCADOPAGO_PUBLIC_KEY=LIVE-00000000-0000-0000-0000-000000000000
FRONTEND_URL=https://tu-frontend.com
BACKEND_URL=https://tu-backend.com
```

### Docker (Opcional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 📋 Changelog

### v1.1.0 - Mejoras de Seguridad de Autenticación (2025-06-18)

#### 🔒 **NUEVO: Validación Automática de Usuarios Eliminados**

- **Característica:** El middleware de autenticación ahora verifica automáticamente que el usuario aún existe en la base de datos en cada petición autenticada
- **Beneficio:** Usuarios eliminados son deslogueados automáticamente en su próximo request
- **Código de Error:** Nuevo código `USER_NOT_FOUND` (HTTP 401)
- **Impacto Frontend:** Requiere manejo del código `USER_NOT_FOUND` para auto-logout

#### 📖 **Documentación Actualizada**

- ✅ Nuevo documento: [`docs/api/AUTH_MIDDLEWARE.md`](docs/api/AUTH_MIDDLEWARE.md)
- ✅ Actualizado: [`docs/api/API_ENDPOINTS.md`](docs/api/API_ENDPOINTS.md) - Sección de seguridad
- ✅ Actualizado: [`docs/api/README.md`](docs/api/README.md) - Referencia al nuevo comportamiento

#### 🔧 **Mejoras Técnicas**

- Actualización automática de datos de usuario desde DB (importante para cambios de rol admin)
- Mejor separación de responsabilidades entre backend y frontend
- Validación consistente en todos los middlewares de autenticación

#### 💡 **Para Desarrolladores Frontend**

```typescript
// Nuevo manejo requerido:
if (error.status === 401 && error.data?.error?.code === "USER_NOT_FOUND") {
  localStorage.removeItem("token");
  showMessage("Tu cuenta ya no está disponible");
  router.push("/login");
}
```

### v1.2.0 - Mejoras en Experiencia de Usuario de Pagos (2025-06-21)

#### 💳 **NUEVO: Checkout Transparente en MercadoPago**

- **Característica:** Los productos ahora se muestran individualmente en MercadoPago
- **Formato:** Cada unidad aparece como `Producto X1`, `Producto X2`, etc.
- **Beneficio:** Máxima transparencia para el usuario
- **Impacto:** El cliente ve exactamente qué está comprando

#### 🚚 **NUEVO: Envío Siempre Visible**

- **Característica:** El envío aparece como ítem separado, incluso cuando es gratuito
- **Formato Gratis:** `Envío: GRATUITO - $0.00`
- **Formato Con Costo:** `Envío: $5,000.00 - $5,000.00`
- **Beneficio:** Transparencia total en costos de envío

#### 🔧 **Mejoras Técnicas**

- Validación automática de totales entre orden y preferencia de MercadoPago
- Detección automática de esquemas de base de datos
- Mejores logs para debugging de pagos
- Soporte para múltiples campos de precio (`unit_price`, `price_at_time`, `product.price`)

#### 📖 **Documentación Actualizada**

- ✅ Actualizado: [`docs/api/API_ENDPOINTS.md`](docs/api/API_ENDPOINTS.md) - Sección de pagos
- ✅ Actualizado: [`README.md`](README.md) - Nueva sección de sistema de pagos
- ✅ Nuevo documento: [`docs/v2/mercadopago-ux.md`](docs/v2/mercadopago-ux.md)
- ✅ Actualizado: [`docs/v2/README.md`](docs/v2/README.md) - Índice de funcionalidades

#### 🎯 **Ejemplo de Mejora**

**Antes:**

```
Panel Solar 400W (x2) - $145,000.00
```

**Ahora:**

```
Panel Solar 400W X1 - $72,500.00
Panel Solar 400W X2 - $72,500.00
Envío: GRATUITO - $0.00
```

#### ✅ **Compatibilidad**

- 100% retrocompatible con frontend existente
- No requiere cambios en endpoints existentes
- Solo mejora la experiencia en MercadoPago

# eccomerce
