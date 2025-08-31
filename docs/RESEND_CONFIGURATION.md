# 🔧 Guía de configuración de Resend para E-commerce Template

## ⚠️ Problemas comunes y soluciones

### 1. **Dominio no verificado**

**Problema más común**: El email FROM debe ser de un dominio verificado en Resend.

**Solución**:

1. Ve a [Resend Dashboard > Domains](https://resend.com/domains)
2. Agrega tu dominio: `cezetasolar.com`
3. Configura los registros DNS que te proporciona Resend
4. Espera a que se verifique (puede tomar hasta 24 horas)

**Configuración recomendada**:

```bash
EMAIL_FROM=noreply@cezetasolar.com
EMAIL_FROM_NAME=Cezeta Solar
EMAIL_REPLY_TO=ventas@cezetasolar.com
```

### 2. **API Key incorrecta o expirada**

**Verificar**:

1. Ve a [Resend Dashboard > API Keys](https://resend.com/api-keys)
2. Confirma que la key empiece con `re_`
3. Revisa los permisos de la key (debe tener "Send emails")

### 3. **Configuración temporal para testing**

Si no puedes verificar dominio inmediatamente, usa el dominio sandbox:

```bash
EMAIL_FROM=onboarding@resend.dev
EMAIL_FROM_NAME=Cezeta Solar (Test)
```

**⚠️ Nota**: `onboarding@resend.dev` solo funciona para testing y envía emails solo a la cuenta que creó la API key.

### 4. **Variables de entorno en Railway**

Asegúrate de tener configuradas en Railway:

```bash
RESEND_API_KEY=re_your_actual_api_key_here
EMAIL_PROVIDER=resend
EMAIL_FROM=noreply@cezetasolar.com
EMAIL_FROM_NAME=Cezeta Solar
EMAIL_ENABLE_LOGGING=true
```

### 5. **Verificar estado del servicio**

1. Ve a [Resend Status](https://status.resend.com)
2. Revisa si hay problemas del servicio

### 6. **Verificar logs en Resend Dashboard**

1. Ve a [Resend Dashboard > Logs](https://resend.com/logs)
2. Busca intentos de envío fallidos
3. Revisa los códigos de error específicos

## 🧪 Testing paso a paso

### Paso 1: Configurar dominio sandbox (inmediato)

```bash
# En Railway, configurar:
EMAIL_FROM=onboarding@resend.dev
RESEND_API_KEY=re_your_key
```

### Paso 2: Probar cancelación de orden

```bash
curl -X PUT "https://cezeta-v1-production.up.railway.app/api/admin/orders/113/cancel" \
-H "Authorization: Bearer your_token" \
-H "Content-Type: application/json" \
-d '{
  "reason": "Prueba email",
  "customerMessage": "Email de prueba"
}'
```

### Paso 3: Verificar logs en Railway

Buscar mensajes como:

- `📧 Sending email via Resend`
- `✅ Email sent successfully`
- `❌ Resend email failed`

### Paso 4: Configurar dominio real

1. Agregar `cezetasolar.com` en Resend
2. Configurar DNS
3. Cambiar `EMAIL_FROM=noreply@cezetasolar.com`

## 🆘 Si sigue fallando

### Revisar respuesta de Resend API

El error específico está en `result.error.message`. Códigos comunes:

- **403**: API key inválida o sin permisos
- **422**: Email FROM no verificado
- **429**: Rate limit excedido
- **400**: Formato de email inválido

### Contactar soporte

Si nada funciona:

1. Ve a [Resend Support](https://resend.com/support)
2. Incluye tu API key (primeros 10 caracteres)
3. Incluye el dominio que intentas usar
4. Incluye logs de error específicos

## ✅ Configuración final recomendada

```bash
# Variables de entorno para Railway
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxx
EMAIL_PROVIDER=resend
EMAIL_FROM=noreply@cezetasolar.com
EMAIL_FROM_NAME=Cezeta Solar
EMAIL_REPLY_TO=ventas@cezetasolar.com
EMAIL_ENABLE_LOGGING=true

# Para testing temporal
EMAIL_FROM=onboarding@resend.dev
```
