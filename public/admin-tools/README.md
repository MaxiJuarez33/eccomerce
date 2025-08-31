# 🛠️ Admin Tools - E-commerce Template

Esta carpeta contiene todas las herramientas de administración y testing para el sistema Cezeta.

## 📁 Estructura de Archivos

### 🎛️ Paneles de Administración

- **`../admin.html`** - Panel Maestro de Administración (Principal)

  - Centro de control completo
  - Acceso a todas las herramientas
  - Autenticación unificada
  - Interface principal para administradores

- **`../image-manager.html`** - Gestión de Imágenes de Productos
  - Asignación de carpetas de imágenes a productos
  - Visualización de productos sin imágenes
  - Operaciones CRUD de asignaciones
  - Interface de producción

### 🧪 Herramientas de Testing

- **`test-product-stock-management-api.html`** - Testing API de Productos

  - 23 endpoints de testing para productos y categorías
  - Operaciones CRUD completas
  - Autenticación de administrador
  - Interface modal flotante para respuestas

- **`test-image-management-api-v2.html`** - Testing API de Imágenes
  - Testing completo de gestión de imágenes
  - Verificación de disponibilidad de carpetas
  - Asignaciones automáticas y manuales
  - Estadísticas de testing

### 🗂️ Archivos Legacy

- **`admin-legacy.html`** - Panel de administración anterior (backup)

## 🌐 URLs de Acceso

### Desarrollo Local

- **Panel Principal**: `http://localhost:3000/admin`
- **Gestión de Imágenes**: `http://localhost:3000/image-manager.html`
- **Testing de Productos**: `http://localhost:3000/admin-tools/test-product-stock-management-api.html`
- **Testing de Imágenes**: `http://localhost:3000/admin-tools/test-image-management-api-v2.html`

### Producción

- **Panel Principal**: `https://api.cezetasolar.com/admin`
- **Gestión de Imágenes**: `https://api.cezetasolar.com/image-manager.html`
- **Testing de Productos**: `https://api.cezetasolar.com/admin-tools/test-product-stock-management-api.html`
- **Testing de Imágenes**: `https://api.cezetasolar.com/admin-tools/test-image-management-api-v2.html`

## 🔐 Autenticación

Todas las herramientas utilizan el mismo sistema de autenticación:

- **Email**: `admin@yourcompany.com`
- **Contraseña**: `admin123`
- **Token JWT**: Se almacena automáticamente en localStorage

## 🚀 Configuración Automática

Los archivos están configurados para detectar automáticamente el entorno:

```javascript
// Detección automática de entorno
const isLocalhost = window.location.hostname === "localhost";
const API_BASE = isLocalhost
  ? "http://localhost:3000/api" // Desarrollo
  : "https://api.yourcompany.com/api"; // Producción
```

## 📊 Funcionalidades por Herramienta

### Panel Maestro (`admin.html`)

- ✅ Autenticación unificada
- ✅ Acceso a todas las herramientas
- ✅ Estado del sistema
- ✅ Health check integrado
- ✅ Interface moderna y responsive

### Testing de Productos (`test-product-stock-management-api.html`)

- ✅ 23 endpoints de testing
- ✅ Dashboard de estadísticas
- ✅ Respuestas en modal flotante
- ✅ Autenticación administrativa
- ✅ Configuración dinámica de API

### Testing de Imágenes (`test-image-management-api-v2.html`)

- ✅ Testing completo de CRUD de imágenes
- ✅ Verificación de disponibilidad
- ✅ Asignaciones automáticas
- ✅ Estadísticas de pruebas
- ✅ Interface compacta y eficiente

### Gestión de Imágenes (`image-manager.html`)

- ✅ Interface de producción para imágenes
- ✅ Asignación manual y automática
- ✅ Visualización de productos sin imágenes
- ✅ Operaciones CRUD completas

## 🔧 Desarrollo y Mantenimiento

### Para agregar nuevas herramientas:

1. Crear el archivo HTML en `admin-tools/`
2. Usar la configuración automática de API
3. Agregar enlace en el panel maestro
4. Documentar en este README

### Para actualizar URLs de producción:

1. Cambiar la URL en la detección automática
2. Verificar que todas las herramientas funcionen
3. Probar en ambos entornos

## 📝 Notas de Producción

- ✅ **CORS configurado** para desarrollo y producción
- ✅ **URLs dinámicas** según el entorno
- ✅ **Autenticación unificada** en todas las herramientas
- ✅ **Interface responsive** para todos los dispositivos
- ✅ **Logging completo** para debugging

## 🆘 Troubleshooting

### Problemas comunes:

1. **Error CORS**: Verificar configuración en `src/app.ts`
2. **API no responde**: Verificar que el servidor esté corriendo
3. **Autenticación falla**: Verificar credenciales y estado del JWT
4. **URLs incorrectas**: Verificar detección automática de entorno

### Comandos útiles:

```bash
# Reiniciar servidor de desarrollo
npm run dev

# Verificar estado del servidor
curl http://localhost:3000/health

# Testing de CORS
curl -X OPTIONS http://localhost:3000/api/auth/login -H "Origin: http://localhost:3000" --verbose
```

---

**Versión**: v1.0  
**Última actualización**: 8 de Junio, 2025  
**Desarrollado para**: Sistema Cezeta
