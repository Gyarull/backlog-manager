# Feature: "¿Qué juego hoy?" — sugerencia por mood

> Borrador 30/11/2026 · Reemplaza la Etapa 3 ("Para jugar ahora") del plan general.

## Objetivo
En 2–3 toques, el usuario dice cómo está y cuánto tiempo tiene, y recibe **3 juegos de su propia biblioteca** con el porqué. Sin IA: todo sale de tags, horas, reseñas y estados.

## Flujo
1. **Mood** (uno): Relajado · Historia · Adrenalina · Desafío · Pensar (estrategia/puzzles) · Con amigos · Sorprendeme.
2. **Tiempo**: Un rato (≤30 min) · Una sesión (1–2 h) · Largo (finde).
3. Opcionales: rol, solo Steam Deck verificado/jugable, incluir familia (sí por defecto).
4. Resultado: 3 tarjetas → **Jugar** (abre `steam://run/<appid>` y *propone* pasarlo a "En curso"), **Otro** (reroll), **Hoy no** (lo oculta 7 días), **No para este mood**.

## Cómo se calcula (0–100)

| Factor | Peso | Fuente |
|---|---|---|
| Mood | 40% | Coseno entre los tags del juego y el perfil del mood (tags positivos), con penalización por tags negativos. |
| Afinidad | 25% | Perfil de tags del usuario ponderado por log(horas); Jugado suma, Abandonado resta. |
| Calidad | 15% | Límite inferior de Wilson sobre reseñas (20 reseñas no le ganan a 200.000). |
| Encaje de tiempo | 10% | Sin HLTB: tags "sesionables" (Roguelike, Arcade, Casual) para ratos cortos; Historia rica, Mundo abierto, RPG para sesiones largas. Duración manual si existe. |
| Empujón | 10% | En curso/Pausado suben; backlog que espera hace mucho sube un poco; jugado hace días baja. |

- **Filtros previos**: solo estados marcados como *pendiente* (+ sin clasificar), origen propio/familia, nada ocultado ni excluido.
- **Variedad**: se sortea entre el top 10 con probabilidad proporcional al puntaje, para que no salga siempre lo mismo. "Otro" excluye lo ya mostrado.
- **Explicación** en cada tarjeta: "Mood Relajado: Acogedor, Simulación de granja · 96% positivas · lo dejaste Pausado hace 3 semanas".
- **Aprendizaje liviano**: "No para este mood" baja ese juego en ese mood; "Jugar" lo sube. Se guarda localmente.

## Moods = perfiles de tags editables
Cada mood es una lista de tags positivos y negativos con peso, con valores por defecto (p.ej. *Relajado*: + Relajante, Acogedor, Casual, Simulación de granja, Puzles; − Difícil, Soulslike, Terror). El usuario puede editarlos, crear moods propios y borrar los que no use, como con estados y roles.

## Implementación
- `lib/mood.ts` (puro, con tests): perfiles por defecto, puntaje, sorteo, explicación.
- `lib/storage.ts`: `moods`, `moodFeedback`, `snoozed`.
- UI: pestaña **¿Qué juego hoy?** en la biblioteca. Opcional: el ícono de la extensión abre un popup con el selector rápido.
- Tests con el fixture de 50 juegos: "Relajado" no devuelve Soulslikes; "Desafío" sí; respeta filtros y "Hoy no".

## A decidir
1. ¿La lista de moods sirve o cambiarías alguno?
2. ¿Popup rápido al tocar el ícono, o solo pestaña en la biblioteca?
3. ¿"Jugar" debería abrir el juego en Steam directamente?
