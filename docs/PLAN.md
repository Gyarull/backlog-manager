# Backlog Manager — Plan

> Versión 0.2 · 30/11/2026 · Enfoque: **extensión de navegador primero** (modelo Steamcito)

## 1. Objetivo

Extensión de navegador (Chrome/Firefox) que lee tu biblioteca de Steam usando tu propia sesión, te deja gestionar el backlog y, en cada página de la tienda, te dice qué juegos parecidos ya tenés antes de comprar. Sin servidor, sin API key, sin costo de hosting. El usuario decide Estado y Rol; la extensión sugiere y explica.

## 2. Piezas

1. **Panel en la tienda** (content script en `store.steampowered.com/app/*`): "Ya tenés N parecidos", con horas, estado y tags en común.
2. **Página de biblioteca** (página de la extensión, React): lista con filtros, edición de Estado/Rol/Notas, botón de sincronizar.
3. **Fondo** (background service worker): sincronización con Steam y cache de metadatos.
4. **Datos locales**: `browser.storage.local`. Export/import JSON para backup.

## 3. Fuentes de datos

| Dato | Fuente | Estado |
|---|---|---|
| Juegos propios, wishlist, ignorados | `store.steampowered.com/dynamicstore/userdata/` (con sesión iniciada) | No oficial · **a verificar logueado** |
| Token de sesión para Web API | `store.steampowered.com/pointssummary/ajaxgetasyncconfig` → `webapi_token` | No oficial · **a verificar** |
| Horas por juego | `IPlayerService/ClientGetLastPlayedTimes` con `access_token`; fallback `GetOwnedGames` con API key opcional del usuario | **a verificar** |
| Tags con peso, reseñas, Steam Deck | `IStoreBrowseService/GetItems` (50 appids por llamada, sin clave) | ✅ verificado |
| Nombres de tags | `IStoreService/GetTagList` | ✅ verificado |
| Duración | Manual por ahora (IGDB queda como mejora) | — |

Plan B si lo no oficial se rompe: API key opcional en la configuración de la extensión (el script `spike/steam-key.mjs` ya prueba ese camino).

## 4. Similitud y puntaje (básico)

- **Parecidos** (consejero de compra): coseno entre vectores de tags con peso (`GetItems`), ponderando por IDF para que tags ubicuos ("Indie", "Singleplayer") no dominen. Muestra top 5 con tags compartidos.
- **"Para jugar ahora"** (Etapa 3): calidad (Wilson sobre reseñas) + afinidad con el perfil de tags + encaje (rol, duración) + empujón. Pesos editables, siempre con explicación, puntaje personal aparte.
- Filtros: solo Backlog/Pausado/En curso, sin exclusiones, sin "en blanco".

## 5. Modelo de datos (local)

- `games`: appid → nombre, tags `{tagid: peso}`, reseñas (cantidad, %), deck, actualizado.
- `library`: appid → minutos, último jugado, fuente.
- `tracking`: appid → estado, rol, puntaje personal, notas, historial de cambios.
- `settings`: exclusiones, pesos, API key opcional.

## 6. Hoja de ruta

| Etapa | Entregable |
|---|---|
| 0 · Spike | Endpoints públicos ✅. Endpoints con sesión: verificar con la extensión cargada. |
| 1 · MVP | ✅ Sync con sesión, biblioteca con Estado/Rol/Notas, panel de parecidos en la tienda (Chrome y Firefox). |
| 2 · Tablero | ✅ Origen propio/familia/otro, estados y roles personalizables, modo API key. Pendiente: tablero por rol, bandeja de sugerencias, triage rápido. |
| 3 · Mood | "¿Qué juego hoy?": sugerencia por mood y tiempo, con explicación. Ver `docs/PLAN-MOOD.md`. |
| 4 · Extras | Wishlist inteligente, estadísticas ($/hora, backlog en el tiempo), filtro Deck, exclusiones por tag/saga. |
| 5 · Publicación | Chrome Web Store + Firefox Add-ons, landing estática, i18n es/en. |

## 7. Mejoras anotadas (fuera de alcance por ahora)

- **Asistente conversacional con IA**: traduce pedidos a filtros y redacta la respuesta sobre los resultados del motor; nunca recomienda solo. Opciones gratis: modelo en el navegador (WebLLM), Ollama del usuario o clave propia de un tier gratuito.
- Sync entre dispositivos / versión móvil (requiere un backend o Worker mínimo).
- **Respaldo en la nube del usuario** (Google Drive, Dropbox o Gist) como alternativa a `storage.sync` cuando los datos superan ~95 KB o el usuario no usa la sincronización del navegador. Requiere registrar apps OAuth.
- Duración automática (IGDB), Con Amigos (juegos co-op en común), Descubrir (catálogo), import de Playnite.

## 8. Trabajo eficiente en tokens

- CLAUDE.md corto; detalle en `docs/`.
- Una etapa = una rama/sesión. Plan mode antes de cada etapa.
- Tests contra fixtures en `fixtures/steam/`, sin red. Tests dirigidos.
- Subagentes acotados para búsquedas y tareas mecánicas; el orquestador recibe solo conclusiones.
- No leer fixtures, lockfiles ni `.output/` enteros.
