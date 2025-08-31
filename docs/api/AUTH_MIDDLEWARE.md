# Middleware de Autenticación - Cezeta Solar

## Descripción General

El sistema de autenticación utiliza JWT tokens y valida automáticamente la existencia del usuario en cada petición autenticada.

## Middlewares Disponibles

### 1. `authenticate` - Autenticación Obligatoria

**Ubicación:** `src/middleware/auth.middleware.ts`

**Funcionalidad:**

- Valida el JWT token del header `Authorization`
- Verifica que el usuario aún existe en la base de datos
- Actualiza los datos del usuario desde la DB (importante para cambios de rol admin)
- Retorna error `401` si el token falta, es inválido, o el usuario no existe

**Uso:**

```typescript
import { authenticate } from "../middleware/auth.middleware";

router.get("/profile", authenticate, profileController);
```

**Códigos de Error:**

- `TOKEN_MISSING`: No se proporcionó el header Authorization
- `TOKEN_INVALID`: Token malformado, expirado o inválido
- `USER_NOT_FOUND`: Usuario eliminado de la base de datos

### 2. `requireAdmin` - Verificación de Permisos Admin

**Dependencias:** Requiere que `authenticate` se ejecute primero

**Funcionalidad:**

- Verifica que `req.user.isAdmin` sea `true`
- Retorna error `403` si el usuario no es admin

**Uso:**

```typescript
router.delete("/products/:id", authenticate, requireAdmin, deleteProduct);
```

**Códigos de Error:**

- `AUTH_REQUIRED`: No hay usuario autenticado
- `ADMIN_REQUIRED`: Usuario sin permisos de administrador

### 3. `optionalAuth` - Autenticación Opcional

**Funcionalidad:**

- No retorna errores si no hay token
- Si hay token válido y usuario existe, asigna `req.user`
- Si hay token pero usuario no existe, continúa sin `req.user`
- Útil para endpoints que funcionan con y sin autenticación

**Uso:**

```typescript
router.get("/products", optionalAuth, getProducts); // Puede mostrar precios diferentes si está logueado
```

## Validación de Usuario Eliminado

### ⚠️ Comportamiento Crítico

Cada vez que se ejecuta un middleware de autenticación, se verifica que el usuario aún existe en la base de datos:

```sql
SELECT id, email, is_admin
FROM users
WHERE id = ${decoded.id}
```

### Casos de Uso

**Escenario 1: Usuario Normal**

```
Token válido + Usuario existe → ✅ req.user asignado, continúa
```

**Escenario 2: Usuario Eliminado**

```
Token válido + Usuario no existe → ❌ 401 USER_NOT_FOUND
```

**Escenario 3: Token Inválido**

```
Token expirado/malformado → ❌ 401 TOKEN_INVALID
```

### Manejo en Frontend

Cuando el frontend recibe un `401` con código `USER_NOT_FOUND`, debe:

1. **Limpiar tokens** del localStorage/sessionStorage
2. **Mostrar mensaje apropiado** ("Tu cuenta ya no está disponible")
3. **Redirigir al login**
4. **No intentar renovar el token** (porque la cuenta no existe)

```typescript
// Ejemplo de manejo en frontend
if (error.status === 401 && error.data?.error?.code === "USER_NOT_FOUND") {
  localStorage.removeItem("token");
  showMessage(
    "Tu cuenta ya no está disponible. Por favor, contacta al soporte."
  );
  router.push("/login");
}
```

## Actualización Automática de Datos

### Beneficio Adicional

Además de validar la existencia, el middleware actualiza automáticamente los datos del usuario desde la DB:

```typescript
req.user = {
  id: user.id,
  email: user.email,
  isAdmin: user.is_admin, // ← Siempre actualizado desde la DB
};
```

**¿Por qué es importante?**

- Si un administrador cambia el rol de un usuario, el cambio se refleja inmediatamente
- No es necesario que el usuario haga logout/login para ver el cambio
- Evita problemas de permisos obsoletos

## Integración con Controladores

### Acceso a Usuario Autenticado

En cualquier controlador que use `authenticate`:

```typescript
export const getProfile = async (req: AuthenticatedRequest, res: Response) => {
  // req.user siempre estará disponible y actualizado
  const { id, email, isAdmin } = req.user!;

  // Los datos vienen directamente de la DB, no del token
  console.log(`Usuario ${email} (Admin: ${isAdmin})`);
};
```

### Tipo TypeScript

```typescript
interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    isAdmin: boolean;
  };
}
```

## Consideraciones de Performance

### Consulta por Request

- **Impacto:** Una consulta SQL adicional por request autenticado
- **Justificación:** Necesaria para seguridad y consistencia
- **Optimización:** Consulta simple con índice en `users.id`

### Caching Futuro

Si el rendimiento se convierte en problema, se podría implementar:

- Cache Redis con TTL corto (5-10 minutos)
- Invalidación de cache al modificar usuarios
- Headers `X-User-Cache-Version` para forzar validación

## Testing

### Casos de Prueba Cubiertos

1. ✅ Token válido con usuario existente
2. ✅ Token válido con usuario eliminado
3. ✅ Token expirado
4. ✅ Token malformado
5. ✅ Sin token (cuando es requerido)
6. ✅ Sin token (cuando es opcional)
7. ✅ Usuario normal accediendo a endpoint admin
8. ✅ Actualización automática de rol admin

### Comandos de Testing

```bash
# Tests unitarios del middleware
npm test -- auth.middleware.test.ts

# Tests de integración
npm test -- integration/auth.test.ts
```

---

## Changelog

### v1.1.0 - Validación de Usuario Eliminado

- ✅ Agregada verificación automática de existencia de usuario
- ✅ Nuevo código de error `USER_NOT_FOUND`
- ✅ Actualización automática de datos de usuario desde DB
- ✅ Documentación completa del comportamiento

### v1.0.0 - Implementación Inicial

- JWT authentication con middleware básico
- Separación de `authenticate` y `requireAdmin`
- Autenticación opcional con `optionalAuth`
