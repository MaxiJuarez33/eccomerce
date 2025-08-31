# 🧪 Guía de Testing del Servicio de Email - E-commerce Template

## 📋 **Preparación Inicial**

### 1. **Configurar Variables de Entorno**

Asegúrate de tener estas variables en tu archivo `.env`:

```bash
# Configuración de Email (Requerido)
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_your_resend_api_key_here
EMAIL_FROM=ventas@cezetasolar.com
EMAIL_FROM_NAME=Cezeta Solar
EMAIL_REPLY_TO=ventas@cezetasolar.com
EMAIL_ENABLE_LOGGING=true

# Para habilitar testing (Opcional)
NODE_ENV=development
ENABLE_EMAIL_TESTING=true
```

### 2. **Obtener API Key de Resend (GRATIS)**

1. Ve a [resend.com](https://resend.com)
2. Crea una cuenta gratuita (3000 emails/mes)
3. Ve a **API Keys** → **Create API Key**
4. Copia la clave y agrégala a tu `.env`

> **💡 Tip:** Para testing puedes usar cualquier email como `EMAIL_FROM`, pero para producción necesitarás verificar tu dominio.

---

## 🚀 **Iniciar el Servidor**

```powershell
# Instalar dependencias (si no lo hiciste)
npm install

# Compilar TypeScript
npm run build

# Iniciar servidor en modo desarrollo
npm run dev
```

El servidor debería estar corriendo en `http://localhost:3000`

---

## 🔐 **Autenticación para Testing**

Los endpoints de testing requieren autenticación de admin. Necesitas:

1. **Tener un usuario admin** en tu base de datos
2. **Hacer login** para obtener el token JWT
3. **Usar el token** en las peticiones de testing

### **Login de Admin:**

```bash
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "admin@cezetasolar.com",
  "password": "tu_password"
}
```

**Respuesta:**

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "email": "admin@cezetasolar.com",
      "role": "admin"
    }
  }
}
```

> **⚠️ Importante:** Copia el `token` para usarlo en los headers de las siguientes peticiones.

---

## 📧 **Endpoints de Testing Disponibles**

### **1. Validar Configuración**

Verifica que el servicio de email esté configurado correctamente:

```bash
GET http://localhost:3000/api/test-email/validate
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Respuesta esperada:**

```json
{
  "success": true,
  "message": "Email service validation completed",
  "data": {
    "provider": "resend",
    "configured": true,
    "apiKeySet": true,
    "fromEmailSet": true,
    "canSendEmails": true
  }
}
```

### **2. Email Básico de Prueba**

Envía un email simple para verificar conectividad:

```bash
POST http://localhost:3000/api/test-email/basic
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "to": "tu-email@gmail.com",
  "subject": "🧪 Prueba de Email - Cezeta Solar",
  "message": "Este es un email de prueba del sistema."
}
```

### **3. Template de Cancelación de Orden**

Prueba el template HTML profesional de cancelación:

```bash
POST http://localhost:3000/api/test-email/order-cancelled
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "to": "tu-email@gmail.com",
  "orderNumber": "TEST-12345",
  "customerName": "Juan Pérez",
  "reason": "Producto agotado temporalmente",
  "message": "Lamentamos informarle que su producto no está disponible. Le ofrecemos un 10% de descuento en su próxima compra."
}
```

### **4. Template de Confirmación de Orden**

```bash
POST http://localhost:3000/api/test-email/order-confirmed
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "to": "tu-email@gmail.com",
  "orderNumber": "TEST-67890",
  "customerName": "María García",
  "estimatedDelivery": "3-5 días hábiles"
}
```

### **5. Template de Orden Enviada**

```bash
POST http://localhost:3000/api/test-email/order-shipped
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "to": "tu-email@gmail.com",
  "orderNumber": "TEST-11111",
  "customerName": "Carlos Rodríguez",
  "trackingNumber": "CR123456789AR",
  "estimatedDelivery": "2024-01-25"
}
```

---

## 🛠️ **Usando PowerShell/cURL**

Si prefieres usar la línea de comandos, aquí tienes ejemplos:

### **Con PowerShell (Windows):**

```powershell
# 1. Login para obtener token
$loginResponse = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"admin@cezetasolar.com","password":"tu_password"}'
$token = $loginResponse.data.token

# 2. Validar servicio
Invoke-RestMethod -Uri "http://localhost:3000/api/test-email/validate" -Headers @{Authorization="Bearer $token"}

# 3. Enviar email de prueba
$body = @{
    to = "tu-email@gmail.com"
    subject = "🧪 Prueba desde PowerShell"
    message = "Email enviado desde PowerShell"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/test-email/basic" -Method POST -ContentType "application/json" -Headers @{Authorization="Bearer $token"} -Body $body
```

### **Con cURL:**

```bash
# 1. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@cezetasolar.com","password":"tu_password"}'

# 2. Usar el token obtenido
curl -X POST http://localhost:3000/api/test-email/basic \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_AQUI" \
  -d '{"to":"tu-email@gmail.com","subject":"Prueba cURL","message":"Test desde cURL"}'
```

---

## 🧪 **Testing de Integración Real**

### **Cancelar una Orden Real (con Email):**

```bash
PUT http://localhost:3000/api/admin/orders/123/cancel
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "reason": "Cliente solicitó cancelación",
  "customer_message": "Procesaremos el reembolso en 3-5 días hábiles.",
  "send_notification": true
}
```

> Este endpoint cancela una orden real Y envía el email automáticamente al cliente.

---

## 🎯 **Verificación de Resultados**

### **1. Revisa tu Bandeja de Entrada**

- Los emails deberían llegar en 1-2 minutos
- Revisa también la carpeta de **Spam/Correo no deseado**
- Los emails tienen diseño profesional y son responsivos

### **2. Revisa los Logs del Servidor**

En la consola deberías ver logs como:

```
✅ Email sent successfully via resend
📧 Order cancellation email sent to: customer@email.com
📊 Email service validation: OK
```

### **3. Dashboard de Resend (Opcional)**

- Ve a [resend.com/emails](https://resend.com/emails)
- Podrás ver el historial de emails enviados
- Estado de entrega y métricas

---

## ❗ **Solución de Problemas**

### **Error: "Email service not configured"**

```bash
# Verifica que tienes estas variables en .env:
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_xxx
EMAIL_FROM=ventas@cezetasolar.com
```

### **Error: "Invalid API key"**

- Verifica que copiaste la API key completa de Resend
- Debe empezar con `re_`
- No debe tener espacios extra

### **Error: "Testing endpoints disabled"**

```bash
# Agrega a tu .env:
NODE_ENV=development
ENABLE_EMAIL_TESTING=true
```

### **Error: "Unauthorized"**

- Verifica que hiciste login correctamente
- El token JWT debe ir en el header `Authorization: Bearer TOKEN`
- El usuario debe tener rol de admin

### **Emails no llegan:**

1. **Revisa Spam/Correo no deseado**
2. **Usa un email real** (Gmail, Outlook, etc.)
3. **Verifica los logs** del servidor
4. **Revisa el dashboard de Resend** para ver errores

---

## 🎉 **¡Listo para Producción!**

Una vez que las pruebas funcionen:

1. **Verifica tu dominio** en Resend (opcional pero recomendado)
2. **Cambia `NODE_ENV=production`** para deshabilitar testing
3. **El sistema funcionará automáticamente** en cancelaciones reales

¡El servicio de email está completamente funcional y listo! 🚀
