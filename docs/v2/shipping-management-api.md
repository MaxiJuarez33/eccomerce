# Manual Shipping Management API

## 📋 Índice

1. [Overview](#overview)
2. [Shipping Status Flow](#shipping-status-flow)
3. [Endpoints](#endpoints)
   - [Dashboard](#get-apiadminshippingdashboard)
   - [List Orders](#get-apiadminshippingorders)
   - [Get Order](#get-apiadminshippingordersid)
   - [Update Status](#put-apiadminshippingordersidstatus)
   - [Status Transitions](#get-apiadminshippingstatus-transitions)
4. [Data Models](#data-models)
5. [Authentication](#authentication)
6. [Error Handling](#error-handling)
7. [Frontend Integration Examples](#frontend-integration-examples)

## Overview

Sistema de gestión manual de envíos que reemplaza la integración con Andreani. Permite a los administradores controlar el estado de los pedidos desde el pago hasta el envío final.

**Base URL:** `/api/admin/shipping`

## Shipping Status Flow

```
pending_payment → paid → preparing → dispatched → shipped
                    ↓       ↓         ↓
                cancelled cancelled cancelled
```

### Estados disponibles:

- `pending_payment`: Esperando pago
- `paid`: Pagado, listo para preparar
- `preparing`: En preparación
- `dispatched`: Despachado (con tracking)
- `shipped`: Enviado (estado final)

## Endpoints

### GET `/api/admin/shipping/dashboard`

Obtiene datos del dashboard de envíos.

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Response:**

```json
{
  "success": true,
  "data": {
    "orders_by_status": {
      "pending_payment": 5,
      "paid": 12,
      "preparing": 8,
      "dispatched": 15,
      "shipped": 45,
      "total": 85
    },
    "orders_to_prepare": [
      {
        "id": 123,
        "order_number": "ORD-2025-001",
        "shipping_status": "paid",
        "total_amount": 2500.0,
        "shipping_cost": 450.0,
        "customer_email": "cliente@example.com",
        "customer_name": "Juan Pérez",
        "items_count": 3,
        "created_at": "2025-06-30T10:00:00Z"
      }
    ],
    "orders_to_dispatch": [
      {
        "id": 124,
        "order_number": "ORD-2025-002",
        "shipping_status": "preparing",
        "total_amount": 3200.0,
        "tracking_number": null,
        "customer_email": "otro@example.com"
      }
    ],
    "recent_shipments": [
      {
        "id": 125,
        "order_number": "ORD-2025-003",
        "shipping_status": "shipped",
        "tracking_number": "TR123456789",
        "dispatched_at": "2025-06-29T14:30:00Z"
      }
    ]
  }
}
```

### GET `/api/admin/shipping/orders`

Lista todos los pedidos con información de envío.

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Query Parameters:**

- `status` (opcional): Filtrar por estado de envío
- `page` (opcional): Número de página (default: 1)
- `limit` (opcional): Items por página (default: 20)

**Examples:**

- `/api/admin/shipping/orders` - Todos los pedidos
- `/api/admin/shipping/orders?status=paid&page=1&limit=10` - Solo pagados
- `/api/admin/shipping/orders?status=preparing` - Solo en preparación

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": 123,
      "order_number": "ORD-2025-001",
      "shipping_status": "paid",
      "tracking_number": null,
      "dispatched_at": null,
      "shipped_at": null,
      "shipping_address_json": {
        "street": "Av. Corrientes",
        "number": "1234",
        "city": "Buenos Aires",
        "state": "CABA",
        "postal_code": "1043",
        "country": "Argentina"
      },
      "customer_email": "cliente@example.com",
      "customer_name": "Juan Pérez",
      "total_amount": 2500.0,
      "shipping_cost": 450.0,
      "items_count": 3,
      "items_summary": "Producto A (2), Producto B (1)",
      "internal_notes": null,
      "created_at": "2025-06-30T10:00:00Z",
      "updated_at": "2025-06-30T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 85
  }
}
```

### GET `/api/admin/shipping/orders/:id`

Obtiene información detallada de un pedido específico.

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Response:**

```json
{
  "success": true,
  "data": {
    "id": 123,
    "order_number": "ORD-2025-001",
    "shipping_status": "preparing",
    "tracking_number": null,
    "dispatched_at": null,
    "shipped_at": null,
    "shipping_address_json": {
      "street": "Av. Corrientes",
      "number": "1234",
      "floor": "5",
      "apartment": "B",
      "city": "Buenos Aires",
      "state": "CABA",
      "postal_code": "1043",
      "country": "Argentina",
      "neighborhood": "Centro",
      "reference": "Portero eléctrico 502"
    },
    "customer_message": "Entregar por la mañana",
    "internal_notes": "Cliente VIP - manejar con cuidado",
    "customer_email": "cliente@example.com",
    "customer_name": "Juan Pérez",
    "total_amount": 2500.0,
    "shipping_cost": 450.0,
    "items_count": 3,
    "items_summary": "Producto A (x2), Producto B (x1)",
    "created_at": "2025-06-30T10:00:00Z",
    "updated_at": "2025-06-30T11:30:00Z"
  }
}
```

### PUT `/api/admin/shipping/orders/:id/status`

Actualiza el estado de envío de un pedido.

**Headers:**

```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Body:**

```json
{
  "shipping_status": "dispatched",
  "tracking_number": "TR123456789",
  "internal_notes": "Enviado con Correo Argentino"
}
```

**Body Parameters:**

- `shipping_status` (requerido): Nuevo estado de envío
- `tracking_number` (opcional): Número de seguimiento (requerido para `dispatched`)
- `dispatched_at` (opcional): Fecha de despacho (auto-generada si no se provee)
- `shipping_address_json` (opcional): Dirección de envío actualizada
- `internal_notes` (opcional): Notas internas del admin

**Response:**

```json
{
  "success": true,
  "data": {
    "id": 123,
    "order_number": "ORD-2025-001",
    "shipping_status": "dispatched",
    "tracking_number": "TR123456789",
    "dispatched_at": "2025-06-30T12:00:00Z",
    "internal_notes": "Enviado con Correo Argentino",
    "updated_at": "2025-06-30T12:00:00Z"
  },
  "message": "Shipping status updated successfully"
}
```

### GET `/api/admin/shipping/status-transitions`

Obtiene las transiciones válidas entre estados (helper para UI).

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Response:**

```json
{
  "success": true,
  "data": {
    "pending_payment": ["paid", "cancelled"],
    "paid": ["preparing", "cancelled"],
    "preparing": ["dispatched", "cancelled"],
    "dispatched": ["shipped"],
    "shipped": [],
    "cancelled": []
  }
}
```

## Data Models

### ShippingAddress

```typescript
interface ShippingAddress {
  street: string;
  number: string;
  floor?: string;
  apartment?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  neighborhood?: string;
  reference?: string;
}
```

### OrderShippingInfo

```typescript
interface OrderShippingInfo {
  id: number;
  order_number: string;
  shipping_status: ShippingStatus;
  tracking_number?: string;
  dispatched_at?: Date;
  shipped_at?: Date;
  shipping_address_json?: ShippingAddress;
  customer_message?: string;
  internal_notes?: string;
  customer_email?: string;
  customer_name?: string;
  total_amount: number;
  shipping_cost: number;
  items_count?: number;
  items_summary?: string;
  created_at: Date;
  updated_at: Date;
}
```

## Authentication

Todos los endpoints requieren:

1. **JWT Token** válido en header `Authorization: Bearer <token>`
2. **Admin Role** - Usuario debe tener permisos de administrador

## Error Handling

### Error Response Format:

```json
{
  "success": false,
  "message": "Error description"
}
```

### Common HTTP Status Codes:

- `200` - Success
- `400` - Bad Request (invalid data)
- `401` - Unauthorized (no token o token inválido)
- `403` - Forbidden (no admin permissions)
- `404` - Not Found (order not found)
- `500` - Server Error

### Validation Errors:

- **Invalid shipping status transition**: `400` - "Invalid status transition from X to Y"
- **Missing tracking number**: `400` - "Tracking number required for dispatched status"
- **Order not found**: `404` - "Order not found"

## Frontend Integration Examples

### Dashboard Component

```javascript
const fetchDashboard = async () => {
  const response = await fetch("/api/admin/shipping/dashboard", {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
  const data = await response.json();
  return data.data;
};
```

### Orders List with Pagination

```javascript
const fetchOrders = async (status, page = 1, limit = 20) => {
  const params = new URLSearchParams({
    ...(status && { status }),
    page: page.toString(),
    limit: limit.toString(),
  });

  const response = await fetch(`/api/admin/shipping/orders?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.json();
};
```

### Update Order Status

```javascript
const updateOrderStatus = async (orderId, statusData) => {
  const response = await fetch(`/api/admin/shipping/orders/${orderId}/status`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(statusData),
  });
  return response.json();
};

// Ejemplo de uso:
await updateOrderStatus(123, {
  shipping_status: "dispatched",
  tracking_number: "TR123456789",
  internal_notes: "Enviado con Correo Argentino",
});
```

### Status Transitions Helper

```javascript
const getValidTransitions = async () => {
  const response = await fetch("/api/admin/shipping/status-transitions", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json();
  return data.data;
};

// Usar para validar UI:
const transitions = await getValidTransitions();
const canTransitionTo = transitions[currentStatus] || [];
```

---

**Nota:** Todos los endpoints están protegidos por autenticación admin. El frontend debe manejar tokens JWT y redirigir a login si hay errores 401/403.
