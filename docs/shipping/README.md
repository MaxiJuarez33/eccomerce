# Documentación - Funcionalidad de Envío

Esta carpeta contiene toda la documentación relacionada con la implementación de la funcionalidad de envío gratuito y cálculo de costos de shipping.

## Archivos

### `SHIPPING-READY-FOR-PRODUCTION.md`

- **Descripción**: Resumen final de la funcionalidad implementada y lista para producción
- **Contenido**: Lógica de negocio, endpoints, comportamiento actual
- **Estado**: ✅ Implementado y listo para usar

### `SHIPPING_FIELDS_IMPLEMENTATION.md`

- **Descripción**: Documentación técnica detallada de la implementación
- **Contenido**: Campos de base de datos, cambios en controladores, DTOs
- **Estado**: ✅ Implementado

## Funcionalidad Implementada

- ✅ Envío gratuito para compras >= 50,000 ARS
- ✅ Campos: `shipping_threshold`, `shipping_cost`, `shipping_amount`
- ✅ Lógica automática de cálculo de costos
- ✅ Preparado para integración futura con proveedores de envío

## Ubicación del Código

- **Controlador**: `src/controllers/order.controller.ts`
- **DTOs**: `src/dto/order.dto.ts`
- **Base de datos**: Tabla `orders` con campos de shipping
