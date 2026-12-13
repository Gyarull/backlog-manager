# Backlog Manager

> Extensión gratuita y de código abierto para gestionar tu backlog de Steam, ver qué juegos **parecidos ya tenés** antes de comprar y elegir **qué jugar hoy** según tu mood.

Creada por **[Guillermo Yarull](https://github.com/Gyarull)** · Licencia [MIT](LICENSE) · [☕ Cafecito](https://cafecito.app/livier) · *No afiliada con Valve ni Steam.*

🌐 **Español** · [English](README.md)

> La extensión está en **español e inglés**: usa el idioma del navegador y lo podés cambiar en ⚙ Configuración → Idioma.

---

## Qué hace

- **¿Lo necesitás?** — En cada página de juego de la tienda de Steam aparece un panel con los juegos **parecidos que ya tenés**: horas jugadas, estado, roles y tags en común. Antes de comprar, sabés si ya tenés algo igual sin empezar.
- **Tu biblioteca, sin planillas** — Sincroniza juegos, horas, última vez jugado y reseñas usando tu propia sesión de Steam. Distingue juegos **propios**, de tu **grupo familiar** y otros (demos, reembolsados).
- **Estados y roles a tu medida** — Backlog, En curso, Pausado… y roles como Principal, Filler o Con Amigos (un juego puede tener varios). Todo editable, con descripciones. Elegís qué estados se recomiendan y podés ocultar los que no querés ver más (quedan a un filtro de distancia).
- **¿Qué juego hoy?** — Elegís mood (Relajado, Historia, Adrenalina, Desafío, Pensar, Con amigos, Sorprendeme) y tiempo disponible; te reparte 4 juegos **de tu biblioteca** como cartas boca abajo para revelar (se puede apagar), cada una con su % de afinidad y el porqué.
- **Asistente de juegos** — Tocá "Contame" y escribí qué tenés ganas de jugar ("30 minutos para despejarme, nada de terror", "algo parecido a Hades"), y ajustalo charlando ("más corto", "con amigos"). Las cartas se dan vuelta solas y te cuenta qué juego de tu biblioteca encaja mejor y por qué. Sin IA y sin que nada salga de tu navegador: entiende español e inglés con sus propios diccionarios y las etiquetas de tu biblioteca. Si no te entiende, te dice qué palabra no conoce y te ofrece unas preguntas rápidas para ayudarte a elegir. Guardá un pedido como mood propio, o apagá el asistente.
- **Notificaciones y recordatorios de estado** — Una campanita abajo a la derecha junta el resultado de la sincronización, los avisos del respaldo y las sugerencias de estado; las nuevas saltan unos segundos y quedan ahí sin leer. Las sugerencias aparecen cuando un juego parece estar en el estado equivocado: "Abriste Hades ayer y no está en Jugando. ¿Lo pasamos?" o "Hace 45 días que no abrís Celeste. ¿Ya lo terminaste?". También reconoce lo que acabás de conseguir: "¿Te compraste algo nuevo? ¿Lo pasamos a Jugando?". Se responde con un click; nada cambia solo.
- **Puntaje personal** — Puntuá cualquier juego de 1 a 5 estrellas y guardá tus notas. Filtrá por estado, rol o por los juegos que compraste y **nunca abriste**, y ordená por cualquier columna. ¿No tenés casco VR? Ocultá los juegos solo VR con una opción.
- **Notas ⇄ reseñas de Steam** — Las notas admiten hasta 8000 caracteres, como una reseña de Steam. Importá a la nota una reseña que ya escribiste (o todas de una vez), o pasá una nota a reseña: se abre la página de la tienda con el formulario relleno, y vos elegís 👍 o 👎 y publicás. La extensión nunca publica por vos.
- **Privado por diseño** — Sin servidores, sin cuentas, sin analíticas. Tus datos quedan en tu navegador. Ver [PRIVACIDAD.md](PRIVACIDAD.md).
- **Respaldo automático** — Estados, roles y notas se respaldan en tu cuenta del navegador (Firefox Sync, Google o Microsoft) si tenés la sincronización activada, y se ofrecen para restaurar al reinstalar. Sin sincronización, desinstalar la extensión los borra: usá **Exportar** de vez en cuando. El botón de descarga (junto a la cantidad de juegos) o **Excel** baja toda tu biblioteca en una planilla (estados, horas, puntajes, reseñas y notas) para leerla o guardarla fuera de la extensión.

El sistema sugiere; **vos decidís**. Nunca cambia estados ni roles por su cuenta.

## Instalación

| Navegador | Descarga | Cómo |
|---|---|---|
| **Firefox** | [⬇ backlog-manager-firefox.xpi](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-firefox.xpi) | Abrilo con Firefox y tocá **Agregar**. |
| **Chrome, Edge, Brave** | [Chrome Web Store](https://chromewebstore.google.com/detail/backlog-manager/mgiikfbjmajjjgkcjhedhinnppppfpla) | Tocá **Agregar a Chrome**. Se actualiza sola. |
| **Opera** o sin la tienda | [⬇ backlog-manager-chrome.zip](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-chrome.zip) | Descomprimí y cargalo en modo desarrollador. |

Paso a paso con todos los detalles: **[INSTALAR.md](INSTALAR.md)**.

### Desde el código

Requisitos: Node.js 20 o superior.

```bash
npm install
npm run build            # Chrome → .output/chrome-mv3
npm run build:firefox    # Firefox → .output/firefox-mv2
```

- **Chrome**: `chrome://extensions` → Modo desarrollador → *Cargar descomprimida* → elegí la carpeta `.output/chrome-mv3`.
- **Firefox**: `about:debugging#/runtime/this-firefox` → *Cargar complemento temporal* → elegí `.output/firefox-mv2/manifest.json`.

Con la sesión de Steam iniciada en ese navegador, tocá el ícono de la extensión, después tu cuenta (arriba a la derecha) y **Vincular esta cuenta**. Si preferís no usar tu sesión, podés cargar una API key de Steam en ⚙ Configuración (hay un tutorial ahí mismo).

## Ideas, errores y aportes

- 💡 **¿Querés una función nueva?** [Sugerila acá](https://github.com/Gyarull/backlog-manager/issues/new?template=feature_request.yml).
- 🐞 **¿Encontraste un error?** [Reportalo acá](https://github.com/Gyarull/backlog-manager/issues/new?template=bug_report.yml).
- 💬 **¿Preguntas o ideas sueltas?** [Discusiones](https://github.com/Gyarull/backlog-manager/discussions).
- 🛠️ **¿Querés programar algo?** Leé [CONTRIBUTING.es.md](CONTRIBUTING.es.md).

## Apoyar el proyecto

Backlog Manager es y va a seguir siendo gratis. Si te sirve y querés apoyarlo, podés **[invitarme un cafecito ☕](https://cafecito.app/livier)**. Dejar una reseña en la tienda o compartirlo también ayuda muchísimo.

## Cómo funciona (técnico)

- **Stack**: [WXT](https://wxt.dev) + React + TypeScript. Un solo código para Chrome (MV3) y Firefox (MV2).
- **Datos de Steam**: la biblioteca y las horas se leen con la sesión del navegador; tags, reseñas y compatibilidad con Steam Deck salen de `IStoreBrowseService/GetItems` (50 juegos por llamada). Algunos endpoints no son oficiales y pueden cambiar; la API key queda como alternativa.
- **Similitud**: coseno entre vectores de tags ponderados por IDF.
- **Mood**: puntaje explicable (mood, afinidad con lo que más jugaste, calidad por Wilson, encaje de tiempo y empujón), con algo de azar para variar.
- **Tests**: `npm test` corre contra respuestas reales de Steam grabadas en `fixtures/`, sin red.

Documentación de diseño en [`docs/`](docs/). El proyecto se desarrolló con [Claude Code](https://claude.com/claude-code); las decisiones de producto y la revisión son del autor.

## Aviso legal

Backlog Manager es un proyecto independiente. **No está afiliado, asociado ni respaldado por Valve Corporation.** Steam y el logo de Steam son marcas registradas de Valve Corporation. Los datos de juegos provienen de Steam y pertenecen a sus respectivos dueños.

## Licencia

[MIT](LICENSE) © 2026 Guillermo Yarull. Podés usar, modificar y redistribuir el código conservando el aviso de copyright y la autoría.
