# Documentación v2 - Nuevas Funcionalidades

## 📋 Índice

1. [Índice de Nuevas Funcionalidades](#índice-de-nuevas-funcionalidades)
2. [Estados de Implementación](#estados-de-implementación)
3. [Testing](#testing)
4. [Desarrollo](#desarrollo)

## Índice de Nuevas Funcionalidades

### 1. [🚚 Funcionalidad de Envío (Shipping)](./shipping.md)

- Envío gratuito automático
- Cálculo dinámico de costos
- Campos: `shipping_threshold`, `shipping_cost`, `shipping_amount`

### 2. [📦 Gestión Manual de Envíos](./shipping-management-api.md)

- Sistema de gestión manual de envíos (reemplaza Andreani)
- Control de estados: `pending_payment` → `paid` → `preparing` → `dispatched` → `shipped`
- Dashboard admin con métricas de envío
- Endpoints completos para administración de pedidos

### 3. [📞 Endpoints de Contacto](./contact-endpoints.md)

- Sistema de contacto completo
- Envío de emails automático
- Gestión de consultas

### 4. [👥 Admin - Gestión de Órdenes](./admin-orders.md)

- Endpoints administrativos para órdenes
- Gestión completa del ciclo de vida
- Permisos y autenticación admin

### 5. [💖 Wishlist (Lista de Deseos)](./wishlist-endpoints.md) 🎉 **NUEVO**

- Sistema completo de lista de deseos
- Agregar/eliminar productos
- Vista de productos guardados
- Funcionalidad individual por usuario

### 6. [📧 Integración Resend Email Service](./resend-email.md) ✨ NEW

- Servicio de emails mejorado con **automatización activa**
- **Email de agradecimiento automático** al crear órdenes
- Templates personalizados y responsive
- Configuración y uso en producción

### 7. [💳 Experiencia de Usuario en MercadoPago](./mercadopago-ux.md) 🎉 **NUEVO**

- **Visualización individual de productos** en MercadoPago
- **Envío siempre visible** (gratis o con costo)
- **Transparencia total** en el checkout
- **Formato mejorado**: `Producto X1`, `Producto X2`, etc.

### 8. [📁 Carpetas de Imágenes Dinámicas](./dynamic-image-folders.md) 🎉 **RECIÉN IMPLEMENTADO**

- **Endpoint dinámico** para carpetas de imágenes
- **Conteos reales** desde base de datos
- **Función RPC optimizada** con fallback manual
- **Eliminación de listas estáticas**

### 9. [🔒 Security Fix: Admin Endpoints](./admin-security-fix.md) 🚨 **CRÍTICO - BREAKING CHANGE**

- **Vulnerabilidades críticas** corregidas en endpoints admin
- **Autenticación requerida** para gestión de imágenes y contactos
- **Breaking change** que requiere actualización del frontend
- **Guía completa** para desarrolladores frontend

## Resumen de Cambios v2

### ⚡ **Funcionalidades Agregadas**

- ✅ Sistema de envío gratuito automático
- ✅ Gestión manual de envíos (reemplaza Andreani)
- ✅ Endpoints de contacto con email
- ✅ Panel administrativo para órdenes
- ✅ Sistema de wishlist (lista de deseos)
- ✅ **Email de agradecimiento automático al crear órdenes** 🎉
- ✅ **Email de confirmación automático al aprobar pago** 🎉
- ✅ Servicio de emails Resend integrado
- ✅ **Mejora UX en MercadoPago con productos individuales** 🎉
- ✅ **Carpetas de imágenes dinámicas con BD como fuente de verdad** 🎉
- 🔒 **Security fix crítico en endpoints admin** 🚨

### 🔧 **Mejoras Técnicas**

- ✅ Validaciones mejoradas
- ✅ Manejo de errores optimizado
- ✅ Logs de producción limpios
- ✅ Documentación completa
- ✅ **Checkout transparente en MercadoPago**
- 🔒 **Invalidación de cache en operaciones CRUD** (bug fix)
- 🔒 **Autenticación admin obligatoria** (security fix)

### 📋 **Compatibilidad**

- ✅ Retrocompatible con frontend actual
- ✅ No requiere cambios en endpoints existentes
- ✅ Configuración opcional de nuevas funcionalidades

## Uso Rápido

Para implementar las nuevas funcionalidades, revisar cada documento específico que contiene:

- **Endpoints**: URL, método, headers requeridos
- **Autenticación**: Tokens necesarios, permisos
- **Request Body**: Estructura JSON requerida
- **Responses**: Formatos de respuesta exitosa y errores
- **Ejemplos**: Casos de uso prácticos

---

_Documentación creada para versión backend v2.0_
