# Contact Endpoints - API Documentation

## 📋 Índice

1. [Sistema de Contacto con Email Automático](#-sistema-de-contacto-con-email-automático)
   - [1. Crear Mensaje de Contacto](#1-crear-mensaje-de-contacto)
   - [2. Listar Mensajes (Admin)](#2-listar-mensajes-admin)
   - [3. Obtener Mensaje por ID (Admin)](#3-obtener-mensaje-por-id-admin)
   - [4. Actualizar Mensaje (Admin)](#4-actualizar-mensaje-admin)
   - [5. Responder a Consulta (Admin)](#5-responder-a-consulta-admin)
2. [Autenticación](#-autenticación)
3. [Notas](#-notas)

## 📧 Sistema de Contacto con Email Automático

### 1. Crear Mensaje de Contacto

```
POST /api/contact
```

- **Autenticación**: ❌ No requerida (público)
- **Funcionalidad**: Guarda mensaje + envía emails automáticamente
- **Body** (JSON):

```json
{
  "first_name": "Juan",
  "last_name": "Pérez",
  "email": "juan@email.com",
  "phone": "+54911234567",
  "company": "Mi Empresa SA",
  "inquiry_type": "cotizacion",
  "message": "Hola, necesito información sobre sus productos"
}
```

- **Tipos de consulta válidos**: `general`, `cotizacion`, `informacion`, `soporte`, `instalacion`, `distribuidor`

**Respuesta exitosa:**

```json
{
  "success": true,
  "data": {
    "id": 123,
    "message": "Su mensaje ha sido enviado correctamente. Nos pondremos en contacto con usted pronto.",
    "emailNotifications": {
      "salesTeamNotified": true,
      "customerConfirmationSent": true
    }
  },
  "message": "Contact message sent successfully"
}
```

#### 📬 Emails automáticos enviados:

1. **Al equipo de ventas** (`ventas@cezetasolar.com`):

   - **Asunto**: "Nuevo mensaje de contacto - [Tipo de consulta]"
   - **Contenido**: Información completa del cliente y mensaje
   - **Incluye**:
     - Datos del cliente (nombre, email, teléfono, empresa)
     - Tipo de consulta y mensaje completo
     - Fecha y ID del mensaje
     - Link al panel de administración
     - Próximos pasos recomendados

2. **Confirmación al cliente**:
   - **Asunto**: "Confirmación de mensaje recibido - Cezeta Solar"
   - **Contenido**: Confirmación de recepción y próximos pasos
   - **Incluye**:
     - Confirmación de recepción del mensaje
     - Número de referencia del mensaje
     - Tiempo estimado de respuesta (24 horas hábiles)
     - Información de contacto completa
     - Horarios de atención

#### 🚀 Características del sistema de email:

- **Proveedor**: Resend (API moderna y confiable)
- **Templates**: HTML responsivos y profesionales
- **Entrega**: No bloquea la respuesta al usuario (asíncrono)
- **Manejo de errores**: Robusto, no afecta el guardado del mensaje
- **Logs**: Detallados para debugging
- **Dashboard**: Historial completo en [Resend Dashboard](https://resend.com/emails)

### 2. Listar Mensajes (Admin)

```
GET /api/contact/admin/messages
```

- **Autenticación**: ✅ Token Bearer requerido
- **Headers**: `Authorization: Bearer YOUR_JWT_TOKEN`
- **Query params opcionales**:
  - `page=1` (número de página)
  - `limit=10` (mensajes por página)
  - `inquiryType=general` (filtrar por tipo)

### 3. Obtener Mensaje por ID (Admin)

```
GET /api/contact/admin/messages/:id
```

- **Autenticación**: ✅ Token Bearer requerido
- **Headers**: `Authorization: Bearer YOUR_JWT_TOKEN`
- **Ejemplo**: `GET /api/contact/admin/messages/1`

### 4. Actualizar Mensaje (Admin)

```
PUT /api/contact/admin/messages/:id
```

- **Autenticación**: ✅ Token Bearer requerido
- **Headers**: `Authorization: Bearer YOUR_JWT_TOKEN`
- **Body** (JSON):

```json
{
  "is_read": true,
  "admin_notes": "Contactado por teléfono el 16/06/2025"
}
```

### 5. Responder a Consulta (Admin)

```
POST /api/contact/admin/messages/:id/reply
```

- **Autenticación**: ✅ Token Bearer requerido
- **Headers**: `Authorization: Bearer YOUR_JWT_TOKEN`
- **Body** (JSON):

```json
{
  "reply_message": "Hola Juan, gracias por tu consulta. Te envío la cotización solicitada...",
  "subject": "Cotización de Paneles Solares - Cezeta Solar",
  "mark_as_resolved": true
}
```

**Respuesta exitosa (200)**:

```json
{
  "success": true,
  "data": {
    "id": 123,
    "admin_reply": "Hola Juan, gracias por tu consulta...",
    "admin_reply_sent_at": "2025-06-22T15:30:00Z",
    "is_resolved": true,
    "emailSent": true
  },
  "message": "Reply sent successfully"
}
```

**Funcionalidad**:

- Guarda la respuesta del admin en la base de datos
- Envía email automático al cliente con la respuesta
- Opcionalmente marca la consulta como resuelta
- Registra qué admin respondió y cuándo
- Email incluye mensaje original y respuesta del admin

## 🔑 Autenticación

Para obtener el token JWT, usar el endpoint de login:

```
POST /api/auth/login
Body: { "email": "admin@email.com", "password": "password" }
```

## 📝 Notas

- Todos los endpoints devuelven JSON
- Los endpoints admin requieren rol de administrador
- El endpoint público (`POST /api/contact`) tiene rate limiting
