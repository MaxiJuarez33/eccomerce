# API Overview (OpenAPI Driven)

This backend exposes a RESTful e‑commerce API documented via an auto-generated OpenAPI 3.1 spec.

## Live Documentation

Once the server is running:

- Swagger UI: `/docs`
- Raw Spec: `/docs/openapi.json`
- Health: `/health`
- System Status Snapshot (JSON): `/status`
- Prometheus Metrics (text): `/metrics`

## Auth & Security

- JWT Bearer auth (Authorization: Bearer <token>)
- Rate limiting per route group
- CORS origin whitelist
- Helmet security headers (configurable CSP)
- Request ID + structured JSON logging

## Core Resources

| Tag        | Purpose                                |
| ---------- | -------------------------------------- |
| Auth       | Register, login, profile               |
| Products   | Public catalog (with admin CRUD)       |
| Categories | Category hierarchy management          |
| Cart       | User cart operations                   |
| Wishlist   | Wishlist per user                      |
| Orders     | Order lifecycle (create, cancel)       |
| Addresses  | User address book                      |
| Payments   | Payment intents, status, refunds       |
| Admin      | Administrative order & status controls |

(Shipping, Payments (MercadoPago) and Admin extensions will be added to the spec incrementally.)

## Error Model

Generic error envelope (simplified):

```json
{
  "error": "STRING_CODE",
  "message": "Human readable explanation",
  "statusCode": 400,
  "requestId": "uuid"
}
```

## Versioning Strategy

- Semantic versioning in `package.json`.
- Backwards-compatible additive changes (new endpoints/fields) do not increment major version.
- Breaking response / contract changes bump MAJOR and are annotated in CHANGELOG (to be added).

## Extending The Spec

1. Add an `@openapi` JSDoc block above a route definition inside `src/routes/*.ts`.
2. Run / reload server; swagger-jsdoc rebuilds the spec at runtime.
3. Keep examples minimal; move large examples to `docs/examples/` with links via `externalDocs` (future enhancement).

## Environment Flags & DX Helpers

| Variable       | Effect                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------ |
| `SKIP_DB_INIT` | If `true`, server starts without database (docs & metrics only; use for local exploration) |
| `SKIP_LINT`    | If `true`, build skips ESLint enforcement (use sparingly for rapid iteration)              |

## Next Planned Enhancements

- Expand schemas with detailed field constraints & examples.
- Reference `ApiError` across error responses.
- Introduce `x-rateLimit-*` headers documentation.
- Provide Postman collection export script.
- Add CI validation (lint, type-check, test, OpenAPI diff guard).

## Contribution Guidelines (Docs)

- One JSDoc block per logical path group (`/resource`, `/resource/{id}`) if small; otherwise split.
- Prefer referencing shared schemas via `$ref` once defined in `components.schemas`.
- Keep Spanish business domain comments inside code; English for public template docs.

---

This file replaces scattered legacy markdown lists; authoritative contract now lives in OpenAPI + focused guides.
