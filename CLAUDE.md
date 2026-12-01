# Backlog Manager

Extensión de navegador (WXT + React + TypeScript) que sincroniza la biblioteca de Steam con la sesión del usuario, gestiona el backlog y muestra juegos parecidos que ya tenés en cada página de la tienda. Plan: `docs/PLAN.md` (leer solo la sección necesaria).

## Reglas de producto (no negociables)
- Estado y Rol los decide el usuario. El sistema solo sugiere.
- Recomendaciones salen de la biblioteca propia. Toda recomendación lleva explicación.
- Puntaje personal siempre separado del automático.
- Sin servidor propio. Nunca commitear claves; la API key de Steam es opcional y la pone el usuario.

## Estructura
- `entrypoints/` — background, content script de la tienda, página de biblioteca.
- `lib/` — lógica pura (steam, storage, similitud). Testeable sin navegador.
- `fixtures/steam/` — respuestas grabadas. `spike/` — scripts de exploración de la Etapa 0.

## Comandos
- `npm run dev` — Chrome con la extensión cargada (hot reload).
- `npm run build` / `npm run build:firefox` — salida en `.output/`.
- `npm test -- <archivo>` — tests dirigidos (vitest). `npm run typecheck`.

## Trabajo eficiente
- Tests contra fixtures, nunca red. Correr tests dirigidos.
- Buscar con Grep/fragmentos; no leer fixtures, lockfiles ni `.output/` enteros.
- Una etapa = una rama/sesión. Plan mode antes de implementar.
- Cada versión nueva lleva su sección en `CHANGELOG.md` con `### English` y `### Español` (la Release y la extensión muestran esas notas).
- La interfaz es bilingüe: todo texto visible va en `lib/i18n/es.ts` y `lib/i18n/en.ts` (mismas claves; los tests lo verifican). La lógica de `lib/` no arma textos: devuelve datos o `AppError(código)`.
- Lo publicado en GitHub es bilingüe: README/INSTALL/PRIVACY/CONTRIBUTING en inglés y su par `.es.md`/INSTALAR/PRIVACIDAD en español. Actualizar ambos.
