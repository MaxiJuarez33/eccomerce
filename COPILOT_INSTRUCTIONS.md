# GitHub Copilot – Instruction Set para Perfeccionamiento del Sistema

Este documento guía a GitHub Copilot (y a cualquier AI assistant conectado) para trabajar en este repositorio de forma consistente, segura y enfocada en valor comercial. Sigue estas reglas antes de sugerir, refactorizar o crear nuevos módulos.

## 1. Objetivos Estratégicos

- Convertir este backend en una base licenciable tipo "headless commerce + extensibility framework".
- Mantener código limpio, auditable y predecible (principios SOLID + hex/clean layering pragmático).
- Facilitar incorporación de nuevos proveedores (pagos, storage, búsqueda, email) mediante interfaces estables.
- Optimizar performance (latencia P95 < 250ms en endpoints clave) y observabilidad (logs estructurados + métricas + trazas futuras).
- Minimizar deuda técnica y evitar reintroducción de patrones eliminados (código huérfano, duplicaciones, rutas no montadas).

## 2. Contexto Arquitectónico Actual (Resumen Operativo)

- Runtime: Node.js + Express 5 + TypeScript.
- Capas: routes -> controllers -> services -> repositories -> db/provider clients.
- DB: Postgres/Supabase, esquema unificado en `database/schema.sql`.
- Pagos: Capa de abstracción con fábrica (`PaymentFactory`), MercadoPago implementado; Stripe/PayPal pendientes.
- Autenticación / Seguridad: JWT con `token_version`, RLS en DB, middlewares de rate limiting, Helmet, sanitización.
- Observabilidad: Winston logger extendido + endpoint métricas Prometheus. Trazas APM aún no integradas.
- Documentación viva: actualmente mínima (`README.md`, `CHANGELOG.md`, `LICENSE`). Este archivo define reglas operativas.

## 3. Principios de Contribución para Copilot

1. No crear rutas sin montarlas explícitamente en `app.ts`.
2. No introducir dependencias nuevas sin justificar: medir si existe ya utilitario interno.
3. Preferir composición vs herencia; usar interfaces para proveedores.
4. Evitar "god services": dividir por contexto (payments, catalog, orders, users, inventory, shipping, pricing, notifications).
5. Toda nueva operación que cruce límites de contexto: evaluar si requiere un Event/Domain Message (placeholder: futura `event-bus`).
6. No acceder a Supabase/Postgres directo en controllers: usar service/repository.
7. No exponer errores internos sin normalizarlos (mapear a catálogo en `ERROR_CODES.md`—si se reintroduce, regenerar catálogo).
8. Sugerencias que modifiquen seguridad deben incluir sección "Security Impact" en PR description.
9. Mantener idempotencia en webhooks y procesos de conciliación.
10. Evitar lógica condicional larga (>10 ramas) sin refactor a estrategia o tabla de decisión.

## 4. Estándar de Diseño de Módulos

- Directorios por dominio (`/services`, `/repositories`, `/payment`, etc.).
- DTOs: Validación con `class-validator` o Zod (elegir uno por endpoint, no mezclar dentro del mismo DTO).
- Tipos compartidos: `src/types`. No duplicar shapes de DB (importar desde un único archivo de tipos DB si existe).
- Errores: Crear clases específicas (ej: `PaymentProviderError`, `DomainValidationError`).
- Logs: Usar logger contextual (`logger.child({ domain: 'payments' })` si el patrón existe o añadirlo).
- Métricas: Incluir contador o histograma si el endpoint es crítico (crear helper si no existe).

## 5. Flujo para Añadir un Nuevo Proveedor (Ejemplo: Stripe)

1. Crear interfaz si falta (`IPaymentProvider` ya debería existir). Verificar métodos requeridos: createIntent, verifyStatus, refund, webhookParse, metadata.
2. Implementar adaptador `stripe.provider.ts` en carpeta `payment/providers/`.
3. Añadir case en `PaymentFactory` y actualizar enum/lista permitida.
4. Agregar configuración en `config/payment.ts` (env: claves secret/public).
5. Añadir pruebas unitarias simulando respuestas clave (success, pending, failure, refund). Usar mocks HTTP.
6. Documentar endpoints afectados en sección pagos del README (o regenerar docs si se automantiene en futuro).
7. Métricas: agregar labels provider en contadores/histogramas.
8. Validar reintentos e idempotencia (claves idempotencyKey si aplica).

## 6. Backlog Priorizado (High Impact Primero)

HIGH (bloque fundacional licenciamiento):

- Implementar Stripe provider.
- Añadir capa Redis (cache catálogo + rate limiting tokens + sessions opcionales).
- Event Bus mínimo (in-memory) + publisher para pagos y pedidos.
- Refactor restante a repository pattern donde falte (eliminar accesos directos DB).
- OpenAPI spec estable + generación SDK cliente (TypeScript).

MEDIUM:

- RBAC roles/permissions granular.
- Sistema promociones: reglas (porcentaje, monto fijo, bundle, shipping free threshold robusto).
- Variantes de producto + atributos dinámicos (talla, color, etc.).
- Shipping avanzado (múltiples carriers + tracking states normalizados).
- Auditoría (audit_log table + middleware).

LOW / FUTURE:

- Plugin system (discovery + lifecycle hooks).
- Multi-tenant (scoped schemas o tenant_id en tablas + RLS).
- Search provider abstraction (Algolia / Meilisearch).
- Subscriptions / billing recurrente.
- Observabilidad avanzada: OpenTelemetry traces + exemplars métricas.

## 7. Criterios de Aceptación para PRs Generados con Copilot

Cada PR debe incluir checklist en descripción:

- [ ] Propósito claro (1-2 frases)
- [ ] Tipo (feature / fix / refactor / chore / docs / perf / security)
- [ ] Riesgos y mitigación
- [ ] Cambios en env vars (si/no + listado)
- [ ] Migraciones DB (si/no + nombre archivo)
- [ ] Breaking changes API (si/no + detalle)
- [ ] Tests agregados/actualizados (unidad/integración)
- [ ] Métricas/Logs añadidos o justificación si no aplica
- [ ] Impacto seguridad evaluado

## 8. Convenciones de Código

- Nombres explícitos (evitar `util.ts`, preferir `price-calculator.ts`).
- Exportar primero tipos/interfaces, luego instancias.
- Evitar default exports; usar named exports.
- No usar `any` salvo caso excepcional documentado (comentario: `// intentional any: motivo`).
- Funciones <= 60 líneas; si supera, evaluar dividir.
- Tests: naming `*.spec.ts` y agrupar por dominio.
- Usar `await` explícito; no omitir `return` en promesas encadenadas.

## 9. Calidad, Testing y Observabilidad

- Unit tests: servicios y proveedores deben tener cobertura de paths principales (success, failure, edge states).
- Integration tests: endpoints críticos (checkout, create payment intent, verify status, refund, order lifecycle).
- Logging: No loggear PII sensible (token raw, números completos de tarjeta, etc.).
- Métricas: Exponer latencia (histogram) y contador por estado final (success|error|timeout|provider_error).
- Futuros traces: Prever `traceId` propagation (ya hay requestId? entonces mapear requestId -> trace_id futuro).

## 10. Seguridad y Cumplimiento

- Validar input siempre antes de tocar DB/proveedores.
- Sanitizar headers sensibles en logs.
- Mantener JWT invalidation por `token_version` obligatoria tras credenciales críticas cambiadas.
- En webhooks: verificar firma si el proveedor lo soporta.
- Principle of Least Privilege en nuevas queries SQL (agregar políticas RLS si aplica).

## 11. Gestión de Migraciones

- Nombrar: `YYYY-MM-DD-descripcion-breve.sql`.
- Una feature = una migración. Evitar megamigraciones multi-contexto.
- Si se renombra columna: incluir script de backfill/migration reversible cuando posible.
- Actualizar documentación de esquema si se reintroduce (`DATABASE_SCHEMA_GUIDE.md`).

## 12. Errores y Manejo Estándar

Formato de error API (ejemplo):

```
{
  "error": true,
  "code": "PAYMENT_PROVIDER_TIMEOUT",
  "message": "Timeout comunicando con proveedor",
  "requestId": "...",
  "meta": { "provider": "mercadopago" }
}
```

Reglas:

- `code` en SCREAMING_SNAKE_CASE.
- Evitar sobre-especificar internals (`PG_DUPLICATE_KEY` -> mapear a `RESOURCE_ALREADY_EXISTS`).

## 13. Performance

- Evitar N+1: usar batch queries/repository methods agregados.
- Incorporar índices si query EXPLAIN muestra seq scan en tablas > 10k filas.
- Cache: primero in-memory LRU (si conviene), luego Redis cuando se integre.

## 14. Evolución del Payment Layer

- Meta: providers intercambiables sin tocar controllers.
- Añadir contract tests entre factory y provider (simulación).
- Soportar: payment intent lifecycle, refunds parciales, webhooks idempotentes, provider capabilities discovery.

## 15. Roadmap de Observabilidad (Guía para futuras PRs)

1. Añadir campo `requestId` consistente en logs + métricas.
2. Añadir exporter Prometheus con buckets calibrados (p.ej. `0.05,0.1,0.25,0.5,1,2`).
3. Integrar OpenTelemetry SDK (fase futura) sin romper logger.

## 16. Cómo Debe Responder Copilot a Nuevas Solicitudes del Usuario

- Si la solicitud implica múltiples pasos: proponer plan conciso numerado.
- Si el cambio toca seguridad o pagos: solicitar confirmación antes de eliminar validaciones.
- Si detecta archivo huérfano: sugerir eliminación con justificación.
- Si hay ambigüedad: ofrecer 2-3 opciones con trade-offs.

## 17. Antipatrón a Evitar

- Controladores con lógica de negocio compleja (mover a servicios).
- Repetición de cadenas mágicas (centralizar en constantes/config).
- Añadir provider sin pruebas mínimas.
- Deuda oculta: TODO sin issue referenciada (# o enlace interno).

## 18. Check Inicial Antes de Crear Código (Pre-Suggestion Checklist)

Copilot debe mentalmente validar:

- ¿Existe ya módulo equivalente? (buscar por nombre)
- ¿El nombre elegido comunica propósito?
- ¿Requiere test? (si sí, incluir stub)
- ¿Afecta integridad de datos? (si sí, migración/marcador)
- ¿Afecta contratos públicos? (si sí, documentar breaking)

## 19. Plantillas Rápidas

Feature PR (template):

```
feat(payments): add stripe provider

Adds Stripe adapter implementing createIntent, verifyStatus, refund.
Includes tests for success/failure/timeouts.
No breaking changes.
```

Error Class Skeleton:

```
export class DomainValidationError extends Error {
  public readonly code = 'DOMAIN_VALIDATION_ERROR';
  constructor(message: string, public details?: unknown) {
    super(message);
  }
}
```

Provider Factory Case:

```
case 'stripe':
  return new StripeProvider(cfg, httpClient, logger);
```

## 20. Mantenimiento de Este Documento

- Actualizar cuando se agregue un nuevo dominio core.
- Revisar trimestralmente prioridades del backlog.
- Añadir sección de versionado si se externaliza como SDK.

---

Fin del documento.
