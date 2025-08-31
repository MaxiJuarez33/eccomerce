# 🚚 Funcionalidad de Envío (Shipping)

## 📋 Índice

1. [Resumen](#resumen)
2. [Cambios Implementados](#cambios-implementados)
   - [Nuevos Campos en Órdenes](#nuevos-campos-en-órdenes)
   - [Lógica de Negocio](#lógica-de-negocio)
   - [Migración de Base de Datos](#migración-de-base-de-datos)
3. [Implementación Técnica](#implementación-técnica)
4. [Testing](#testing)
5. [Configuración de Producción](#configuración-de-producción)
6. [Estado de la Funcionalidad](#estado-de-la-funcionalidad)

## Resumen

Sistema automático de envío gratuito que calcula dinámicamente los costos según el monto de compra.

## Cambios Implementados

### Nuevos Campos en Órdenes

- `shipping_threshold`: Monto mínimo para envío gratuito (default: 50,000 ARS)
- `shipping_cost`: Costo calculado por proveedores de envío
- `shipping_amount`: Costo final cobrado al cliente

### Lógica de Negocio

```
Si subtotal >= shipping_threshold:
  shipping_amount = 0 (GRATIS)
Sino:
  shipping_amount = shipping_cost (SE COBRA)

total_amount = subtotal + shipping_amount
```

### Migración de Base de Datos

- Agregar columnas `shipping_threshold`, `shipping_cost` y `shipping_amount` a la tabla `orders`
- Actualizar registros existentes con `shipping_threshold` = 50,000 ARS y `shipping_cost` = 0 ARS

## Endpoint Modificado

### POST /api/orders

**Autenticación**: Bearer Token requerido

**Request Body** (nuevos campos opcionales):

```json
{
  "shipping_address_id": 1,
  "payment_method": "mercadopago",
  "shipping_threshold": 50000, // Opcional
  "shipping_cost": 0 // Opcional
}
```

**Response Success (201)**:

```json
{
  "success": true,
  "data": {
    "id": 123,
    "order_number": "ORD-1234567890-ABC123",
    "subtotal": "45000.00",
    "shipping_threshold": "50000.00",
    "shipping_cost": "0.00",
    "shipping_amount": "0.00",
    "total_amount": "45000.00",
    "status": "pending"
  },
  "message": "Order created successfully"
}
```

**Errores**:

- `400`: Cart is empty
- `401`: User not authenticated
- `422`: Validation errors
- `500`: Database error

## Comportamiento Actual

### Por Defecto (sin campos en request)

- `shipping_threshold`: 50,000 ARS
- `shipping_cost`: 0 ARS
- **Resultado**: Siempre envío gratuito

### Con shipping_cost > 0

- Si compra < threshold → Se cobra shipping_cost
- Si compra >= threshold → Envío gratuito

## Ejemplos de Uso

### Caso 1: Compra menor al threshold

```json
// Request
{
  "shipping_address_id": 1,
  "shipping_cost": 5000
}

// Con carrito de 30,000 ARS


// Result: shipping_amount = 5000, total = 35,000
```

### Caso 2: Compra mayor al threshold

```json
// Request
{
  "shipping_address_id": 1,
  "shipping_cost": 5000
}

// Con carrito de 60,000 ARS


// Result: shipping_amount = 0, total = 60,000 (GRATIS)
```

## Implementación Técnica

- Modificar el modelo de datos de `orders` para incluir los nuevos campos
- Actualizar la lógica de creación de órdenes para calcular `shipping_amount`
- Implementar pruebas unitarias y de integración

## Testing

- Probar creación de órdenes con diferentes combinaciones de `shipping_threshold` y `shipping_cost`
- Verificar cálculo correcto de `shipping_amount` y `total_amount`
- Asegurar que los errores se manejen correctamente

## Configuración de Producción

- Desplegar cambios en el servidor de producción
- Ejecutar migración de base de datos para agregar nuevos campos
- Monitorear logs de errores y rendimiento

## Estado de la Funcionalidad

- [x] Desarrollo completo
- [x] Pruebas unitarias y de integración exitosas
- [ ] Despliegue en producción pendiente
