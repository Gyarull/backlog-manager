# Política de privacidad — Backlog Manager

🌐 **Español** · [English](PRIVACY.md)

_Última actualización: 10 de diciembre de 2026_

Backlog Manager es una extensión de navegador creada por Guillermo Yarull. Esta política explica qué datos usa y por qué. Resumen: **tus datos no salen de tu navegador, salvo los pedidos que se le hacen directamente a Steam.**

## Qué datos usa

| Dato | Para qué | Dónde queda |
|---|---|---|
| Lista de juegos, horas jugadas, última vez jugado y cuándo entró cada juego a tu biblioteca | Mostrar tu biblioteca y calcular recomendaciones | Solo en el almacenamiento local de la extensión en tu navegador |
| Estados, roles, puntajes, notas y configuración que vos cargás | Gestionar tu backlog | Solo en tu navegador |
| Qué juegos reseñaste en Steam (👍 o 👎) y, cuando lo pedís, el texto de una reseña | Ofrecerte importar una reseña a la nota, o pasar una nota a reseña | Solo en tu navegador |
| Datos públicos de la tienda (nombre, tags, reseñas, compatibilidad con Steam Deck) | Comparar juegos y explicar recomendaciones | Caché local en tu navegador |
| Identificador de tu cuenta de Steam (SteamID) | Saber qué cuenta está vinculada y evitar mezclar bibliotecas | Solo en tu navegador |
| API key de Steam (opcional) | Sincronizar sin sesión iniciada | Solo en tu navegador. Nunca se exporta ni se envía a otro lugar que no sea Steam |

## Con quién se comunica

### Respaldo en tu cuenta del navegador

Tus estados, roles, notas y configuración (**nunca** la API key ni la biblioteca) se respaldan con el almacenamiento sincronizado del propio navegador (`storage.sync`). Si tenés activada la sincronización (Firefox Sync, cuenta de Google en Chrome o cuenta Microsoft en Edge), **tu navegador** los guarda en tu cuenta para que no se pierdan al reinstalar y estén en tus otros dispositivos. Ese servicio lo provee el fabricante del navegador bajo su propia política de privacidad; Backlog Manager no tiene acceso a esos servidores. Podés desactivarlo en ⚙ Configuración → Tus datos y el respaldo.

### Aviso de versiones nuevas

Una vez por día como máximo, al abrir la biblioteca, la extensión consulta la última versión publicada en la API pública de GitHub (`api.github.com/repos/Gyarull/backlog-manager/releases/latest`). Es una consulta anónima: **no envía ningún dato tuyo**. En Chrome, las actualizaciones las instala el navegador desde la Chrome Web Store. En Firefox, el propio navegador consulta `raw.githubusercontent.com/Gyarull/backlog-manager/main/updates.json` para instalar actualizaciones.

### Chat con IA (opcional)

Con el asistente de juegos (un globo de chat en la biblioteca) podés escribir qué tenés ganas de jugar. Cuando enviás un mensaje, la extensión envía a [Pollinations.ai](https://pollinations.ai) (`text.pollinations.ai`, un servicio de IA gratuito y sin cuenta, operado por Myceli.AI OÜ, Estonia) **solo** lo que escribiste en el chat durante esa sesión y la lista de nombres de etiquetas de tu biblioteca (por ejemplo "Relajantes", "Roguelike"). **No se envían juegos, horas, notas ni datos de tu cuenta**, y no hay clave ni cuenta. Según su [política de privacidad](https://pollinations.ai/privacy), Pollinations no usa los textos para entrenar modelos sin consentimiento, puede guardar las respuestas en caché hasta 30 días y usa tu dirección IP solo para aplicar su límite gratuito. No escribas datos personales en el chat. El chat viene apagado hasta que lo activás, y no se envía nada hasta que mandás un mensaje; podés volver a apagarlo en ⚙ → **¿Qué juego hoy?**. En Firefox, el navegador te pide consentimiento la primera vez.

### Otras conexiones

Aparte de lo anterior, la extensión se conecta **únicamente con servidores de Steam / Valve** (`store.steampowered.com`, `api.steampowered.com`, `steamcommunity.com` y sus imágenes), usando tu propia sesión del navegador o tu API key. No existe un servidor de Backlog Manager.

**Reseñas de Steam**: la extensión lee tu propia lista de reseñas en `steamcommunity.com`. Puede rellenar el formulario de reseña de Steam con tu nota, pero **nunca publica** nada: vos elegís 👍 o 👎 y tocás Publicar.

**No** recolectamos, vendemos ni compartimos datos con terceros. **No** hay analíticas, publicidad ni rastreo.

## Permisos

- **storage**: guardar tu biblioteca y configuración localmente.
- **alarms**: programar el respaldo automático poco después de tu último cambio.
- **Acceso a sitios de Steam**: leer tu biblioteca con tu sesión, consultar datos públicos de la tienda y mostrar el panel en las páginas de juegos.
- **cookies**: leer el token de acceso que viene dentro de la cookie de tu sesión de Steam (`steamLoginSecure`) para pedirle a la API de Steam tus horas jugadas y la biblioteca de tu grupo familiar. Las cookies solo se leen: nunca se modifican ni se borran. El token se envía solo a Steam (`api.steampowered.com`) y nunca se guarda ni se exporta.

## Control de tus datos

- **Exportar**: ⚙ Configuración → Tus datos y el respaldo → Exportar.
- **Borrar la biblioteca sincronizada**: ⚙ Configuración → Desvincular cuenta.
- **Borrar todo**: ⚙ Configuración → **Borrar mis datos** (también se ofrece al desvincular la cuenta). Borra todo lo que la extensión guarda en este navegador y, si lo marcás, el respaldo en tu cuenta del navegador. Desinstalar la extensión también borra sus datos locales.

## Contacto

Preguntas o pedidos sobre privacidad: abrí un issue en [github.com/Gyarull/backlog-manager](https://github.com/Gyarull/backlog-manager/issues).

_Backlog Manager no está afiliado con Valve Corporation. Steam es una marca registrada de Valve Corporation._
