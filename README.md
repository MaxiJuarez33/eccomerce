<br />

# E‑Commerce Backend API Template

Plantilla profesional para un backend de e‑commerce listo para extender, con enfoque en consistencia, seguridad base y DX rápida.

## 🏁 Quick Start

```bash
git clone <repo>
cd eccomerce
npm install
cp .env.example .env
npm run env:check   # valida configuración
npm run dev         # inicia servidor desarrollo
```

API disponible (por defecto): `http://localhost:3000`

## 🚀 Features Clave

- Core: Express 5 + TypeScript + Supabase (Postgres)
- Seguridad: Helmet endurecido, rate limiters granulares, enforcement JSON opcional, sanitización payload
- Autenticación: JWT + verificación usuario activo + roles admin
- Pagos: Abstracción multi-proveedor (MercadoPago implementado, Stripe/PayPal placeholders, mock provider)
- Respuestas Uniformes: `success` / `error` + meta estándar
- Tipado Dominio: Filas DB (`Db*Row`) + tipos de pago/webhook
- Testing: Smoke vertical (productos → wishlist → cart → order → payment lifecycle mock)
- Observabilidad: Logs estructurados + métricas protegidas
- Validación Entorno: `npm run env:check` con reporte por categoría

## 📦 Arquitectura (Vista Breve)

```
src/
  app.ts               # Middleware stack y seguridad
  server.ts            # Arranque HTTP
  config/              # Config & env parsing
  controllers/         # Entrada REST
  repositories/        # Acceso datos / supabase
  services/            # Reglas de negocio
  payment/             # Abstracción proveedores
  middleware/          # Auth, rate limit, validation
  types/               # Tipos dominio / errores
  utils/               # Helpers
tests/
  smoke/               # Flujos verticales
```

## 📖 Documentación Extendida

- API General: `docs/api/README.md`
- Endpoints resumidos: `docs/api/API_ENDPOINTS.md`
- Códigos de Error: `docs/ERROR_CODES.md`
- Hardening Seguridad: `docs/SECURITY_HARDENING.md`
- Pagos UX / MercadoPago: `docs/v2/mercadopago-ux.md`
- Optimización: `docs/OPTIMIZATION_REPORT.md` (si aplica)

## 📐 Formato de Respuestas

Éxito (recurso único):

```json
{
  "success": true,
  "data": {
    /* ... */
  }
}
```

Éxito (lista paginada):

```json
{
  "success": true,
  "data": [
    /* ... */
  ],
  "meta": { "page": 1, "limit": 10, "total": 42, "pages": 5 }
}
```

Error:

```json
{ "success": false, "error": { "code": "PRODUCT_NOT_FOUND", "message": "Product not found" } }
```

## ❗ Códigos de Error

Catálogo completo en `docs/ERROR_CODES.md`.
Reglas: usar el código más específico, prefijos por dominio (`AUTH_`, `ORDER_`, `PAYMENT_`, `SYSTEM_`).

## ⚙️ Variables de Entorno & Validación

Ejecutar:

```bash
npm run env:check
```

Reporte agrupado (core, auth, supabase, urls, email, security, features, payment). Falla (exit≠0) si falta un obligatorio.
Archivo referencia: `.env.example`.

Claves mínimas producción:

```
JWT_SECRET (>=32 chars)
SUPABASE_URL / SUPABASE_API_KEY
MERCADOPAGO_ACCESS_TOKEN / MERCADOPAGO_PUBLIC_KEY (si provider=mercadopago)
```

## 🔐 Seguridad (Resumen)

- Helmet endurecido: CSP, ReferrerPolicy, COOP/CORP, Permissions-Policy restrictiva
- Rate limits: global, auth (dual), products, webhook, contact, cart, metrics
- Sanitización (prototype pollution) + enforcement JSON opcional
- Redacción tokens: Authorization ofuscado (4 prefijo / 4 sufijo) en logs
- Refresh Tokens: flujo implementado (JWT access corto + refresh + `token_version` invalidable)
- Logout global: incremento `token_version` → invalida refresh previos
- HSTS opcional: activable vía `ENABLE_HSTS=true` sólo producción tras HTTPS estable
- security.txt: servido en `/.well-known/security.txt` (contacto configurable)
- Abstracción verificación firma webhook: capa unificada + stub MercadoPago + HMAC genérico (Stripe placeholder)
- Métricas protegidas (allowlist + limiter)
- RLS activa en tablas críticas (`database/optimizations/02-rls-security-policies.sql`)
  Backlog menor: firma criptográfica real MercadoPago (si soporta header futuro), endpoints OpenAPI refrescados, CSRF (no aplicable API stateless, solo documentar), hashing cost dynamic.
  Detalle completo: `docs/SECURITY_HARDENING.md`.

## 🧪 Testing

Tipos:

- Unit / Integration (Jest)
- Smoke vertical (`npm run test:smoke`)

Comandos:

```bash
npm test
npm run test:watch
npm run test:smoke
```

## 💳 Pagos

Flujo actual: MercadoPago preferencia → webhook normalizado → actualización de estado de orden. Abstracción permite introducir Stripe/PayPal extendiendo fábrica.
Mock provider para pruebas offline.
Doc UX: `docs/v2/mercadopago-ux.md`.

## 🚀 Deployment

Prod essentials:

```env
NODE_ENV=production
JWT_SECRET=change_me_prod_super_long
SUPABASE_URL=...
SUPABASE_API_KEY=...
PAYMENT_PROVIDER=mercadopago
MERCADOPAGO_ACCESS_TOKEN=...
MERCADOPAGO_PUBLIC_KEY=...
FRONTEND_URL=https://your-frontend
BACKEND_URL=https://your-backend
ENFORCE_JSON_CONTENT_TYPE=true
DISABLE_PERMISSIONS_POLICY=false
RELAXED_CSP=false
```

Docker ejemplo:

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

git clone
npm run db:migrate
npm run db:seed

## 🛣️ Roadmap Breve

- Firma webhook MercadoPago fortalecida (si proveedor expone header) / Stripe verificación real
- OpenAPI: endpoints `/auth/refresh` y `/auth/logout` + webhook docs
- Tests adicionales: refresh/logout + signature verifier
- Seed enriquecido / datos demo
- Hashing adaptable (cost factor dinámico)
- Alerting/observabilidad externa (APM / uptime)

## 📜 Changelog

Ver `CHANGELOG.md` para historial. Usa `npm run release:dry` para sugerencias semver.

## � Licencia / Uso

Archivo `LICENSE` es placeholder: reemplazar antes de distribución. Guía de contribución en `CONTRIBUTING.md`.

---

Contribuciones bienvenidas. Ejecuta `npm run env:check` antes de abrir un issue.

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

### Validación Automática de Entorno

Se agregó un validador avanzado que agrupa y verifica las variables críticas antes de build/despliegue.

```bash
# Ejecutar validación completa (usa scripts/validate-env.ts)
npm run env:check
```

Salida esperada (ejemplo):

```
ENV VALIDATION REPORT
=====================
core       : OK
auth       : OK
supabase   : OK
email      : OK
urls       : OK
security   : OK
features   : OK
payment    : OK

✅ Environment baseline valid
```

Si alguna categoría muestra FAIL se listarán las variables faltantes / inválidas:

```
auth       : FAIL
  - JWT_SECRET :: JWT_SECRET must be at least 32 chars
```

Reglas clave:

- `JWT_SECRET` mínimo 32 caracteres.
- `MERCADOPAGO_ACCESS_TOKEN` y `MERCADOPAGO_PUBLIC_KEY` requeridos si `PAYMENT_PROVIDER=mercadopago`.
- Claves Stripe / PayPal se exigen sólo cuando el provider corresponde.
- El build (`npm run build`) sigue usando el script previo `check-env` para compatibilidad; usar `env:check` para diagnóstico completo.

Archivo de referencia actualizado: `.env.example` (incluye comentarios y defaults seguros de desarrollo).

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

## 🧩 Tipos de Fila de Base de Datos (Workstream 5)

Se introdujo el archivo `src/types/db-domain.ts` como fuente de verdad para los tipos que reflejan directamente las filas de la base de datos (salida cruda de Supabase/PostgREST). Objetivos:

- Eliminar usos de `any` en repositorios y controladores clave (productos y órdenes).
- Clarificar la diferencia entre modelos de dominio enriquecidos y filas persistidas.
- Facilitar migraciones futuras y refactors de joins adaptativos.

### Principales Interfaces

- `DbProductRow`: representa una fila de `products` (precio como `string` por ser DECIMAL en Postgres).
- `DbOrderRow`, `DbOrderItemRow`, `DbPaymentRow`: usadas para composición en órdenes y correos.
- `DbAddressRow`, `DbCategoryRow`, `DbUserRow`: soporte para joins y metadata.
- `PaginatedResult<T>`: contenedor estándar de paginación usado por repositorios (`data`, `total`, `page`, `limit`).

### Beneficios

- Contratos de retorno estables: los controladores ya no dependen de forma implícita del shape Supabase.
- Conversión explícita en capa de presentación (por ejemplo, parseo numérico de `price`).
- Base para validaciones y generación futura de esquemas OpenAPI más precisos.

### Patrón de Uso

Repositorio (`product.repository.ts`):

```ts
async findMany(filter: ProductFilter): Promise<PaginatedResult<DbProductRow>> { /* ... */ }
```

Controlador (`product-supabase.controller.ts`):

```ts
const { data, total } = await productRepository.findMany(params);
const items = data.map((p) => ({ id: p.id, price: parseFloat(p.price) }));
```

### Futuro

- Extender tipado a repositorios restantes (categorías, direcciones) reutilizando `PaginatedResult`.
- Generar automáticamente tipos a partir del esquema SQL (script).

Esta sección documenta formalmente el cierre del Workstream 5 de tipado de repositorios/servicios.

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
