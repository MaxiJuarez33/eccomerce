GitHub Copilot

A continuación un documento técnico (instrucciones para una IA / desarrollador) para implementar todas las mejoras propuestas, organizado por fases, con criterios de aceptación y detalle operativo.

==================================================

OBJETIVO
Convertir el repositorio en un template profesional, seguro, extensible y comercializable, reduciendo acoplamientos, fortaleciendo seguridad, estandarizando configuración y mejorando DX, test coverage y documentación.
================================================== 2. ALCANCE (IN / OUT) ================================================== IN: Backend Node/Express/TS, capa DB/Supabase, auth, cache, logging, payments, docs, build/test pipeline. OUT: Frontend, infra IaC avanzada, billing real, UI admin.

================================================== 3. RESUMEN ARQUITECTURA ACTUAL (BREVE) ==================================================

Express 5 + TypeScript.
Supabase directo + capa experimental DatabaseFactory.
Cache en memoria (NodeCache).
JWT simple sin rotación ni revocación.
Controladores acoplados a supabase.
Logging mixto (Winston + console).
Seguridad relajada (CORS abierto, CSP permisivo).
Falta linting real, OpenAPI, config tipada, graceful shutdown completo.
================================================== 4. PRINCIPIOS DE DISEÑO ==================================================

Seguridad first (fail-fast si config incompleta).
Abstracción limpia por dominios (repository pattern).
Configuración centralizada y tipada (zod).
Observabilidad consistente (logger unificado, requestId).
Extensibilidad (interfaces para cache, payments, db).
Sin fallback secretos en código.
Idempotencia en migraciones y robustez ante concurrencia.
================================================== 5. FASES / ROADMAP (ORDEN RECOMENDADO) ================================================== F1 Seguridad base + Config F2 Refactor arquitectura (repositorios / unificación DB) F3 Observabilidad y logging F4 Performance y cache strategy F5 Payments y providers F6 OpenAPI / DX / Lint / Tests básicos F7 Hardening paneles y empaquetado template F8 Mejores opcionales (Redis, OTel, i18n)

================================================== 6. MATRIZ DE TAREAS DETALLADAS (Clave: PRI = Alta/Media/Baja) Formato: [ID] (PRI) Categoria - Descripción

SEC-1 (Alta) Bloquear fallback JWT

Rationale: Evitar despliegues inseguros.
Pasos:
Crear src/config/env.ts con zod schema (JWT_SECRET required).
Eliminar valor hardcodeado en jwt.ts.
Importar config tipada.
Archivos: jwt.ts, nuevo src/config/env.ts.
Aceptación: Arranca falla si falta JWT_SECRET, tests pasan con variable.
SEC-2 (Alta) CORS whitelist configurable

Añadir ENV ALLOWED_ORIGINS (lista separada por comas).
Parsear y aplicar; fallback solo development = '\*'.
Rechazar origen no autorizado (log warn).
Archivo: app.ts.
Test: Request desde origen no listado → 403 (u option configurable).
SEC-3 (Alta) CSP endurecida

Extraer config Helmet a security.headers.ts.
Modo estricto (sin unsafe-inline/eval) + flag RELAXED_CSP=true para dev.
Aceptación: Headers presentes, script inline bloqueado en prod.
SEC-4 (Alta) Rate limit especializado

Endpoints /auth/login /auth/register: 5/min.
Webhook: 30/min.
Reemplazar doble limit en /products (un solo limit adaptativo).
Aceptación: exceder produce 429 con JSON uniforme.
SEC-5 (Alta) Sanitización búsqueda productos

Normalizar search: recortar, limitar longitud (p.e. 50), escapar % \_.
Reemplazar .or(string interpolado) con combinación segura.
Test: Inyección tentativa no rompe query.
SEC-6 (Alta) Límite máximo hard en paginación

limit clamp (1–100). Default 20.
Responder meta refleja clamp.
Test: limit=1000 → retorna 100.
SEC-7 (Alta) Rutas admin estáticas detrás de feature flag

ENV ENABLE_ADMIN_PANELS.
Si false → 404 genérica.
Documentar.
SEC-8 (Alta) Auth micro-cache usuario

Cache en memoria 60s clave user:id (role/isAdmin).
Invalidación manual al cambiar rol (hook futuro).
Aceptación: 2 requests consecutivos solo 1 query DB (medir con mock).
SEC-9 (Alta) Slug/SKU uniqueness robusto

Agregar migración: unique index on products.slug y sku.
Insert: intentar slug base; on conflict append -n (retry hasta max n=10).
Aceptación: Test de concurrencia (simulado) produce slugs únicos.
SEC-10 (Alta) Protección archivos test endpoints

Remover /api/test/logs; o mover a NODE_ENV=development.
Aceptación: En producción 404.
ARCH-1 (Alta) Unificar acceso DB

Declarar oficial: usar Supabase client directo (o la factory). Elegir.
Si mantener factory: adaptar controladores a repos ProductRepository.
Marcar wrapper legacy con @deprecated y plan eliminación.
Aceptación: product controller sin import directo de supabase.ts (usa repo).
ARCH-2 (Alta) Repository Pattern productos

Crear src/repositories/product.repository.ts.
Métodos: findMany(params), findById(id), create(data), update(id,data), delete(id).
Controlador reducido a orquestación + DTO a repo filter.
Tests unitarios repo (mock supabase).
ARCH-3 (Media) Interface cache provider

Definir ICacheProvider (get/set/del/keys/clearPattern/stats).
NodeCache implementación + README nota Redis.
Inyectar en lugar estático (factoría singleton).
Aceptación: CacheService delega; fácil swap.
ARCH-4 (Media) Config tipada central

env.ts exporta objeto config (server, jwt, cors, security, cache).
Reemplazar uso directo de process.env en código.
Aceptación: grep process.env en src/ solo en env.ts y bootstrap.
OBS-1 (Alta) Logger unificado

Sustituir console.log en controladores por log.debug/info.
Error middleware usa log.error con contexto (requestId).
Aceptación: 0 console.log en producción (grep).
OBS-2 (Alta) RequestId middleware

Generar UUID v4 (lib nativa crypto.randomUUID()).
Añadir a req.id, header X-Request-Id, incluir en logger.
Aceptación: Cada log de request contiene requestId.
OBS-3 (Media) Health detallado

GET /health/details con: app version, db healthy, cache stats, payment provider health, uptime.
Test: Respuesta 200 con campos.
PERF-1 (Media) Unificar query count

Usar single select con { count: 'exact' } para productos.
Eliminar segunda consulta.
Aceptación: 1 llamada supabase (mock inspección).
PERF-2 (Media) Cache invalidation prefix seguro

Reemplazar includes por prefijo delimitado products::.
clearPattern usando filtrado por startsWith.
Aceptación: Borrar productos no afecta keys no relacionadas.
PERF-3 (Baja) Micro-caché de listados

TTL corto (5–15s) para resultados getProducts antes de NodeCache largo.
Evaluar si necesario. Feature flag.
PAY-1 (Media) Providers stub claros

Stripe / Paypal clases lanzan NotImplementedError.
README sección Extending Payments.
Aceptación: Llamar método crea error consistente.
PAY-2 (Media) Firma webhooks

Middleware opcional verificación (si provider soporta).
Config env toggle.
Aceptación: En prod si firma inválida 400.
DX-1 (Alta) ESLint + Prettier

Añadir .eslintrc.cjs, .prettierrc, script lint, lint:fix.
Husky pre-commit ejecuta lint-staged.
Aceptación: build falla si lint errores.
DX-2 (Media) OpenAPI

Añadir swagger-jsdoc + swagger-ui docs.
Generar spec base (auth/products/orders).
Aceptación: /docs accesible; spec valida (swagger validator).
DX-3 (Media) .env.example consolidado

Incluir todas las variables (categorías comentadas).
Script scripts/check-env.ts para fail-fast.
Node start llama validador.
DX-4 (Media) Graceful shutdown completo

Guardar server handle (const server = app.listen...).
En señales: server.close + await db close + flush logs.
Aceptación: Test simulado (send SIGINT) no quedan conexiones abiertas.
DX-5 (Media) Open Source packaging

LICENSE (MIT), SECURITY.md, CONTRIBUTING.md, CHANGELOG.md.
TEST-1 (Alta) Unit tests críticos

jwt, auth middleware (válido, expirado, usuario inexistente).
product repository (filters, pagination clamp).
error middleware mapping codes.
payment provider switching.
slug uniqueness helper.
TEST-2 (Media) Integration tests

GET /api/products (cache miss/hit).
POST /api/auth/login rate limit.
/health/details.
TEST-3 (Media) Coverage thresholds

jest.config: branches 70→80 phased.
SEC-11 (Media) Token revocation primitive

Tabla user_tokens con token_version.
JWT incluye version; en auth compararla.
Endpoint admin para “invalidate all”.
Opcional si scope permite.
DOC-1 (Media) Refactor README

Idioma inglés unificado (o dual).
Breve + link a docs auto generadas.
Tabla módulos opcionales (toggle flags).
DOC-2 (Baja) Migration guide

UPGRADING.md describiendo ruptura (deprecated legacy supabase wrapper).
OPT-1 (Baja) Feature flags central

Archivo feature-flags.ts.
Ej: ENABLE_EMAIL_ALERTS, ENABLE_ADMIN_PANELS, ENABLE_RELAXED_CSP.
Nice-to-have (Opcionales posteriores): Redis provider, OpenTelemetry, i18n messages, structured error codes enum, GitHub Actions pipeline.

================================================== 7. DEPENDENCIAS / ORDEN DE IMPLEMENTACIÓN ================================================== Bloque 1 (seguridad/config): SEC-1..SEC-7 + DX-3 + ARCH-4
Bloque 2 (repos + DB): ARCH-1, ARCH-2, SEC-9
Bloque 3 (logging/observabilidad): OBS-1, OBS-2, ARCH-3, HEALTH (OBS-3)
Bloque 4 (performance): PERF-1, SEC-8, PERF-2, SEC-6
Bloque 5 (payments): PAY-1, PAY-2
Bloque 6 (DX/tests): DX-1, TEST-1, TEST-2, DX-4
Bloque 7 (OpenAPI/docs): DX-2, DOC-1
Bloque 8 (cleanup/admin & packaging): SEC-10, DX-5, DOC-2, OPT-1
Opcionales finales: SEC-11, PERF-3, extras.

================================================== 8. ESPECIFICACIÓN DE ARCHIVOS A CREAR / MODIFICAR ================================================== Create:

src/config/env.ts
src/config/security.headers.ts
src/middleware/request-id.middleware.ts
src/repositories/product.repository.ts
src/utils/slug.util.ts
src/config/feature-flags.ts
scripts/check-env.ts
.env.example
.eslintrc.cjs, .prettierrc, .husky/\*, .lintstagedrc
docs/OPENAPI.md
LICENSE, SECURITY.md, CHANGELOG.md, CONTRIBUTING.md
Modify (claves):

jwt.ts (sin fallback)
app.ts (CORS, CSP loader, requestId, admin panels gating)
server.ts (graceful shutdown handle)
product-supabase.controller.ts (reduced, delegate to repo)
error.middleware.ts (usar log, preservar nombres errores JWT)
cache.service.ts (prefix invalidation)
package.json (scripts lint, prepare husky)
README.md (limpieza)
Migración SQL (unique slug + sku)
================================================== 9. MIGRACIONES BASE DE DATOS ================================================== Add migration:

ALTER TABLE products ADD CONSTRAINT products_slug_key UNIQUE (slug);
ALTER TABLE products ADD CONSTRAINT products_sku_key UNIQUE (sku);
(Opcional) ALTER TABLE products ADD COLUMN deleted_at TIMESTAMPTZ;
(Opcional) Tabla user_tokens (user_id uuid, token_version int) con trigger increment.
================================================== 10. RIESGOS Y MITIGACIÓN ==================================================

Romper integraciones existentes: Documentar breaking changes (doc upgrade).
Falta variables env tras refactor: check-env script fail-fast.
Slug collision en migración: Pre-chequear duplicados y resolver manualmente antes unique.
Lint masivo: Aplicar formateo en commit separado (git history limpio).
Cambios en cache pattern: invalidar todo una vez tras deploy.
================================================== 11. CRITERIOS DE ACEPTACIÓN (CHECKLIST FINAL) ==================================================

Sin fallback secretos en repo.
npm run check-env falla si falta variable requerida.
0 console.log en src/ (excepto explícitos dev flagged).
Coverage ≥ 70% (fase 1), meta 80%.
OpenAPI accesible en /docs.
GET /health/details retorna { version, db: 'ok', cache: 'ok', payment: 'ok' }.
Rate limits diferenciados aplicados (ver cabeceras).
products endpoint single DB round-trip principal.
Slug uniqueness probado con test concurrente.
README < 200 líneas, docs separadas.
ESLint: no errores; Prettier consistente.
================================================== 12. MÉTRICAS / VERIFICACIÓN ==================================================

Seguridad: OWASP ASVS basic subset (auth, config, error handling) checklist.
Performance: productos p95 < baseline +10% tras refactor (medición local).
Latencia auth con micro-cache: -X% queries repetidas (log count).
Bundle runtime dependencies removidas redundantes (bcryptjs).
Lint warnings = 0.
================================================== 13. COMANDOS (ALTA NIVEL) ================================================== (La IA debe ejecutar internamente, no se listan aquí completos; incluir scripts nuevos:)

npm run check-env
npm run lint
npm run test
npm run dev
================================================== 14. NOTAS DE IMPLEMENTACIÓN ==================================================

Mantener cambios acotados por commit (una categoría por commit).
Añadir etiquetas @deprecated en APIs legacy.
Usar feature flags para no bloquear usuarios actuales durante transición.
Para tests de concurrencia slug usar Promise.all con 5 inserts simultáneos.
================================================== 15. EXTENSIONES FUTURAS (POST MVP) ==================================================

RedisAdapter para ICacheProvider.
OpenTelemetry tracer + exporter.
i18n (error messages y responses).
Structured logging formato ECS/JSON.
Fin del documento.
