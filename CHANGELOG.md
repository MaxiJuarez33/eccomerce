# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y SemVer.

## [Unreleased]

### Added

- Product controller cache behavior tests: `product.controller.cache.test.ts` validating cache miss/hit for `getProducts` and `getCategories`.
- Product controller error path tests: `product.controller.errors.test.ts` covering repository error propagation in create/update/delete.

### Changed

- Replaced corrupted legacy mixed Supabase/product test with clean repository-based `product.controller.test.ts`.
- Ensured `res.locals` initialization in product tests preventing runtime errors when assigning `cacheHit`.

### Fixed

- Eliminated reappearing legacy test content causing TypeScript compile explosions.
- Guarded missing price scenario earlier in payment flow (previous task) – ensures domain error raised before DB insert.

### Removed

- Eliminated entire admin frontend bundle (`public/admin.html`, `public/image-manager.html`, `public/admin-tools/*`, `public/js/auth-utils.js`) — panel se distribuirá como producto separado. Se reemplazaron rutas `/admin*` por respuesta 410 controlada.

### Added

- Validación de entorno avanzada (`npm run env:check`)
- Hardening de seguridad (rate limits granulares, Permissions-Policy, sanitizer, métricas protegidas)
- Smoke tests extendidos (wishlist, cart, payment mock lifecycle)
- Tipado de filas DB (`Db*Row`) y dominio de pagos
- Reescritura README estructurado
- Scripts/archivos de packaging iniciales (LICENSE placeholder, CONTRIBUTING, CHANGELOG)

### Changed

- Unificación de respuestas API y formatos de error
- Refactor de controladores de pago y repos clave

### Security

- CSP reforzada, token redaction parcial, content-type enforcement opcional

## 1.2.0 - 2025-06-21

### Added

- Checkout transparente MercadoPago (items individuales + envío separado)

### Changed

- Visualización de line items para mayor claridad

## 1.1.0 - 2025-06-18

### Added

- Validación de usuarios eliminados en middleware auth (`USER_NOT_FOUND`)

### Changed

- Mejora en sincronización de roles en cada request autenticado

## 1.0.0 - 2025-05-??

### Added

- Release inicial del template e-commerce base
