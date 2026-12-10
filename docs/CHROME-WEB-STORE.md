# Publicar en la Chrome Web Store

Guía para subir Backlog Manager a la Chrome Web Store y para publicar cada versión nueva. Los textos de la ficha están más abajo, listos para copiar.

Desde la Chrome Web Store también la instalan Brave, Vivaldi, Opera y Edge (Edge ofrece "permitir extensiones de otras tiendas").

## Antes de empezar (una sola vez)

1. Cuenta de Google con **verificación en dos pasos** activada.
2. Registro en el [panel de desarrollador](https://chrome.google.com/webstore/devconsole): aceptar el acuerdo y pagar **US$5** (una sola vez).
3. En **Cuenta**:
   - Nombre del editor: `Guillermo Yarull`.
   - Mail de contacto: verificarlo. Es público en la ficha.
   - Declaración del Espacio Económico Europeo: **cuenta de no comerciante** (extensión gratuita, sin fines comerciales). Si se elige "operador", Google exige publicar dirección y teléfono verificados.

## El paquete

Cada Release de GitHub trae `backlog-manager-chrome-cws.zip`: es el que se sube a la tienda. También se puede generar localmente con `npm run zip:cws` (sale en `.output/`). Diferencias con el zip de Chrome normal:

- **No lleva la clave del ID fijo** (`key`): la tienda no la acepta y le asigna su propio ID.
- La interfaz avisa que las versiones nuevas llegan solas desde la tienda.

> La tienda usa otro ID que el zip de GitHub. Quien pase del zip a la tienda tiene que exportar un backup (⚙ → Tus datos y el respaldo → Exportar) e importarlo en la nueva.

## Primera publicación

En el panel: **Nuevo elemento** → subir el zip. Después completar cada pestaña.

### Paquete
Nada que tocar: toma nombre, versión e íconos del zip.

### Ficha de la tienda (Store listing)
- **Idioma:** la ficha principal queda en inglés (el `default_locale` es `en`). Agregar la traducción **Español** con el desplegable de idioma y pegar la descripción en español.
- **Descripción:** ver [Textos de la ficha](#textos-de-la-ficha).
- **Categoría:** *Entretenimiento* (o *Herramientas*).
- **Ícono de la tienda (128×128):** `public/icon/128.png`.
- **Capturas (1280×800), en orden:** son datos de ejemplo, no una biblioteca real.
  - Globales y localizadas en inglés: las cinco de `store/screenshots/en/`.
  - Localizadas en español: las cinco de `store/screenshots/es/`.
- **Imagen promocional pequeña (440×280):** `store/promo-440x280.png`.
- **Sitio web oficial:** `https://github.com/Gyarull/backlog-manager`
- **URL de asistencia:** `https://github.com/Gyarull/backlog-manager/issues`

### Prácticas de privacidad
- **Propósito único:** ver abajo.
- **Justificación de permisos:** ver abajo, uno por uno.
- **¿Usa código remoto?** No.
- **Chat con IA (desde 0.5.0):** lo que el usuario escribe en el chat de "¿Qué juego hoy?" (y los nombres de etiquetas de su biblioteca) va a Pollinations.ai, un servicio de IA gratuito sin cuenta, solo cuando envía un mensaje. No llega al desarrollador y no necesita permisos nuevos (la API permite CORS). Revisar en el panel si Google pide declararlo (la categoría más cercana es *Comunicaciones personales*); la descripción y la política de privacidad lo explican.
- **Uso de datos:** no marcar ninguna categoría. La extensión no envía datos al desarrollador ni a terceros: todo queda en el navegador, y solo habla con Steam en nombre del usuario. Marcar las tres certificaciones (no vender datos, no usarlos para otros fines, no usarlos para crédito).
- **Política de privacidad:** `https://github.com/Gyarull/backlog-manager/blob/main/PRIVACY.md`

### Distribución
- **Visibilidad:** Pública.
- **Regiones:** todas.

Por último, **Enviar para revisión**. Suele tardar entre 1 y 3 días; puede tardar más la primera vez porque la extensión pide acceso a sitios de Steam. Google avisa por mail.

### Cuando la aprueben
- Copiar el link de la ficha y agregarlo al README, README.es, INSTALL e INSTALAR (sección Chrome) como opción principal, dejando el zip como alternativa.

## Versiones nuevas

Con la subida automática configurada (abajo), alcanza con publicar la versión en GitHub (tag `vX.Y.Z`): el workflow **Release** llama a **Chrome Web Store**, que sube `backlog-manager-chrome-cws.zip` y lo envía a revisión. Se publica sola cuando Google la aprueba.

- Si todavía hay otra versión en revisión, el workflow no sube nada (para no reiniciar la espera) y deja un aviso. Cuando la aprueben: **Actions** → **Chrome Web Store** → **Run workflow** con el tag (p.ej. `v0.2.0`).
- La versión del zip tiene que ser mayor que la publicada.
- Los cambios de la ficha (textos, capturas) se siguen haciendo en el panel.

**A mano** (sin la subida automática): descargar `backlog-manager-chrome-cws.zip` de la Release → en el panel, el elemento → **Paquete** → **Subir paquete nuevo** → **Enviar para revisión**.

### Subida automática (una sola vez)

La API no crea elementos: la primera versión tiene que estar subida desde el panel (ya lo está). Se usa una cuenta de servicio de Google, sin contraseñas.

1. **Google Cloud**: entrar a [console.cloud.google.com](https://console.cloud.google.com) con la misma cuenta del panel y crear un proyecto (p.ej. `backlog-manager`). Es gratis; no pide tarjeta para esto.
2. En **APIs y servicios** → **Biblioteca**, buscar **Chrome Web Store API** y **Habilitar**.
3. En **IAM y administración** → **Cuentas de servicio** → **Crear cuenta de servicio** (p.ej. `cws-upload`). No hace falta darle roles; terminar.
4. Entrar a la cuenta creada → **Claves** → **Agregar clave** → **Crear clave nueva** → **JSON**. Se descarga un archivo `.json`: es una credencial, no se comparte ni se sube al repo.
5. **Panel de la Chrome Web Store** → **Cuenta**: agregar el email de la cuenta de servicio (termina en `iam.gserviceaccount.com`) y guardar. Se permite una sola cuenta de servicio por publicador.
6. Anotar el **ID de publicador** (panel → **Configuración** del publicador) y el **ID del elemento** (32 letras, en la pestaña **Paquete** del elemento o en su URL). No es el mismo ID que la versión que se instala desde GitHub.
7. **GitHub** → el repo → **Settings** → **Secrets and variables** → **Actions**:
   - Pestaña **Secrets** → **New repository secret**: `CWS_SERVICE_ACCOUNT` con el contenido completo del `.json`.
   - Pestaña **Variables** → **New repository variable**: `CWS_PUBLISHER_ID` y `CWS_EXTENSION_ID`.
8. Borrar el `.json` descargado (si hace falta, se crea otra clave).

Para probarlo sin publicar una versión nueva: **Actions** → **Chrome Web Store** → **Run workflow** con el tag de una Release que tenga versión mayor que la publicada en la tienda.

Si la clave se filtra: borrarla en Google Cloud (Cuenta de servicio → Claves) y crear otra.

---

## Textos de la ficha

### Propósito único (Single purpose)

> Helps Steam users manage their game backlog: it syncs the user's own Steam library, lets them track status, roles, notes and ratings, shows which similar games they already own on Steam store pages, and suggests what to play from their library.

### Justificación de permisos

| Permiso | Justificación |
|---|---|
| `storage` | Stores the user's synced library, statuses, roles, notes and ratings locally, and keeps an optional backup in the user's own browser account (storage.sync). Nothing is sent to the developer. |
| `alarms` | Schedules the automatic backup a few seconds after the user's last change, so it still runs when the service worker is suspended. |
| `cookies` | Reads the access token inside the user's own Steam session cookie (steamLoginSecure) to request their playtime and Steam Family library from Steam's official Web API (api.steampowered.com); Steam no longer exposes this token in any other way. The extension only reads this cookie; it never changes or removes cookies. The token is only sent to Steam, never stored or sent anywhere else. |
| Acceso a `store.steampowered.com`, `*.steampowered.com`, `steamcommunity.com` | Reads the user's own library, playtime, Steam Family games and own Steam reviews from Steam using the session the user already has in the browser, and shows the "similar games you already own" panel on Steam store pages. On a game page it can fill the review form with the user's note; it never publishes a review. The extension does not access any other site. |

### Descripción en inglés (principal)

```
Before buying a game on Steam, see which similar games you already own — and actually play them.

Backlog Manager syncs your Steam library with the session you already have in the browser (no password, no account) and adds four things:

• "Do you really need it?" panel on every Steam store page: the most similar games you already own, with your hours, status and the tags they share. It also tells you when the game is already in your Steam Family library.

• A library page for your backlog: statuses (Backlog, In progress, Paused, Played…) that you can recommend or hide, roles (Main, Filler, With friends), notes and a personal 1–5 star rating, with filters (including "never opened"), bulk editing and search. Import your Steam review into a note, or turn a note into a review (you always publish it yourself).

• "What should I play today?": pick a mood (relaxed, story, adrenaline, challenge, think, with friends) and how much time you have, and reveal three face-down cards from your own library, each one with its % match and the reasons behind it. Or just write what you feel like playing: a free AI chat (no account or key) turns it into tags.

• Status reminders in a notification bell: optional suggestions when a game seems to be in the wrong status ("You opened it yesterday and it isn't in Playing. Move it?"). One click answers; nothing changes on its own.

Private by design
• Everything stays in your browser. No servers, no tracking, no ads.
• Uses your existing Steam session; an optional Steam Web API key also works.
• Automatic backup in your browser account, plus export/import.

Available in English and Spanish (it follows your browser's language).

Free and open source (MIT): https://github.com/Gyarull/backlog-manager

Not affiliated with Valve or Steam.
```

### Descripción en español (traducción)

```
Antes de comprar un juego en Steam, mirá qué juegos parecidos ya tenés, y jugalos.

Backlog Manager sincroniza tu biblioteca de Steam con la sesión que ya tenés abierta en el navegador (sin contraseña ni cuentas nuevas) y suma cuatro cosas:

• Panel "¿Lo necesitás?" en cada página de la tienda de Steam: los juegos más parecidos que ya tenés, con tus horas, tu estado y las etiquetas en común. También te avisa si el juego ya está en la biblioteca de tu grupo familiar.

• Una biblioteca para tu backlog: estados (Backlog, En curso, Pausado, Jugado…) que podés recomendar u ocultar, roles (Principal, Filler, Con Amigos), notas y puntaje personal de 1 a 5 estrellas, con filtros (incluido "nunca abiertos"), edición en lote y búsqueda. Importá tu reseña de Steam a la nota, o pasá una nota a reseña (siempre la publicás vos).

• "¿Qué juego hoy?": elegí un mood (relajado, historia, adrenalina, desafío, pensar, con amigos) y cuánto tiempo tenés, y revelá tres cartas boca abajo de tu propia biblioteca, cada una con su % de afinidad y su explicación. O escribí qué tenés ganas de jugar: un chat con IA gratuito (sin cuenta ni clave) lo traduce a etiquetas.

• Recordatorios de estado en una campanita de notificaciones: sugerencias opcionales cuando un juego parece estar en el estado equivocado ("Lo abriste ayer y no está en Jugando. ¿Lo pasamos?"). Se responde con un click; nada cambia solo.

Privada por diseño
• Todo queda en tu navegador. Sin servidores, sin rastreo, sin publicidad.
• Usa tu sesión de Steam; también funciona con una API key de Steam opcional.
• Respaldo automático en tu cuenta del navegador, y exportar/importar.

En español e inglés (usa el idioma del navegador).

Gratis y de código abierto (MIT): https://github.com/Gyarull/backlog-manager

No afiliado con Valve ni con Steam.
```

## Material gráfico

- `store/icon.svg`: fuente del ícono. Los PNG de `public/icon/` salen de ahí (16, 32, 48 y 128 px).
- `store/promo.html`: fuente de la imagen promocional; se captura con el navegador a 440×280.
- `store/screenshots/en/` y `store/screenshots/es/`: capturas de 1280×800 con una biblioteca de ejemplo, en cada idioma. Se arman con `store/screenshot.html` (título, subtítulo y una captura de la app de 1120×680).
