# Plan 0.4+: reseñas de Steam y juegos de otras plataformas

Estado: **propuesta, sin decidir** (2026-12-04, revisada con el feedback del usuario).
El costo se mide en **sesiones**. Una sesión ≈ un paso del roadmap de la 0.3: implementación, tests y prueba en Edge.
El usuario principal es el propio autor: se prioriza resolver bien su caso; si le sirve a otros, mejor.

---

## Idea 1: notas ⇄ reseñas de Steam

**Historias**
- Al pasar el mouse por el ícono de notas, saber si ya hice una reseña en Steam y que me ofrezca importarla a la nota.
- Si tengo nota y no reseña, que me avise y me deje llevar el texto a una reseña del juego con un botón.

### Resultado del spike (2026-12-04, solo lectura, con la cuenta del autor): VIABLE
- **Lista de reseñas**: `steamcommunity.com/profiles/<id>/recommended/?p=N` redirige a la URL personalizada y responde con la sesión.
  - Son 31 reseñas en 4 páginas de 10, que se leen en ~3 s.
  - Cada `.review_box` trae appid (link `/recommended/<appid>/`), pulgar (`icon_thumbsUp/Down.png`), texto (`.content`, solo con `<br>`) y fecha (`.posted`).
  - La fecha viene en el idioma del perfil y es poco útil para parsear; mejor no depender de ella.
- **Texto completo**: la lista muestra el texto ya formateado (la más larga, 2461 caracteres). La página `/recommended/<appid>/` trae además el texto original con su formato de Steam (`[b]…[/b]`) en el editor oculto `#ReviewEditTextArea`: eso es lo que se importa (1 pedido, solo al importar). *Corrección 0.4.0: el spike había medido 5267 por error; no hay recorte.*
- **Largos**: 11 de 31 reseñas superan los 500 caracteres. Con el tope actual, un tercio quedaría recortado.
- **Formulario en la tienda**:
  - En la página de un juego propio está `#review_container`, con `textarea#game_recommendation` (`maxlength="8000"`: **este es el límite real**), `#VoteUpBtn` y `#VoteDownBtn`, además de visibilidad e idioma.
  - Si ya reseñaste, el mismo formulario dice "Actualiza tu reseña" y **trae tu texto completo precargado**.
- **Juegos de la familia**: la página no tiene formulario de reseña, así que el botón "Pasar a reseña" solo va en juegos propios.
- **Respaldo en la nube hoy**: 14,8 KB de 95 KB (1135 juegos con datos). Comprimido (0.4.0) ocupa 6,6 KB. Igual conviene comprimir y recortar como red de seguridad para bibliotecas con más notas.
- **Conclusión**: la opción A (notas de hasta **8000** caracteres, el `maxlength` del formulario de Steam) es viable, con la compresión del respaldo como seguridad. La opción B queda como alternativa si no se quiere tocar el respaldo.

### Leer tus reseñas: viable
- Las reseñas están en tu perfil: `steamcommunity.com/profiles/<steamid>/recommended/`, con 10 por página, y por juego en `.../recommended/<appid>/`.
  - Ya tenemos permiso para `steamcommunity.com` y la sesión del usuario.
  - Es HTML, no una API: hay que parsearlo.
- En la página del juego en la tienda, con sesión iniciada, Steam muestra tu reseña si la tenés.
- **Hover en la biblioteca:** al sincronizar se trae la lista de reseñas (pocos pedidos) y se guarda `{ appid: { up, updated } }`. El texto se pide recién al importar.

### Escribir la reseña: Steam rellena, el usuario publica
- **Descartado: publicar por el usuario** (POST a un endpoint interno de Steam).
  - Sería automatizar una acción en Steam, y el Acuerdo de Suscriptor lo prohíbe.
  - Usa endpoints no documentados.
  - La reseña exige elegir 👍 o 👎, que es una decisión del usuario.
- **Propuesta:** "Pasar a reseña" abre la página del juego. El content script **rellena el cuadro de reseña de Steam** con la nota y hace scroll hasta ahí. El usuario elige 👍 o 👎 y toca **Publicar**.
- Si Steam cambia el formulario, solo falla el rellenado y queda un botón para copiar el texto.
- Steam solo deja reseñar productos de **tu cuenta**. En los juegos de familia probablemente no aparezca el botón; hay que verificarlo en el spike.

### Largo de las notas: las dos opciones
Hoy el tope es **500 caracteres** (`NOTE_MAX`). Las reseñas de Steam admiten mucho más: la comunidad cita **8000 caracteres**, aunque Valve no lo documenta y hay reportes distintos.

El tope existe por el **respaldo en la cuenta del navegador** (`storage.sync`):
- todo el respaldo tiene que entrar en ~95 KB (`SYNC_LIMIT_BYTES`);
- si se pasa, **no se respalda nada** (error `excede-limite`);
- el almacenamiento local y el archivo exportado no tienen ese problema.

**Opción A: ampliar las notas al largo de la reseña (~8000)**
- Pro: la nota y la reseña son el mismo texto; se puede escribir la reseña completa en la extensión.
- Contra: alcanzan **unas 10 o 12 notas largas** para llenar el respaldo, y entonces deja de respaldarse todo (estados, roles, puntajes).
- Para que no se rompa hace falta, además:
  1. **Comprimir el respaldo** (gzip con `CompressionStream`; el texto en español se reduce unas 3 veces). Esto sirve igual para todos.
  2. Si aun así no entra, **recortar en la copia de la nube** las notas más largas, con aviso: "Tus notas largas se respaldan completas solo al exportar". El texto completo sigue en el navegador y en el archivo exportado.
  3. En la UI: un editor más alto en la biblioteca; en el panel de la tienda y en los carteles, la nota recortada con "ver más".
- Costo: **1 sesión extra** (compresión y recorte en la nube, con tests).

**Opción B: mantener 500 y recortar con "… ver más"**
- Al importar una reseña larga, la nota guarda los primeros ~480 caracteres y termina en **"… ver más"**, un link a la reseña en Steam (`.../recommended/<appid>/`).
- Pro: sin riesgo para el respaldo y sin cambios de formato. La reseña completa sigue en Steam, que es su lugar.
- Contra: la nota queda como resumen. "Pasar a reseña" solo lleva hasta 500 caracteres, que alcanza para una reseña corta y se puede seguir escribiendo en Steam.
- Costo: ya incluido en el plan base.

**Recomendación:** empezar con **B** porque es seguro y rápido, y **sumar la compresión del respaldo de todos modos**, porque da margen para todo lo demás (por ejemplo, los juegos manuales de la idea 2). Si después se extrañan las notas largas, pasar a A sobre esa base: la compresión ya va a estar hecha.

Pendiente de medir en el spike: cuántos KB ocupa hoy tu respaldo, en ⚙ › Tus datos.

### Cuándo se ofrece, sin molestar
- **Hover en el ícono de notas:**
  - "Tenés una reseña en Steam (👍). Importarla", si la nota está vacía;
  - "Pasar esta nota a una reseña", si hay nota y no hay reseña;
  - "Ver tu reseña", si hay las dos.
- **En la tienda:** junto al cuadro de reseña de Steam, "Usar mi nota de Backlog Manager".
- No hay avisos emergentes nuevos.

### Riesgos
- Steam puede cambiar el HTML. Se mitiga con parsers chicos, tests con fixtures grabadas y fallo silencioso: la opción no aparece.
- Privacidad: hay que actualizar PRIVACY y PRIVACIDAD ("lee tus reseñas de Steam para ofrecer importarlas").

### Costo: medio, unas 2 sesiones y un spike corto (más 1 sesión con la opción A)
0. **Spike de solo lectura:**
   - las páginas `/recommended/` y el bloque "tu reseña" en la tienda;
   - el selector del formulario;
   - qué pasa con los juegos de la familia;
   - el tamaño actual del respaldo.
1. **Importar:** lista de reseñas al sincronizar, importar a la nota y hover.
2. **Pasar a reseña:** rellenar el formulario de Steam, i18n y documentación.

---

## Idea 2: juegos de otras plataformas

**Historia:** como usuario, quiero cargar mis juegos de Switch, PlayStation, Xbox, Epic, GOG, físicos, etc., para que el backlog, "¿Qué juego hoy?" y el panel "¿Lo necesitás?" los tengan en cuenta ("ya tenés uno parecido… en tu Switch").

### ¿Steam lo permite? Sí; el riesgo es bajo
- Valve no revisa extensiones, y ninguna regla impide nombrar otras tiendas o plataformas.
- **Antecedente:** [Augmented Steam](https://addons.mozilla.org/addon/augmented-steam/) muestra desde hace años precios de Epic, GOG y otras 40 tiendas en cada página de Steam, y está en la Chrome Web Store y en AMO.
- El Acuerdo de Suscriptor prohíbe la **automatización**, no mostrar datos propios del usuario.
- **Marcas:** nombrar "PlayStation", "Nintendo Switch" o "Xbox" en texto está bien (uso nominativo). Sin usar sus logos. Sumar "No afiliado con Valve, Sony, Microsoft ni Nintendo".
- Las bibliotecas de PSN, Xbox, Nintendo y Epic **no se pueden importar solas** sin servidor: no tienen APIs públicas para extensiones. Por eso la carga es manual, con ayuda.

### Diseño en la biblioteca
- **Columna "Plataforma"** en la tabla. Los juegos de Steam muestran "Steam".
- **Filtro de plataforma**, un desplegable junto a "Propios + familia":
  - la opción predeterminada es **"Todas las plataformas"**;
  - la primera opción es **Steam**;
  - después vienen las plataformas que el usuario usó, en el orden en que las agregó.
- **Aparece solo:** el filtro y la columna no existen mientras haya únicamente juegos de Steam. Se muestran apenas el usuario agrega su primer juego de otra plataforma, y desaparecen si los borra todos.
  - Si el filtro elegido apunta a una plataforma que ya no tiene juegos, vuelve a "Todas".
  - Se guarda como los otros filtros y se limpia con "Restablecer filtros".
- **Botón "Agregar juego"**, que abre una **ventana modal**:
  1. **Nombre**, con búsqueda mientras escribís (ver "Fuentes" abajo). Elegís un resultado o seguís a mano.
  2. **Plataforma:** Switch, PS5/PS4, Xbox, Epic, GOG, Battle.net, físico u otra. La lista es editable, como los estados.
  3. **Etiquetas:** chips sugeridos desde la fuente elegida, editables, con autocompletar sobre la lista oficial de etiquetas de Steam.
  4. **Opcional:** horas, año y portada (si la fuente la trae).
  5. Estado, roles, notas y puntaje igual que en cualquier juego (se editan en la tabla).
- **Editar y borrar:** mismo modal; el borrado se confirma.
- **Duplicados:** si el juego ya está en tu biblioteca de Steam, se avisa ("Ya lo tenés en Steam; ¿lo agregás igual para Switch?"). Tenerlo en dos plataformas es válido.

### Fuentes de metadatos (confiables y sin servidor)
En orden de prioridad:

1. **Tienda de Steam (búsqueda por nombre).** La mayoría de los multiplataforma existen en Steam.
   - Trae **las mismas etiquetas que ya usa la similitud** (el mismo vocabulario y los votos de la comunidad), portada y año.
   - No necesita clave ni permisos nuevos.
   - El juego manual queda **vinculado al appid de Steam**: así el panel de la tienda puede decir "Ya lo tenés… en PlayStation" al visitar ese juego.
   - El endpoint de búsqueda de la tienda no está documentado, aunque es estable. Si falla, se pasa a la siguiente fuente.
2. **Wikidata,** para exclusivos y juegos que no están en Steam.
   - Base abierta (datos CC0, sin atribución obligatoria), sin clave y gratuita.
   - Trae plataformas (P400), género (P136), año, desarrolladora y, cuando existe, el **ID de Steam** (P1733).
   - Los géneros se traducen a etiquetas de Steam con una tabla chica (RPG → RPG, Plataformas → Platformer…), y el usuario confirma.
   - Requiere sumar `wikidata.org` como **permiso opcional**: se pide la primera vez que se usa, así la extensión no amplía sus permisos para quien no lo usa.
   - El género en Wikidata no siempre es consistente: por eso las etiquetas son sugerencias.
3. **A mano:** autocompletar de etiquetas de Steam, más **"Se parece a…"** (copiar las etiquetas de un juego de tu biblioteca).

**Descartadas por ahora:**
- **IGDB:** requiere credenciales de app de Twitch con un secreto que no se puede publicar en una extensión.
- **RAWG:** requiere una clave por usuario, su plan gratis es no comercial y exige un backlink. Se podría sumar más adelante como opcional con clave propia, como la API key de Steam.

### Dónde aparecen los juegos manuales
- **Panel "¿Lo necesitás?" en la tienda:** entran entre los parecidos con su insignia ("En tu Switch"), y aparece "Ya lo tenés en…" si están vinculados al appid que estás viendo.
- **"¿Qué juego hoy?":** entran en las cartas. En lugar de ▶ Jugar dice "En tu Switch"; Tienda solo aparece si están vinculados a Steam.
- **Recordatorios:** no aplican, porque no hay actividad automática.
- **"Nunca abiertos":** solo cuentan si cargaste 0 horas a mano.
- **Orden "Añadidos recientemente"** (ya existe desde la 0.3.2): para los manuales se usa la fecha en que los agregaste a la extensión.
- **Respaldo:** entran en export/import y en el respaldo de la nube; con la compresión de la idea 1 sobra lugar.

### Robustez (lo que puede romperse y cómo se evita)
- **Ids:** los juegos manuales usan **ids negativos**, para reutilizar tracking, notas, estados y roles. Un helper `isManual(id)` se usa en todo lo que arma URLs de Steam (ícono, portada, tienda, `steam://run`, vista previa). Hay que revisar cada lugar con tests.
- **Sincronización:** `buildLibrary` y `onlyGames` **nunca tocan** los manuales; van en su propio almacenamiento (`manualGames`) y se combinan al mostrar.
- **Migración:** no hace falta. Es un almacenamiento nuevo, vacío por defecto.
- **Fuentes externas:** se usan solo al agregar o editar, nunca al abrir la biblioteca. Si fallan, el modal sigue funcionando a mano.
- **Privacidad:** a Wikidata o a la tienda solo se envía el nombre que escribís. Hay que actualizar PRIVACY y PRIVACIDAD.

### Costo: alto, unas 4 sesiones
1. **Spike y modelo.** Spike de la búsqueda en la tienda y en Wikidata, con fixtures. Modelo `manualGames`, `isManual` y columna Plataforma con filtro.
2. **Modal.** Alta, edición y borrado, búsqueda en Steam con etiquetas sugeridas, autocompletar y "Se parece a…".
3. **Wikidata y uso.** Wikidata con permiso opcional y tabla de géneros. Integración en el panel de la tienda y en "¿Qué juego hoy?".
4. **Cierre.** Respaldo, i18n, documentación, ficha y capturas.

---

## Orden recomendado
1. **0.4.0: reseñas**, con la opción B y la compresión del respaldo. Es barata, 100 % Steam y deja lugar en el respaldo para lo que sigue.
2. **0.5.0: otras plataformas.** Es la más grande, y conviene encararla con el respaldo ya comprimido.

Cada una arranca con su spike de solo lectura y en plan mode, en su propia rama. Las intermedias salen solo para Firefox; la Chrome Web Store recibe la versión cerrada.

## Fuentes
- Augmented Steam: https://addons.mozilla.org/addon/augmented-steam/ · https://pcgamer.com/i-cant-use-steam-without-this-browser-extension-anymore
- Acuerdo de Suscriptor de Steam: https://store.steampowered.com/subscriber_agreement/
- Reseñas de Steam: https://partner.steamgames.com/doc/store/reviews · límite de caracteres según la comunidad: https://steamcommunity.com/discussions/forum/1/3279192886594953582
- Endpoint interno de publicación de reseñas (no usar): https://gist.github.com/woctezuma/8817d73e6f68ef2a2a7d4c9e269be1e0
- Wikidata Query Service: https://www.mediawiki.org/wiki/Wikidata_Query_Service/User_Manual
- Términos de la API de RAWG: https://rawg.io/tos_api · https://rawg.io/apidocs
