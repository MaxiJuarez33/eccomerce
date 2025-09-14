# Contributing Guide

Gracias por tu interés en mejorar este template.

## 1. Flujo Rápido

```bash
fork -> clone -> npm install -> cp .env.example .env -> npm run env:check -> npm run dev
```

## 2. Requisitos Previos

- Node >= 18
- Cuenta Supabase si vas a probar DB real
- Claves MercadoPago (o usar provider=mock)

## 3. Estándares de Código

- TypeScript estricto en superficie pública
- No introducir `any` salvo justificación documentada
- Respuestas uniformes (success/data/meta | error)
- Errores con códigos de `docs/ERROR_CODES.md`

## 4. Commits

Formato sugerido (convencional):

```
feat: nueva capacidad en payments
fix: corrige validación de address dto
chore: tareas varias (no producción)
docs: actualiza README API
refactor: reorganiza servicio orders
perf: mejora query de productos
test: añade casos smoke adicionales
```

## 5. Ramas

- `main`: estable
- feature branches: `feat/<slug>`
- fix branches: `fix/<slug>`

## 6. Pull Request Checklist

- [ ] `npm run env:check` pasa
- [ ] `npm run lint` sin errores
- [ ] `npm test` verde (o smoke en cambios superficiales)
- [ ] README / docs actualizados si se cambia interfaz
- [ ] Sin secretos en commits
- [ ] No se removió accidentalmente seguridad (helmet, rate limits)

## 7. Testing

- Añade pruebas unitarias para lógica aislada
- Amplía smoke tests si agregas flujo vertical nuevo

## 8. Performance / Seguridad

- Revisa si endpoints agregan queries repetitivas (considerar índices)
- Mantén cabeceras de seguridad existentes

## 9. Añadir Nuevos Error Codes

1. Editar `src/types/error-codes.ts`
2. Actualizar `docs/ERROR_CODES.md`
3. Usar en controladores / servicios

## 10. Publicación / Release

- Usar script `npm run release:dry` (cuando se agregue) para previsualizar semver sugerida
- Mantener `CHANGELOG.md` actualizado

## 11. Preguntas

Abrir issue con: contexto, pasos reproducibles, resultado esperado / actual.

Gracias por contribuir 🙌
