# 📞 Endpoints de Contacto

## 📋 Índice

1. [Resumen](#resumen)
2. [Cambios Implementados](#cambios-implementados)
3. [Endpoint Principal](#endpoint-principal)
   - [POST /api/contact](#post-apicontact)
4. [Respuestas](#respuestas)
5. [Emails Automáticos](#emails-automáticos)
6. [Configuración Requerida](#configuración-requerida)
7. [Ejemplo de Uso Completo](#ejemplo-de-uso-completo)
8. [Estado de la Funcionalidad](#estado-de-la-funcionalidad)

## Resumen

Sistema completo de contacto con envío automático de emails al equipo de ventas y confirmación al cliente.

## Cambios Implementados

### Nuevo Endpoint Público

- Formulario de contacto sin autenticación
- Envío automático de emails
- Validaciones completas
- Gestión de tipos de consulta

## Endpoint Principal

### POST /api/contact

**Autenticación**: ❌ No requerida (público)

**Request Body**:

```json
{
  "first_name": "Juan",
  "last_name": "Pérez",
  "email": "juan@email.com",
  "phone": "+54911234567",
  "company": "Mi Empresa SA",
  "inquiry_type": "general",
  "message": "Consulta sobre productos"
}
```

**Campos Requeridos**:

- `first_name`: Nombre (string)
- `last_name`: Apellido (string)
- `email`: Email válido
- `message`: Mensaje (mín. 10 caracteres)

**Campos Opcionales**:

- `phone`: Teléfono
- `company`: Empresa
- `inquiry_type`: Tipo de consulta

**Tipos de Consulta Válidos**:

- `general`: Consulta general
- `cotizacion`: Solicitar cotización
- `informacion`: Información de productos
- `soporte`: Soporte técnico
- `instalacion`: Consulta sobre instalación
- `distribuidor`: Ser distribuidor

## Respuestas

### Success (201)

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

### Errores

- `400`: Campos requeridos faltantes
- `422`: Validación fallida (email inválido, mensaje muy corto)
- `500`: Error del servidor o envío de email

## Emails Automáticos

### 1. Email al Equipo de Ventas

- **Destinatario**: `ventas@cezetasolar.com`
- **Asunto**: "Nuevo mensaje de contacto - [Tipo]"
- **Contenido**: Datos completos del cliente y mensaje

### 2. Email de Confirmación al Cliente

- **Destinatario**: Email del cliente
- **Asunto**: "Confirmación de mensaje recibido - Cezeta Solar"
- **Contenido**: Confirmación y tiempo estimado de respuesta

## Configuración Requerida

### Variables de Entorno

```
RESEND_API_KEY=tu_api_key
COMPANY_EMAIL=ventas@cezetasolar.com
```

### Servicio de Email

- Integrado con **Resend**
- Templates HTML personalizados
- Manejo automático de errores

## Ejemplo de Uso Completo

```javascript
// Request desde frontend
const response = await fetch("/api/contact", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    first_name: "María",
    last_name: "González",
    email: "maria@email.com",
    phone: "+5491123456789",
    company: "Solar Tech SRL",
    inquiry_type: "wholesale",
    message:
      "Necesito cotización para 50 paneles solares para proyecto comercial",
  }),
});

const data = await response.json();
console.log(data.success); // true
```

## Estado de la Funcionalidad

- ✅ Completamente funcional
- ✅ Emails configurados
- ✅ Validaciones implementadas
- ✅ Listo para producción
