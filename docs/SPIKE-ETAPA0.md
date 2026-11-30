# Spike Etapa 0 — Resultados

> 30/11/2026 · Scripts en `spike/`, respuestas en `fixtures/steam/` (las personales en `fixtures/steam/private/`, fuera de git).

## Steam sin API key (verificado)

| Endpoint | Estado | Hallazgo |
|---|---|---|
| `IStoreBrowseService/GetItems` | ✅ 200, <1 s | **Fuente principal.** 50 appids por llamada (probado): nombre, 20 tags con peso, reseñas (cantidad, %, etiqueta), Steam Deck. 619 juegos = 13 llamadas. |
| `IStoreService/GetTagList` | ✅ 200 | 446 tags con nombre en español. |
| `store/api/appdetails` | ✅ 200, ~0,5 s | Géneros, categorías, precio regional, fecha. 1 appid por llamada → solo detalle puntual. |
| `IUserReviewsService/GetAppReviews` | ✅ 200 | Redundante con GetItems. |
| `store/appreviews/{appid}` (URL vieja) | ❌ | Devuelve HTML. Descartada. |
| SteamSpy | ✅ | Tags en inglés. Solo fallback, no oficial. |

## Steam con la sesión del navegador (pendiente: probar con la extensión cargada)

Implementado en `lib/steam.ts`; falta verificarlo con sesión iniciada:

| Pregunta | Resultado |
|---|---|
| ¿`dynamicstore/userdata` devuelve los juegos propios desde el background (cookies)? | _pendiente_ |
| ¿`pointssummary/ajaxgetasyncconfig` entrega `webapi_token`? | _pendiente_ |
| ¿`ClientGetLastPlayedTimes` con ese token trae horas de toda la biblioteca? | _pendiente_ |

Plan B: API key opcional (botón "API key" en la biblioteca) → `GetOwnedGames`. Prueba aislada: `spike/steam-key.mjs`.

## IA

Fuera del MVP; anotada como mejora en `docs/PLAN.md` §7. `spike/llm-tools.mjs` queda para cuando se retome.
