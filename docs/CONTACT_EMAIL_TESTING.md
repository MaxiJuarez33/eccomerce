# 📧 Testing del Sistema de Contacto con Emails

## 🧪 Prueba rápida del contacto

### **Endpoint para probar:**

```bash
POST /api/contact
Content-Type: application/json

{
  "first_name": "Juan",
  "last_name": "Pérez",
  "email": "juan.perez@gmail.com",  "phone": "+54 9 11 1234-5678",
  "company": "Mi Empresa SRL",
  "inquiry_type": "cotizacion",
  "message": "Hola, me interesa conocer más sobre sus paneles solares para una instalación residencial de aproximadamente 100m2. ¿Podrían enviarme una cotización?"
}
```

### **Comando PowerShell:**

```powershell
curl -X POST "https://cezeta-v1-production.up.railway.app/api/contact" `
-H "Content-Type: application/json" `
-d '{
  "first_name": "Juan",
  "last_name": "Pérez",
  "email": "tu-email-de-prueba@gmail.com",
  "phone": "+54 9 11 1234-5678",
  "company": "Empresa Test",
  "inquiry_type": "Cotización",
  "message": "Mensaje de prueba del sistema de contacto con emails"
}'
```

## 📬 ¿Qué va a pasar?

### **1. Se guarda en la base de datos**

- El mensaje se almacena en la tabla `contact_messages`
- Se asigna un ID único al mensaje

### **2. Se envían 2 emails automáticamente:**

#### **📧 Email 1: Al equipo de ventas (ventas@cezetasolar.com)**

- **Asunto:** "Nuevo mensaje de contacto - Solicitar cotización"
- **Contenido:** Información completa del cliente y mensaje
- **Incluye:** Datos de contacto, tipo de consulta, link al panel admin

#### **📧 Email 2: Confirmación al cliente**

- **Asunto:** "Confirmación de mensaje recibido - Cezeta Solar"
- **Contenido:** Confirmación de recepción y próximos pasos
- **Incluye:** Datos de contacto, tiempo de respuesta estimado

## 🔍 Cómo verificar que funciona:

### **1. Respuesta del endpoint:**

```json
{
  "success": true,
  "data": {
    "id": 123,
    "message": "Su mensaje ha sido enviado correctamente...",
    "emailNotifications": {
      "salesTeamNotified": true,
      "customerConfirmationSent": true
    }
  }
}
```

### **2. Logs en Railway:**

Buscar mensajes como:

```
✅ Contact message created successfully: 123
📧 Sending contact notification email for message #123
📧 Sending contact confirmation email to juan.perez@gmail.com
✅ Contact notification email sent to sales team
✅ Contact confirmation email sent to customer
```

### **3. Verificar emails:**

- **ventas@cezetasolar.com** debería recibir la notificación
- **El email del cliente** debería recibir la confirmación

## ⚠️ Variables de entorno necesarias:

Asegúrate de tener en Railway:

```bash
RESEND_API_KEY=re_tu_key
EMAIL_FROM=tu_email_from_verificado
EMAIL_FROM_NAME=Cezeta Solar
```

## 🎯 ¡Listo para usar en producción!

Una vez que pruebes y funcione:

- El formulario de contacto del frontend ya enviará emails automáticamente
- El equipo de ventas será notificado de cada consulta
- Los clientes recibirán confirmación automática

¡El sistema está completo! 🚀
