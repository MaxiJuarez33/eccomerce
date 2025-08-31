# 🔧 Admin Orders Endpoints

## 📋 Índice

1. [Autenticación Requerida](#autenticación-requerida)
2. [Resumen de Endpoints](#-resumen-de-endpoints)
3. [Endpoints Detallados](#endpoints-detallados)
   - [GET /api/admin/orders](#-get-apiadminorders)
   - [GET /api/admin/orders/:id](#-get-apiadminordersid)
   - [PUT /api/admin/orders/:id/status](#-put-apiadminordersidstatus)
   - [PUT /api/admin/orders/:id/complete](#-put-apiadminordersidcomplete)
   - [PUT /api/admin/orders/:id/cancel](#-put-apiadminordersidcancel)
   - [PUT /api/admin/orders/:id/shipping](#-put-apiadminordersidshipping)
   - [GET /api/admin/orders/stats](#-get-apiadminordersstats)

## Autenticación Requerida

Todos los endpoints requieren:

- Header: `Authorization: Bearer <jwt_token>`
- Usuario con privilegios de admin (`isAdmin: true`)

## 📋 Resumen de Endpoints

| Endpoint                         | Método | Descripción                 |
| -------------------------------- | ------ | --------------------------- |
| `/api/admin/orders`              | GET    | Listar órdenes con filtros  |
| `/api/admin/orders/:id`          | GET    | Ver orden específica        |
| `/api/admin/orders/:id/status`   | PUT    | Cambiar solo el estado      |
| `/api/admin/orders/:id/complete` | PUT    | **🆕 Gestión completa**     |
| `/api/admin/orders/:id/cancel`   | PUT    | **🆕 Cancelar con mensaje** |
| `/api/admin/orders/:id/shipping` | PUT    | **🆕 Actualizar shipping**  |
| `/api/admin/orders/stats`        | GET    | Estadísticas de órdenes     |
| `/api/admin/orders/search`       | GET    | Búsqueda avanzada           |
| `/api/admin/orders/bulk/status`  | PUT    | Actualización masiva        |

---

## 📋 **GET** `/api/admin/orders`

**Listar todas las órdenes con filtros**

### Query Parameters (opcionales):

```
page=1                    # Página (default: 1)
limit=10                  # Elementos por página (default: 10, max: 100)
status=pending            # Filtrar por estado
startDate=2024-01-01      # Fecha inicio (YYYY-MM-DD)
endDate=2024-12-31        # Fecha fin (YYYY-MM-DD)
userEmail=user@example.com # Filtrar por email del usuario
minAmount=100             # 🆕 Monto mínimo de la orden
maxAmount=1000            # 🆕 Monto máximo de la orden
paymentMethod=stripe      # 🆕 Método de pago
sortBy=created_at         # 🆕 Campo para ordenar (created_at, total_amount, status, user_id)
sortOrder=desc            # 🆕 Orden (asc, desc) - default: desc
```

### Response:

```json
{
  "data": [{ "id": 1, "status": "pending", ... }],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "pages": 10,
    "filters": { "status": "pending" }
  }
}
```

---

## 🔍 **GET** `/api/admin/orders/:id`

**Ver una orden específica**

### URL Parameters:

- `id` (number) - ID de la orden

---

## ✏️ **PUT** `/api/admin/orders/:id/status`

**Actualizar estado de una orden**

### URL Parameters:

- `id` (number) - ID de la orden

### Body:

```json
{
  "status": "confirmed",     # Nuevo estado (required)
  "reason": "Pago confirmado" # Razón del cambio (optional)
}
```

### Estados válidos:

`pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded`

---

## 📊 **GET** `/api/admin/orders/stats`

**Estadísticas de órdenes**

### Query Parameters (opcionales):

```
startDate=2024-01-01  # Fecha inicio
endDate=2024-12-31    # Fecha fin
```

### Response:

```json
{
  "success": true,
  "data": {
    "ordersByStatus": {
      "pending": 5,
      "confirmed": 20,
      "processing": 15,
      "shipped": 10,
      "delivered": 80,
      "cancelled": 3
    },
    "todayStats": {
      "ordersCount": 12,
      "totalSales": 1450.75,
      "pendingOrders": 5
    },
    "averageOrderValue": 156.33,
    "topProducts": [
      {
        "product": {
          "id": 1,
          "name": "Panel Solar 300W",
          "image_folder": "panel-300w"
        },
        "totalQuantity": 45
      }
    ],
    "generatedAt": "2024-06-18T21:00:00Z"
  }
}
```

---

## 🔎 **GET** `/api/admin/orders/search`

**Búsqueda avanzada de órdenes**

### Query Parameters:

```
query=12345          # Búsqueda por ID, email o número de orden
page=1               # Página (optional)
limit=10             # Elementos por página (optional)
```

---

## 🔧 **PUT** `/api/admin/orders/:id/complete`

**Gestión completa de una orden - Actualizar múltiples campos**

### URL Parameters:

- `id` (number) - ID de la orden

### Body (todos los campos son opcionales):

```json
{
  "status": "processing",
  "shipping_address": "Nueva dirección de envío",
  "billing_address": "Nueva dirección de facturación",
  "notes": "Notas públicas de la orden",
  "internal_notes": "Notas internas para el equipo",
  "tracking_number": "ABC123456789",
  "shipping_method": "Express",
  "estimated_delivery": "2024-12-31",
  "reason": "Actualización por solicitud del cliente"
}
```

### Response:

```json
{
  "success": true,
  "message": "Order updated successfully",
  "data": {
    "id": 1,
    "status": "processing",
    "updated_at": "2024-06-18T21:00:00Z"
    // ... otros campos de la orden
  }
}
```

---

## ❌ **PUT** `/api/admin/orders/:id/cancel`

**Cancelar orden con mensaje personalizado al cliente**

### URL Parameters:

- `id` (number) - ID de la orden

### Body:

```json
{
  "reason": "Producto no disponible en stock", // required, min 10 chars
  "customer_message": "Estimado cliente, lamentamos informarle que...", // optional
  "send_notification": true, // optional, default true
  "process_refund": false // optional, default false
}
```

### Response:

```json
{
  "success": true,
  "message": "Order cancelled successfully",
  "order": {
    "id": 1,
    "status": "cancelled",
    "cancelled_at": "2024-06-18T21:00:00Z",
    "cancellation_reason": "Producto no disponible en stock"
  },
  "notifications": {
    "email_sent": false,
    "refund_processed": false
  }
}
```

### Notas:

- No se pueden cancelar órdenes ya entregadas
- ✅ **Email automático**: Si `send_notification: true`, se envía email con template profesional
- ✅ **Servicio de email**: Implementado con Resend (inyección de dependencias)
- ❌ **Reembolsos**: Pendiente de implementación
- El mensaje al cliente se incluye en el email y se guarda en la base de datos

### Configuración de Email:

Para que funcione el envío automático, configurar en `.env`:

```bash
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_your_api_key_here
EMAIL_FROM=ventas@cezetasolar.com
```

---

## 🚚 **PUT** `/api/admin/orders/:id/shipping`

**Actualizar información de envío de una orden**

### URL Parameters:

- `id` (number) - ID de la orden

### Body:

```json
{
  "shipping_threshold": 50000.0, // Umbral para envío gratis (opcional)
  "shipping_amount": 2500.0 // Costo de envío aplicado (opcional)
}
```

### Response:

```json
{
  "success": true,
  "message": "Order shipping updated successfully",
  "data": {
    "id": 1,
    "total_amount": 75000.0,
    "shipping_threshold": 50000.0,
    "shipping_amount": 2500.0,
    "status": "pending",
    "users": {
      "email": "cliente@email.com",
      "first_name": "Juan",
      "last_name": "Pérez"
    },
    "shipping_address": {
      "address_line1": "Av. Corrientes 1234",
      "city": "Buenos Aires",
      "state": "CABA"
    },
    "updated_at": "2025-06-19T15:30:00Z"
  }
}
```

### Notas:

- Permite actualizar solo `shipping_threshold`, solo `shipping_amount`, o ambos
- Los campos enviados como `undefined` no se actualizan
- Útil para ajustar costos de envío después de crear la orden
- Solo disponible para administradores

---

## ⚡ **PUT** `/api/admin/orders/bulk/status`

**Actualización masiva de estados**

### Body:

```json
{
  "orderIds": [1, 2, 3],
  "status": "shipped",
  "reason": "Envío masivo"
}
```

---

## ⚠️ Errores Comunes:

- `401`: Token inválido o faltante
- `403`: Usuario no es admin
- `404`: Orden no encontrada
- `400`: Parámetros inválidos
- `422`: Estado de orden inválido
