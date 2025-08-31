# 🔒 Security Fix: Admin Endpoints Authentication

## Resumen de Cambios

Se identificaron y corrigieron vulnerabilidades críticas de seguridad en endpoints administrativos que **no tenían autenticación** o tenían **autenticación insuficiente**. Esto es un **breaking change** que afecta al frontend.

## 🚨 Endpoints Afectados

### 1. **Image Management** (Crítico)

**Problema anterior**: Endpoints admin sin autenticación  
**Estado actual**: Requieren token admin válido

| Endpoint                           | Método | Antes       | Ahora             |
| ---------------------------------- | ------ | ----------- | ----------------- |
| `/api/images/assign/{productId}`   | POST   | ❌ Sin auth | 🔒 Admin required |
| `/api/images/update/{productId}`   | PUT    | ❌ Sin auth | 🔒 Admin required |
| `/api/images/unassign/{productId}` | DELETE | ❌ Sin auth | 🔒 Admin required |
| `/api/images/product/{productId}`  | DELETE | ❌ Sin auth | 🔒 Admin required |
| `/api/images/folders/create`       | POST   | ❌ Sin auth | 🔒 Admin required |

### 2. **Contact Messages** (Crítico)

**Problema anterior**: Cualquier usuario autenticado podía ver todos los mensajes  
**Estado actual**: Solo administradores

| Endpoint                                 | Método | Antes       | Ahora         |
| ---------------------------------------- | ------ | ----------- | ------------- |
| `/api/contact/admin/messages`            | GET    | ✅ Any user | 🔒 Admin only |
| `/api/contact/admin/messages/{id}`       | GET    | ✅ Any user | 🔒 Admin only |
| `/api/contact/admin/messages/{id}`       | PUT    | ✅ Any user | 🔒 Admin only |
| `/api/contact/admin/messages/{id}/reply` | POST   | ✅ Any user | 🔒 Admin only |

## 📋 Endpoints Sin Cambios (Públicos)

Estos endpoints siguen siendo **públicos** sin autenticación:

| Endpoint                                  | Método | Descripción                        |
| ----------------------------------------- | ------ | ---------------------------------- |
| `/api/images/folders`                     | GET    | Listar carpetas (público)          |
| `/api/images/assignments`                 | GET    | Ver asignaciones (público)         |
| `/api/images/products/unassigned`         | GET    | Productos sin imágenes (público)   |
| `/api/images/folders/{name}/availability` | GET    | Verificar disponibilidad (público) |
| `/api/images/folders/suggest`             | POST   | Sugerir nombre (público)           |

## 🔧 Cambios Requeridos en Frontend

### 1. **Agregar Headers de Autorización**

Todos los endpoints marcados como "Admin required" ahora **REQUIEREN**:

```javascript
// Headers requeridos para endpoints admin
const headers = {
  Authorization: `Bearer ${adminToken}`,
  "Content-Type": "application/json",
};

// Ejemplo de uso
const response = await fetch("/api/images/assign/123", {
  method: "POST",
  headers: headers,
  body: JSON.stringify({
    imageFolder: "lx450_4g",
    image_format: "jpeg",
  }),
});
```

### 2. **Verificar Token Admin**

Antes de llamar endpoints admin, verificar que el usuario tiene permisos:

```javascript
// Verificar si el usuario es admin
const user = getCurrentUser(); // Función para obtener usuario actual
if (!user.isAdmin) {
  console.error("Access denied: Admin privileges required");
  redirectToLogin();
  return;
}

// Solo entonces hacer la llamada
await callAdminEndpoint();
```

### 3. **Manejo de Errores de Autorización**

Los endpoints ahora pueden devolver estos errores:

```javascript
// Nuevos códigos de error a manejar
const handleAdminApiCall = async () => {
  try {
    const response = await fetch("/api/images/assign/123", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      switch (response.status) {
        case 401:
          if (result.error?.code === "TOKEN_MISSING") {
            console.error("Token required for admin endpoint");
            redirectToLogin();
          } else if (result.error?.code === "TOKEN_INVALID") {
            console.error("Invalid or expired token");
            clearTokens();
            redirectToLogin();
          } else if (result.error?.code === "USER_NOT_FOUND") {
            console.error("User account no longer exists");
            clearTokens();
            redirectToLogin();
          }
          break;

        case 403:
          if (result.error?.code === "ADMIN_REQUIRED") {
            console.error("Admin privileges required");
            showErrorMessage("You need admin privileges for this action");
          }
          break;

        default:
          console.error("API error:", result.error?.message);
      }
      return;
    }

    // Manejar respuesta exitosa
    console.log("Admin action successful:", result);
  } catch (error) {
    console.error("Network error:", error);
  }
};
```

## 🧪 Testing de Compatibilidad

### Endpoints que DEBEN Fallar Sin Token Admin

```bash
# Estos deben devolver 401/403
curl -X POST http://localhost:3000/api/images/assign/1
curl -X GET http://localhost:3000/api/contact/admin/messages
```

### Endpoints que DEBEN Funcionar Sin Token

```bash
# Estos deben funcionar normalmente
curl http://localhost:3000/api/images/folders
curl http://localhost:3000/api/images/assignments
```

### Endpoints que DEBEN Funcionar Con Token Admin

```bash
# Con token admin válido
curl -X POST http://localhost:3000/api/images/assign/1 \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{"imageFolder": "test", "image_format": "jpeg"}'
```

## 📝 Checklist para Frontend

### ✅ **Image Management**

- [ ] Verificar que gestión de imágenes requiere login admin
- [ ] Agregar headers de autorización a requests de modificación
- [ ] Mantener funcionalidad de lectura sin autenticación
- [ ] Manejar errores 401/403 apropiadamente

### ✅ **Contact Admin**

- [ ] Verificar que panel admin de contactos requiere permisos admin
- [ ] Actualizar llamadas a `/api/contact/admin/*` con token admin
- [ ] Agregar validación de permisos antes de mostrar panel admin
- [ ] Implementar manejo de errores de autorización

### ✅ **Error Handling**

- [ ] Implementar manejo de `TOKEN_MISSING` (401)
- [ ] Implementar manejo de `TOKEN_INVALID` (401)
- [ ] Implementar manejo de `USER_NOT_FOUND` (401)
- [ ] Implementar manejo de `ADMIN_REQUIRED` (403)
- [ ] Redirigir al login en casos apropiados

## 🎯 Credenciales Admin para Testing

Para probar los endpoints admin, usar estas credenciales:

```json
{
  "email": "admin@cezeta.com",
  "password": "admin123"
}
```

## 📞 Soporte

Si encuentras problemas con:

- **Endpoints que funcionaban sin token**: Revisar si el endpoint debe ser admin-only
- **Errores 403 con usuario admin**: Verificar que el token sea válido y actual
- **Inconsistencias**: Revisar que el usuario tenga `isAdmin: true` en la respuesta del login

---

**Estado**: ✅ **Implementado y funcionando**  
**Prioridad**: 🔴 **Crítica** - Requiere actualización inmediata del frontend  
**Backward compatibility**: ❌ **Breaking change** - Frontend debe actualizarse
