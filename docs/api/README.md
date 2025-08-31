# Documentación de la API para Frontend

## Introducción

Esta documentación está diseñada para el equipo de frontend y describe todos los endpoints disponibles en la API del backend, incluyendo los formatos de petición JSON requeridos, las respuestas esperadas y los posibles códigos de error.

## 🚀 Nuevas Funcionalidades v2

Para las **últimas funcionalidades agregadas**, consulta:

### [📁 Documentación v2 - Completa](../v2/README.md)

- 🚚 Sistema de envío gratuito
- 📞 Endpoints de contacto
- 👥 Admin de órdenes
- 📧 Servicio de email Resend

## Secciones

Nuestra API está organizada en las siguientes categorías:

1. [Autenticación y Usuarios](./autenticacion.md)
2. [Productos](./productos.md)
3. [Carrito de Compras](./carrito.md)
4. [Órdenes](./ordenes.md)
5. [Pagos](./pagos.md)
6. [Direcciones](./direcciones.md)

## Documentación Técnica

- [📋 API Endpoints Completos](./API_ENDPOINTS.md) - Lista completa de todos los endpoints
- [🔒 Middleware de Autenticación](./AUTH_MIDDLEWARE.md) - **NUEVO:** Documentación completa del sistema de autenticación y manejo de usuarios eliminados
- [👥 Admin Orders Endpoints](./ADMIN_ORDERS_ENDPOINTS.md) - Endpoints específicos para administración de órdenes
- [📞 Contact Endpoints](./CONTACT_ENDPOINTS.md) - Endpoints del sistema de contacto
- [🚚 Shipping Implementation](../shipping/SHIPPING_FIELDS_IMPLEMENTATION.md) - Documentación técnica de la implementación de shipping

## Guías y Flujos Específicos

Para entender mejor ciertos procesos end-to-end, hemos creado las siguientes guías:

1. [Índice Visual de la API](./indice-visual.md) - Diagramas visuales de la estructura de la API y flujos
2. [Flujo Completo de Pagos con MercadoPago](./flujo-pagos.md) - Guía detallada del proceso de pago
3. [Manejo de Errores para Frontend](./manejo-errores.md) - Guía completa para manejar errores de la API
4. [Guía de Pruebas de Administrador](./ADMIN_TESTING_GUIDE.md) - Guía completa para probar endpoints de administrador con credenciales y ejemplos funcionales

## Autenticación

Todos los endpoints protegidos requieren un token JWT que debe enviarse en el encabezado HTTP `Authorization` con el formato:

```
Authorization: Bearer {token}
```

El token se obtiene al registrarse o iniciar sesión a través de los endpoints de autenticación.

### ⚠️ Importante: Manejo de Usuarios Eliminados

**Desde la versión 1.1.0**, el sistema verifica automáticamente que el usuario aún existe en la base de datos en cada petición autenticada. Si un usuario es eliminado, el frontend recibirá:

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

**Acción requerida del frontend:**

1. Limpiar tokens del almacenamiento local
2. Mostrar mensaje apropiado al usuario
3. Redirigir a la página de login

📖 **Documentación completa:** [AUTH_MIDDLEWARE.md](./AUTH_MIDDLEWARE.md)

## Estructura de las Respuestas

Todas las respuestas siguen el siguiente formato:

```json
{
  "success": true|false,
  "message": "Mensaje descriptivo opcional",
  "data": { /* Datos de la respuesta (opcional) */ },
  "error": "CÓDIGO_ERROR", // Solo en caso de error
  "details": [ /* Detalles adicionales del error (opcional) */ ]
}
```

## Códigos de Estado HTTP

La API utiliza los siguientes códigos de estado HTTP:

- `200 OK`: La solicitud se procesó correctamente
- `201 Created`: El recurso fue creado exitosamente
- `400 Bad Request`: La solicitud contiene datos inválidos o faltantes
- `401 Unauthorized`: Autenticación requerida o credenciales inválidas
- `403 Forbidden`: El usuario no tiene permiso para acceder al recurso
- `404 Not Found`: El recurso solicitado no existe
- `409 Conflict`: La solicitud genera un conflicto con el estado actual del recurso
- `500 Internal Server Error`: Error interno del servidor

## Errores Comunes

La API devuelve errores en un formato consistente que incluye un código de error específico:

| Código de Error           | Descripción                         |
| ------------------------- | ----------------------------------- |
| `AUTH_REQUIRED`           | Usuario no autenticado              |
| `INVALID_CREDENTIALS`     | Credenciales incorrectas            |
| `VALIDATION_ERROR`        | Datos de entrada inválidos          |
| `PERMISSION_DENIED`       | Sin permiso para realizar la acción |
| `RESOURCE_NOT_FOUND`      | Recurso no encontrado               |
| `RESOURCE_ALREADY_EXISTS` | El recurso ya existe                |
| `INVALID_TOKEN`           | Token inválido o expirado           |
| `SERVER_ERROR`            | Error interno del servidor          |

### Ejemplo de Respuesta de Error

```json
{
  "success": false,
  "message": "No tiene permiso para acceder a este recurso",
  "error": "PERMISSION_DENIED",
  "details": [
    {
      "resource": "order",
      "id": "123",
      "owner": "user_456"
    }
  ]
}
```

- `201 Created`: El recurso se creó correctamente
- `400 Bad Request`: Datos de solicitud inválidos o mal formados
- `401 Unauthorized`: Autenticación fallida o token inválido
- `403 Forbidden`: No tiene permisos para acceder al recurso
- `404 Not Found`: El recurso solicitado no existe
- `500 Internal Server Error`: Error del servidor

## Formato de Respuesta

Todas las respuestas de la API siguen un formato consistente:

```json
{
  "success": true|false,
  "message": "Mensaje descriptivo opcional",
  "data": {
    // Datos de la respuesta (si es exitosa)
  },
  "error": "CODIGO_ERROR", // Solo en respuestas de error
  "details": [] // Detalles adicionales del error (opcional)
}
```

## Índice de Endpoints

### Autenticación

- [Registro de Usuario](autenticacion.md#registro-de-usuario)
- [Inicio de Sesión](autenticacion.md#inicio-de-sesión)
- [Obtener Perfil de Usuario](autenticacion.md#obtener-perfil-de-usuario)
- [Actualizar Perfil de Usuario](autenticacion.md#actualizar-perfil-de-usuario)

### Productos

- [Obtener Lista de Productos](productos.md#obtener-lista-de-productos)
- [Obtener Producto por ID](productos.md#obtener-producto-por-id)
- [Crear Producto](productos.md#crear-producto-sólo-administradores)
- [Actualizar Producto](productos.md#actualizar-producto-sólo-administradores)
- [Eliminar Producto](productos.md#eliminar-producto-sólo-administradores)

### Carrito de Compras

- [Obtener Carrito Actual](carrito.md#obtener-carrito-actual)
- [Agregar Producto al Carrito](carrito.md#agregar-producto-al-carrito)
- [Actualizar Cantidad de Producto](carrito.md#actualizar-cantidad-de-producto-en-carrito)
- [Quitar Producto del Carrito](carrito.md#quitar-producto-del-carrito)
- [Vaciar Carrito](carrito.md#vaciar-carrito)

### Direcciones

- [Obtener Direcciones del Usuario](direcciones.md#obtener-direcciones-del-usuario)
- [Obtener Dirección por ID](direcciones.md#obtener-dirección-por-id)
- [Crear Nueva Dirección](direcciones.md#crear-nueva-dirección)
- [Actualizar Dirección](direcciones.md#actualizar-dirección)
- [Eliminar Dirección](direcciones.md#eliminar-dirección)

### Órdenes

- [Obtener Órdenes del Usuario](ordenes.md#obtener-órdenes-del-usuario)
- [Obtener Orden por ID](ordenes.md#obtener-orden-por-id)
- [Crear Nueva Orden](ordenes.md#crear-nueva-orden)
- [Cancelar Orden](ordenes.md#cancelar-orden)

### Pagos

- [Crear Intención de Pago](pagos.md#crear-intención-de-pago)
- [Obtener Estado de Pago](pagos.md#obtener-estado-de-pago)
- [Verificar y Actualizar Estado de Pago](pagos.md#verificar-y-actualizar-estado-de-pago-manualmente)
- [Obtener Todos los Pagos del Usuario](pagos.md#obtener-todos-los-pagos-del-usuario)
- [Solicitar Reembolso](pagos.md#solicitar-reembolso)

## Notas Importantes

- Todos los cuerpos de petición que involucren datos JSON deben enviarse con el encabezado `Content-Type: application/json`
- Los errores de validación generalmente incluirán detalles sobre qué campos tienen problemas
- Las fechas se presentan en formato ISO 8601 (UTC): `YYYY-MM-DDTHH:MM:SSZ`
