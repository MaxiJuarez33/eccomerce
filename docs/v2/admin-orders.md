# 👥 Admin - Gestión de Órdenes

## 📋 Índice

1. [Resumen](#resumen)
2. [Cambios Implementados](#cambios-implementados)
3. [Autenticación Requerida](#autenticación-requerida)
4. [Endpoints Principales](#endpoints-principales)
   - [1. GET /api/admin/orders](#1-get-apiadminorders)
   - [2. GET /api/admin/orders/:id](#2-get-apiadminordersid)
   - [3. PUT /api/admin/orders/:id/status](#3-put-apiadminordersidstatus)
   - [4. PUT /api/admin/orders/:id/shipping](#4-put-apiadminordersidshipping)
   - [5. PUT /api/admin/orders/:id/cancel](#5-put-apiadminordersidcancel)
   - [6. GET /api/admin/orders/stats](#6-get-apiadminordersstats)
5. [Automatización de Emails](#-automatización-de-emails)
6. [Errores Comunes](#errores-comunes)
7. [Permisos Requeridos](#permisos-requeridos)
8. [Estado de la Funcionalidad](#estado-de-la-funcionalidad)

## Resumen

Endpoints administrativos para gestión completa del ciclo de vida de las órdenes, incluyendo cambios de estado, shipping y estadísticas.

## Cambios Implementados

### Nuevos Endpoints Admin

- Gestión completa de órdenes
- Actualización de shipping
- Cancelación con mensajes
- Estadísticas avanzadas
- Búsqueda y filtros mejorados

## Autenticación Requerida

**Todos los endpoints requieren**:

- Header: `Authorization: Bearer <jwt_token>`
- Usuario con privilegios de admin (`isAdmin: true`)

## Endpoints Principales

### 1. GET /api/admin/orders

**Listar órdenes con filtros avanzados**

**Query Parameters** (todos opcionales):

```
?page=1&limit=10
&status=pending
&startDate=2024-01-01&endDate=2024-12-31
&userEmail=user@email.com
&minAmount=100&maxAmount=1000
&paymentMethod=mercadopago
&sortBy=created_at&sortOrder=desc
```

**Response (200)**:

```json
{
  "success": true,
  "data": [
    {
      "id": 123,
      "order_number": "ORD-123",
      "status": "pending",
      "total_amount": "150000.00",
      "shipping_amount": "0.00",
      "user": {
        "email": "user@email.com",
        "first_name": "Juan"
      },
      "created_at": "2024-06-20T10:00:00Z"
    }
  ],
  "meta": {
    "total": 150,
    "page": 1,
    "limit": 10,
    "pages": 15
  }
}
```

### 2. GET /api/admin/orders/:id

**Ver orden específica con detalles completos**

**Response (200)**:

```json
{
  "success": true,
  "data": {
    "id": 123,
    "order_number": "ORD-123",
    "status": "pending",
    "subtotal": "145000.00",
    "shipping_threshold": "50000.00",
    "shipping_cost": "0.00",
    "shipping_amount": "0.00",
    "total_amount": "145000.00",
    "user": {
      "id": 1,
      "email": "user@email.com"
    },
    "order_items": [
      {
        "id": 1,
        "quantity": 2,
        "unit_price": "72500.00",
        "product": {
          "name": "Panel Solar 400W"
        }
      }
    ],
    "shipping_address": {
      "address_line1": "Calle 123",
      "city": "Buenos Aires"
    }
  }
}
```

### 3. PUT /api/admin/orders/:id/status

**Cambiar solo el estado de la orden**

**Request Body**:

```json
{
  "status": "confirmed"
}
```

**Estados válidos**: `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded`

**Response (200)**:

```json
{
  "success": true,
  "data": {
    "id": 123,
    "status": "confirmed"
  },
  "message": "Order status updated successfully"
}
```

### 4. PUT /api/admin/orders/:id/shipping

**Actualizar información de shipping**

**Request Body**:

```json
{
  "shipping_threshold": 60000,
  "shipping_cost": 5000,
  "shipping_amount": 0
}
```

**Response (200)**:

```json
{
  "success": true,
  "data": {
    "id": 123,
    "shipping_threshold": "60000.00",
    "shipping_cost": "5000.00",
    "shipping_amount": "0.00",
    "total_amount": "145000.00"
  },
  "message": "Order shipping updated successfully"
}
```

### 5. PUT /api/admin/orders/:id/cancel

**Cancelar orden con mensaje opcional**

**Request Body**:

```json
{
  "reason": "Producto fuera de stock"
}
```

**Response (200)**:

```json
{
  "success": true,
  "data": {
    "id": 123,
    "status": "cancelled",
    "cancellation_reason": "Producto fuera de stock"
  },
  "message": "Order cancelled successfully"
}
```

### 6. GET /api/admin/orders/stats

**Estadísticas de órdenes**

**Response (200)**:

```json
{
  "success": true,
  "data": {
    "totalOrders": 1250,
    "pendingOrders": 45,
    "confirmedOrders": 1120,
    "cancelledOrders": 85,
    "totalRevenue": "15750000.00",
    "avgOrderValue": "126000.00",
    "ordersToday": 8,
    "revenueToday": "980000.00"
  }
}
```

## 📧 Automatización de Emails

### Email de Agradecimiento (Automático)

**Cuándo se envía**: Automáticamente al crear una nueva orden (POST /api/orders)

**Contenido del email**:

- ✅ Número de orden
- ✅ Detalles de productos ordenados
- ✅ Subtotal, costo de envío y total
- ✅ Información de envío gratis (si aplica)
- ✅ Método de pago
- ✅ Link para ver estado de la orden
- ✅ Información de contacto de soporte

**Comportamiento**:

- El email se envía de forma asíncrona (no bloquea la creación de la orden)
- Si falla el envío del email, la orden se crea exitosamente de todas formas
- Los errores de email se logean pero no afectan la respuesta al cliente

**Proveedor**: Resend (configurado en variables de entorno)

### Email de Confirmación de Pago (Futuro)

**Cuándo se enviará**: Cuando se confirme el pago de una orden
**Estado**: Preparado pero pendiente de integración con webhook de pagos

---

## Errores Comunes

- `401`: No autenticado o token inválido
- `403`: Usuario no tiene permisos de admin
- `404`: Orden no encontrada
- `422`: Datos de validación inválidos
- `500`: Error del servidor

## Permisos Requeridos

Para acceder a estos endpoints, el usuario debe tener:

```json
{
  "isAdmin": true
}
```

## Estado de la Funcionalidad

- ✅ Completamente funcional
- ✅ Validaciones implementadas
- ✅ Permisos configurados
- ✅ Listo para producción
