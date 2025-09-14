## Plan de Finalización del Template E‑Commerce

Fecha: 2025-09-12  
Estado Base: Lint sin errores (solo warnings ignorados), capas núcleo tipadas, respuestas unificadas para productos / categorías / órdenes, OpenAPI parcial (falta Auth / Wishlist / Payments / Error estándar), documentación dispersa.

### 1. Objetivo

Cerrar el conjunto mínimo profesional para publicar / vender el template: consistencia de respuestas, documentación completa, tipado crítico, seguridad base, pruebas mínimas end‑to‑end, empaquetado y experiencia de onboarding limpia.

### 2. Alcance (In / Out)

IN: Controladores expuestos, OpenAPI, respuesta de errores estándar, tipado de superficie pública, flujo principal de pedido, documentación de despliegue, validación de entorno, hardening básico de seguridad, packaging.  
OUT (posponer): Refactor interno exhaustivo de todos los any residuales en capas profundas, optimizaciones de performance avanzadas, dashboards UI, migraciones de DB adicionales no críticas.

### 3. Workstreams (Resumen)

1. Unify remaining response shapes | Completado
2. Expand OpenAPI coverage | Completado
3. Standardize error codes | Completado
4. Payment & webhook typing | Completado
5. Repository/service typing pass (focalizado) | Completed
6. Security hardening review | Completed
7. Integration smoke tests | Completado
8. Environment validation script | Completado
9. Documentation polish pack | Completado
10. Template packaging tasks | Completado

### 4. Secuencia Recomendada (Dependencias / Flujo)

1 → 2 → 3 son encadenados (unificar respuesta antes de documentar y estandarizar códigos).  
4 y 5 pueden correr en paralelo tras 3 (tipado sobre interfaz ya estable).  
6 depende de 2 y 3 para validar cabeceras y errores uniformes.  
7 se implementa tras 1–3 (necesita respuestas definitivas).  
8 puede hacerse en paralelo con 9.  
10 es final (usa artefactos de 2, 3, 8, 9).

### 5. Detalle de Cada Workstream (Objetivo, Acciones, Criterios de Aceptación)

#### 1. Unify remaining response shapes

Objetivo: Toda ruta pública/admin devuelve `success`, `data` (o `error`) y opcional `meta`.  
Acciones: Revisar controladores Auth, Wishlist, Cart, Payment, Shipping; reemplazar respuestas manuales por `buildSingleResponse` / `buildPaginatedResponse`.  
Aceptación: 0 usos de `res.json({ ... suelto ... })` fuera de los builders (excepto health).

#### 2. Expand OpenAPI coverage

Objetivo: 100% endpoints presentes con ejemplos de éxito y error.  
Acciones: Agregar schemas: `AuthLogin`, `AuthRegister`, `AuthTokenRefresh`, `WishlistItem`, `CartItem`, `PaymentInit`, `PaymentWebhook`, `StandardError`.  
Aceptación: Generación de spec produce todas las rutas; ejemplos visibles en swagger-ui (GET /docs).

#### 3. Standardize error codes

Objetivo: Catálogo central de códigos (`src/types/error-codes.ts`).  
Acciones: Crear enum/map (ej: `AUTH_INVALID_CREDENTIALS`, `ORDER_NOT_FOUND`, `PAYMENT_SIGNATURE_INVALID`). Reemplazar literales en middlewares y servicios. Incluir sección en README y OpenAPI `components.responses`.  
Aceptación: Búsqueda de strings ad-hoc críticos (regex listas en doc interno) no devuelven coincidencias fuera del mapa.

#### 4. Payment & webhook typing (Completado)

Objetivo: Eliminar `any` en flujos de pago para evitar regresiones.  
Acciones realizadas: Creado `payment-domain.ts` (PaymentDBRecord, ProviderVerificationResult, RefundRequestBody, UnifiedWebhookEvent, RefundReason). Refactor de controladores (`payment-abstraction`, `mercadopago`, `webhook`) eliminando `any` superficiales, coerción numérica segura, normalización de webhook y refund reason mapping.  
Aceptación alcanzada: Controladores clave sin `any` visibles; webhook tipado y preparado para multi-proveedor.

#### 5. Repository/service typing pass (focalizado)

Objetivo: Reducir ruido en repos clave (product, order, user).  
Acciones: Introducir tipos `DbProductRow`, `DbOrderRow` (mapeo 1:1 con columnas); tipar métodos de repos y firmas de servicios que los consumen.  
Aceptación: Eliminación de `any` en firmas públicas y retorno estrictamente tipado en repos seleccionados.

#### 6. Security hardening review

Objetivo: Credenciales y headers base listos para producción.  
Acciones: Verificar `helmet` configuración (CSP opcional baseline), rate limiter aplicado a auth y webhooks, sanitización/validation de input crítico, revisar logs de PII, confirmar RLS (referenciar docs DB).  
Aceptación: Checklist `docs/shipping/PRODUCTION-READY-CHECKLIST.md` extendida y marcada; ningún endpoint crítico sin validación de entrada.

#### 7. Integration smoke tests

Objetivo: Validar flujo vertical mínimo.  
Acciones: Test Jest: listar productos -> crear orden -> cancelar orden -> verificar estado; usar supertest y DB mock/transaction.  
Aceptación: Script `npm run test:smoke` verde y documentación en README (sección QA).

#### 8. Environment validation script

Objetivo: Fail-fast en despliegues mal configurados.  
Acciones: Script TS `scripts/validate-env.ts` que chequea variables requeridas (categorías: core, DB, email, payments, security) y formatea reporte. Crear `.env.example`.  
Aceptación: Ejecutar `npm run env:check` sale con código 0 o lista faltantes y código ≠0.

#### 9. Documentation polish pack

Objetivo: Narrativa clara para onboarding y venta.  
Acciones: Re-estructurar `README.md` (Quick Start, Tech Stack, Features, API Docs link, Deployment, Security, Roadmap Light). Consolidar `API_OVERVIEW.md` y enlazar plan de error codes y env script. Añadir tabla de respuestas estándar.  
Aceptación: Lectura completa <10 min para entender y arrancar.

#### 10. Template packaging tasks

Objetivo: Preparar distribución limpia.  
Acciones: Añadir `LICENSE` placeholder (instrucciones reemplazo), `CONTRIBUTING.md` básico, script `npm run release:dry` que imprime próxima versión semver, sección CHANGELOG inicial.  
Aceptación: Repositorio clonable + `npm install && npm run env:check && npm run dev` levanta sin edición adicional (usando valores dummy permitidos).

### 6. Criterios Globales de Éxito

- Respuesta uniforme (success/data/meta o success=false/error/code/message).
- OpenAPI sin rutas faltantes y con ejemplos representativos.
- Catálogo de error codes único y documentado.
- Tipado crítico (sin any en superficie pública).
- Smoke test verde.
- Validación de entorno integrada al ciclo de inicio.
- Documentación clara y empaquetado listo para publicación.

### 7. Métricas de Cierre (Objetivas)

| Métrica                             | Objetivo                           |
| ----------------------------------- | ---------------------------------- |
| Endpoints sin spec                  | 0                                  |
| `any` en archivos exportados core\* | ≤ 3 (solo casos justificados)      |
| Smoke test                          | Pasa                               |
| Script env                          | Exit code correcto                 |
| Errores lint                        | 0                                  |
| Tiempo onboarding (medido)          | < 5 min hasta primer respuesta API |

\*Core: `controllers`, `services`, `repositories` principales, `payment`, `types`.

### 8. Riesgos y Mitigaciones

- Deriva de alcance: Usar este documento como fuente única; cambios requieren anotación sección 11.
- Atraso por tipado profundo: Limitar foco al perímetro (firmas exportadas).
- Falta de tiempo para doc: Priorizar estructura antes de pulir redacción.
- Cambios tardíos en respuestas: Completar Workstreams 1–3 antes de 7 y 9.

### 9. Flujo Operativo Recomendado (Ciclo Diario)

1. Seleccionar siguiente Workstream pendiente.
2. Crear rama corta (wX-descripcion).
3. Implementar cambios mínimos + actualizar doc/README/OPENAPI simultáneamente.
4. Ejecutar lint, tests, env:check.
5. PR interno / revisión rápida (auto‑checklist).
6. Merge a `main` y avanzar.

### 10. Estructuras / Formatos Normalizados

Respuesta éxito (single): `{ success: true, data: { ... }, meta?: { ... } }`  
Respuesta lista: `{ success: true, data: [ ... ], meta: { page, pageSize, total, totalPages } }`  
Respuesta error estándar: `{ success: false, error: { code, message, details? } }`  
Código de error: UPPER*SNAKE con prefijo de dominio (`AUTH*`, `ORDER*`, `PAYMENT*`, `SYSTEM\_`).

### 11. Registro de Cambios al Plan

Registrar aquí ajustes de alcance / prioridades (timestamp + nota).

- 2025-09-12: Workstream 3 completado. Se creó enum/map de errores, refactor de controladores y middleware, componentes OpenAPI de errores y documento `docs/ERROR_CODES.md`.
- 2025-09-12: Workstream 4 completado. Tipos dominio de pagos + refactors de controladores y webhook.
- 2025-09-13: Workstream 5 completado. Tipado de repositorios `product` y `order`, creación de `db-domain.ts` (Db\*Row + PaginatedResult), eliminación de `any` superficiales en controladores asociados y documentación añadida al README.
- 2025-09-13: Workstream 5 completado. Tipado de repositorios `product` y `order`, creación de `db-domain.ts` (Db\*Row + PaginatedResult), eliminación de `any` superficiales en controladores asociados y documentación añadida al README.
- 2025-09-13: Workstream 6 progreso. Auditorías: middlewares, headers (CSP reforzada, referrerPolicy), auth & roles, logging PII, validación DTO cobertura, RLS policies revisadas. Mejoras aplicadas: helmet extendido, sanitizer anti prototype pollution, `x-powered-by` deshabilitado, creado `docs/SECURITY_HARDENING.md`. Pendiente: rate limits contacto/cart, protección metrics opcional, permissions-policy granular.
- 2025-09-13: Workstream 6 progreso. Auditorías: middlewares, headers (CSP reforzada, referrerPolicy), auth & roles, logging PII, validación DTO cobertura, RLS policies revisadas. Mejoras aplicadas: helmet extendido, sanitizer anti prototype pollution, `x-powered-by` deshabilitado, creado `docs/SECURITY_HARDENING.md`. Pendiente (original): rate limits contacto/cart, protección metrics opcional, permissions-policy granular. Refuerzo adicional aplicado: limiters contact/cart configurables, Permissions-Policy restrictiva, protección /metrics (allowlist + limiter), enforcement JSON opcional, redacción parcial de Authorization.
- 2025-09-13: Workstream 7 progreso. Se creó test smoke base (`tests/smoke/smoke.test.ts`) con mocks de productos y órdenes, token JWT dummy y script `npm run test:smoke`. Pendiente: evaluar si expandir a flujo con wishlist o pago antes de cierre.
- 2025-09-13: Workstream 7 extensión. Smoke extendido (`tests/smoke/smoke.extended.test.ts`) cubre wishlist, cart, ciclo básico de pago (create intent, status, recheck, refund) con mocks controlados.
- 2025-09-13: Workstream 8 progreso. Inventario completo de variables env vía grep, diseño de categorías (core, auth, supabase, urls, email, security, features, payment condicional), implementación de `scripts/validate-env.ts` (reporte agrupado + exit code), agregado script `env:check` y actualización `.env.example` + README sección validación.
- 2025-09-13: Workstream 9 progreso. Auditoría README (eliminación duplicaciones: múltiples bloques env/config), revisión docs (ERROR_CODES, SECURITY_HARDENING), diseño nueva estructura, reescritura README consolidado (Quick Start, Features, Architecture, Responses, Error Codes link, Env Validation, Security, Testing, Payments, Deployment, Roadmap) y verificación de enlaces internos.
- 2025-09-13: Workstream 10 progreso. Packaging inicial: añadidos LICENSE placeholder, CONTRIBUTING.md, CHANGELOG.md (Keep a Changelog), script `release:dry` (sugerencias semver), limpieza final README (enlaces a nuevos archivos) y roadmap breve.
- 2025-09-13: Extensión post Workstream 10 (Security backlog extra): Implementados refresh tokens (columna `token_version`, endpoints /auth/refresh y /auth/logout), redacción avanzada de Authorization, HSTS condicional (`ENABLE_HSTS`), endpoint `/.well-known/security.txt`, abstracción de verificación de firma de webhooks (capa genérica + stub MercadoPago + HMAC genérico Stripe placeholder). Actualizados README y SECURITY_HARDENING.

### 12. Estado Inicial (Snapshot)

| Workstream | Estado Inicial                                       |
| ---------- | ---------------------------------------------------- |
| 1          | Iniciado parcialmente (falta Auth/Wishlist/Payments) |
| 2          | Parcial (productos/categorías/órdenes)               |
| 3          | Completado (enum central + sweep + OpenAPI + doc)    |
| 4          | Completado                                           |
| 5          | Completado                                           |
| 6          | Parcial (algunos headers, falta revisión integral)   |
| 7          | No iniciado                                          |
| 8          | No iniciado                                          |
| 9          | No iniciado (docs fragmentadas)                      |
| 10         | No iniciado                                          |

### 13. Próximo Paso Inmediato

Siguiente: Workstream 6 (security hardening review) tras consolidar tipado repos.

---

Este documento actúa como referencia única para cierre. Cualquier desviación se anota en la sección 11.
