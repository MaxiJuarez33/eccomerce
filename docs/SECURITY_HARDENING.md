# Security Hardening Checklist (Workstream 6)

Fecha: 2025-09-13
Estado: En progreso (extensión post baseline: refresh tokens, HSTS opcional, security.txt, verificación firma webhook parcial)

## 1. Middleware & Infra

- [x] Helmet habilitado
- [x] CSP baseline (self, img data/blob/https, object-src none, frame-ancestors none)
- [x] Referrer Policy (same-origin)
- [x] Cross Origin Opener/Resource Policy
- [x] Deshabilitado x-powered-by
- [x] Compresión con filtro
- [x] Body limit 10mb
- [x] Sanitización de payload (prototype pollution keys)
- [x] Content-Type enforcement (ENFORCE_JSON_CONTENT_TYPE)
- [x] Protección /metrics (allowlist + limiter configurables)

## 2. Rate Limiting

- [x] Global API limiter
- [x] Products listing limiter
- [x] Auth dual limiter (strict + window)
- [x] Webhook limiter
- [x] Contact limiter (default 5/min) - env overrides: CONTACT_RATE_LIMIT_MAX / CONTACT_RATE_LIMIT_WINDOW_MS
- [x] Cart limiter (default 120 / 15min) - env overrides: CART_RATE_LIMIT_MAX / CART_RATE_LIMIT_WINDOW_MS

## 3. Autenticación & Autorización

- [x] JWT verificación + cache usuario
- [x] requireAdmin middleware
- [x] Refresh tokens implementados (`/auth/refresh`) con `token_version` para invalidación global
- [x] Logout incrementa `token_version` (revocación efectiva)
- [ ] Lista blanca / persistencia de refresh específicos (no necesario aún)

## 4. Validación de Input

- [x] Auth DTOs
- [x] Products DTOs (create/update)
- [x] Categories DTOs
- [x] Orders DTO create
- [x] Address CRUD DTOs
- [x] Cart & Wishlist DTOs
- [x] Contact DTOs
- [x] Payments (intent/refund)
- [~] Webhook firma validación multi-proveedor (capa añadida, falta implementación criptográfica Stripe/PayPal real)

## 5. Logging & PII

- [x] No logging de password
- [x] Emails sólo en eventos de autenticación críticos
- [x] Debug de cuerpo sólo en development
- [x] Redacción parcial de Authorization (prefijo+"..."+sufijo) en todos los logs

## 6. RLS (Row Level Security)

- [x] RLS habilitado tablas críticas
- [x] Políticas optimizadas (archivo: `database/optimizations/02-rls-security-policies.sql`)
- [x] Catálogo lectura pública segura
- [x] Eliminación de políticas duplicadas

## 7. Headers Adicionales Recomendados

- [x] Strict-Transport-Security (condicional `ENABLE_HSTS` y sólo producción)
- [x] Permissions-Policy restrictiva aplicada (camera, microphone, geolocation, payment, usb bloqueados)
- [ ] Documentar postura sobre Expect-CT (deprecated)

## 8. Emails / Notificaciones

- [x] Plantillas desacopladas
- [ ] Firmar enlaces sensibles (password reset futuro)

## 9. Observabilidad

- [x] requestId
- [x] Métricas básicas
- [ ] Alerting externo (futuro)

## 10. Próximas Mejoras (Backlog Actualizado)

- Firma criptográfica real Stripe (`constructEvent`) y PayPal/MP si soportan header
- Persistencia granular de refresh tokens (revocación selectiva por dispositivo)
- Protección CSRF: documentar no aplicable (stateless) salvo futuros endpoints cookie-based
- Hashing reforzado configurable (cost factor dinámico)
- Alerting externo / SIEM integración
- Expect-CT documentación (motivo de omisión)
- Hardening adicional: limitación Accept header / sobrecarga de JSON parser
- OpenAPI specs actualización endpoints refresh/logout & webhook
- Email links firmados (password reset futuro)
- Estrategia rotación de secrets (JWT) documentada

---

Actualizar esta checklist conforme se cierren acciones. Forma parte del cierre del Workstream 6.
