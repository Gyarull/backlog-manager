# Changelog · Novedades

Each published release takes its notes from this page, in English and Spanish. Format: one `## [version] - date` section per release, with an `### English` and an `### Español` subsection of short, user-facing bullets.

Cada versión publicada toma sus notas de esta página, en inglés y español. Formato: una sección `## [versión] - fecha` por versión, con las subsecciones `### English` y `### Español`, en viñetas cortas pensadas para usuarios.

## [0.6.0] - 2026-12-13

### English
- **"Refresh" (formerly "Others") no longer repeats itself**: each press deals games you haven't seen in the last day, going through everything that fits before repeating. Those cards flip over by themselves; the face-down cards are kept for the first hand.
- **The assistant understands much more**: planes, war, ships, trains, management, factories, cooking, fishing, pirates, dinosaurs, robots, visual novels, party games, idle games and more, plus "filler" for something quick. It also catches words close to your library's tags ("medieval").
- **When it doesn't understand you**, it tells you which word it didn't get and offers **"Help me choose"**: four quick questions with buttons (time, alone or with friends, mood and a theme from your library).
- The Excel export in the library is now a small download button, with its explanation on hover.

### Español
- **"Renovar" (antes "Otras") ya no repite**: cada vez reparte juegos que no viste en el último día, y pasa por todos los que encajan antes de repetir. Esas cartas se dan vuelta solas; las cartas boca abajo quedan para la primera mano.
- **El asistente entiende mucho más**: aviones, guerra, barcos, trenes, gestión, fábricas, cocina, pesca, piratas, dinosaurios, robots, novelas visuales, juegos de fiesta, idle y más, y "filler" para algo rápido. También reconoce palabras parecidas a las etiquetas de tu biblioteca ("medieval").
- **Cuando no te entiende**, te dice qué palabra no conoce y te ofrece **"Ayudame a elegir"**: cuatro preguntas rápidas con botones (tiempo, solo o con amigos, qué onda y un tema de tu biblioteca).
- Exportar a Excel desde la biblioteca ahora es un botoncito de descarga, con su explicación al pasar el mouse.

## [0.5.3] - 2026-12-12

### English
- "What should I play today?": the tooltips of the buttons at the bottom of each card (store, swap, later, never) were cut off by the card. They now open upwards and can be read in full.

### Español
- "¿Qué juego hoy?": los textos de ayuda de los botones al pie de cada carta (tienda, cambiar, más tarde, nunca) quedaban cortados por la carta. Ahora se abren hacia arriba y se leen completos.

## [0.5.2] - 2026-12-12

### English
- **Tidier settings**: ⚙ is now split into categories (General, What should I play today?, Library and statuses, Your data, Updates, Advanced) that open and close. Each one shows a short summary of how it's set, and the ones you leave open are remembered.
- **Search box** at the top: type "Excel", "VR", "language" or "API key" and the matching category opens.
- "About" stays at the bottom of the panel, always in view.
- **"Delete my data" is harder to reach**: it's at the end of Advanced, inside a red box, and you have to type DELETE before the button works. The same applies from the account menu.

### Español
- **Configuración más ordenada**: ⚙ ahora está dividida en categorías (General, ¿Qué juego hoy?, Biblioteca y estados, Tus datos, Actualizaciones, Avanzado) que se abren y se cierran. Cada una muestra un resumen de cómo está configurada, y las que dejás abiertas se recuerdan.
- **Buscador** arriba: escribí "Excel", "VR", "idioma" o "API key" y se abre la categoría que corresponde.
- "Acerca de" queda fijo al pie del panel, siempre a la vista.
- **"Borrar mis datos" queda más lejos**: está al final de Avanzado, dentro de un recuadro rojo, y hay que escribir BORRAR para que el botón funcione. Lo mismo desde el menú de la cuenta.

## [0.5.1] - 2026-12-12

### English
- **Export your library to Excel**: the new "⭳ Excel" button (next to the game count in the library, and in ⚙ → Backup) downloads a spreadsheet with every game: status, roles, your rating and review, notes, hours, dates, Steam rating, Steam Deck, tags and a store link. It has filters, a fixed header row and a Summary sheet with totals by status and role. It's made in your browser; nothing is sent anywhere.
- "What should I play today?": with the assistant open, the chat sits next to the cards and no longer covers the footer.

### Español
- **Exportá tu biblioteca a Excel**: el botón nuevo "⭳ Excel" (junto a la cantidad de juegos en la biblioteca, y en ⚙ → Respaldo) baja una planilla con todos tus juegos: estado, roles, tu puntaje y tu reseña, notas, horas, fechas, valoración en Steam, Steam Deck, etiquetas y link a la tienda. Trae filtros, la primera fila fija y una hoja Resumen con totales por estado y por rol. Se arma en tu navegador; no se envía a ningún lado.
- "¿Qué juego hoy?": con el asistente abierto, el chat queda al costado de las cartas y ya no tapa el pie de página.

## [0.5.0] - 2026-12-12

### English
- **Game assistant in "What should I play today?"**: click "Tell me" (it takes the place of "Surprise me") and write what you feel like playing: "I have 30 minutes and want to unwind", "a good story for the weekend, no horror", "something like Hades". Keep refining it ("shorter", "with friends", "others") or use the quick buttons. The cards flip over by themselves and it tells you which game fits best and why.
- No AI and nothing leaves your browser: it understands Spanish and English with its own dictionaries, your library's tags and the names of your games. You can turn it off in ⚙.
- **Save a request as your own mood**: it becomes a chip next to Relaxed, Story and the rest. Your moods are included in the backup.
- **New look for "What should I play today?"**: moods and filters in the same style as the library, a summary line and **4 cards** instead of 3 (2×2 on smaller windows). Each card shows its status and reasons as tags, a big Play button and icons for Store, Another, Snooze and Dismiss.

### Español
- **Asistente de juegos en "¿Qué juego hoy?"**: tocá "Contame" (ocupa el lugar de "Sorprendeme") y escribí qué tenés ganas de jugar: "tengo 30 minutos y quiero despejarme", "algo con historia para el finde, nada de terror", "algo parecido a Hades". Ajustalo charlando ("más corto", "con amigos", "otras") o con los botones rápidos. Las cartas se dan vuelta solas y te cuenta qué juego encaja mejor y por qué.
- Sin IA y sin que nada salga de tu navegador: entiende español e inglés con sus propios diccionarios, las etiquetas de tu biblioteca y los nombres de tus juegos. Se apaga en ⚙.
- **Guardá un pedido como mood propio**: queda como chip junto a Relajado, Historia y los demás. Tus moods entran en el respaldo.
- **"¿Qué juego hoy?" renovado**: moods y filtros con el mismo estilo que la biblioteca, una línea de resumen y **4 cartas** en vez de 3 (2×2 en ventanas más chicas). Cada carta muestra su estado y sus motivos como etiquetas, un botón grande de Jugar e íconos para Tienda, Otra, Posponer y Descartar.

## [0.4.7] - 2026-12-07

### English
- **Fixed:** changes to statuses, roles and notes could overwrite each other and lose data, for example when renaming a status while "Import all my reviews" was running, or with the library open in two tabs. Every change now saves on top of the latest data.
- The table updates by itself when something changes in another tab, an import or a restored backup.
- "Undo" after a bulk change only reverts the games that are still as the bulk change left them: anything you edited afterwards is kept.

### Español
- **Arreglado:** los cambios de estados, roles y notas se podían pisar entre sí y perder datos, por ejemplo al renombrar un estado mientras corría "Importar todas mis reseñas", o con la biblioteca abierta en dos pestañas. Ahora cada cambio se guarda sobre lo último guardado.
- La tabla se actualiza sola cuando algo cambia en otra pestaña, en una importación o al restaurar un respaldo.
- "Deshacer" después de un cambio en lote solo vuelve atrás los juegos que siguen como los dejó el lote: lo que editaste después se respeta.

## [0.4.5] - 2026-12-05

### English
- The tip about **Ctrl+click** to combine statuses is now only in the filter tooltips, so the line under the filters just shows which statuses you're seeing.

### Español
- El consejo de **Ctrl+clic** para combinar estados ahora está solo en los carteles de los filtros; la línea debajo de los filtros solo muestra qué estados estás viendo.

## [0.4.4] - 2026-12-05

### English
- The library now opens sorted by **Last played** (most recent first), and goes back to that order whenever you touch a status filter.
- Status filters: a click shows only that status. **Ctrl+click** (⌘+click on Mac) adds or removes a status to combine several. The line under the filters and the tooltips remind you how.

### Español
- La biblioteca ahora se abre ordenada por **Último** (lo jugado más recientemente primero) y vuelve a ese orden cada vez que tocás un filtro de estado.
- Filtros de estado: un clic muestra solo ese estado. **Ctrl+clic** (⌘+clic en Mac) suma o saca un estado para combinar varios. La línea debajo de los filtros y los carteles lo recuerdan.

## [0.4.3] - 2026-12-04

### English
- **"I don't have a VR headset"** (⚙ Settings → Recommendations): games that can only be played in VR are hidden from your library, the store panel and "What should I play today?". Games with optional VR still show. A note at the bottom of the table lets you see them, and VR-only games get a "VR" mark. The next sync fetches this info from the Steam store.
- **Sort by any column**: click a column header (Game, Hours, Last played, Reviews, Status, My rating) to sort; click again to reverse it. For example, Steam reviews from highest to lowest or the other way around. Touching a status filter goes back to the usual order. "Recently added" is now a button next to "Never opened".
- **Statuses and roles** open in their own side panel from the left, with a pencil button at the start of the status row. The filter chips and that panel have a cleaner look.
- The status filter is clearer: active statuses show a ✓, a line says what you're seeing, and "Clear" goes back to all.
- **Import all my reviews** (⚙ Settings → Steam reviews): brings every Steam review you wrote into the games that have no note yet. It goes one at a time so Steam doesn't block it, shows its progress and can be stopped. Notes you already wrote are left alone.
- **Delete my data** (⚙ Settings, or "Unlink and delete everything" in the account menu): wipes everything the extension keeps in this browser and, if you want, the cloud backup too. It offers to export a backup first.

### Español
- **"No tengo casco VR"** (⚙ Configuración → Recomendaciones): los juegos que solo se juegan con VR se ocultan de tu biblioteca, del panel de la tienda y de "¿Qué juego hoy?". Los que tienen VR opcional se siguen mostrando. Un aviso al pie de la tabla te deja verlos, y los juegos solo VR llevan la marca "VR". La próxima sincronización trae este dato de la tienda de Steam.
- **Ordenar por cualquier columna**: tocá el encabezado (Juego, Horas, Último, Reseñas, Estado, Mi puntaje) para ordenar; otro toque lo invierte. Por ejemplo, las reseñas de Steam de mayor a menor o al revés. Al tocar un filtro de estado vuelve al orden de siempre. "Añadidos recientemente" ahora es un botón junto a "Nunca abiertos".
- **Estados y roles** se abren en su propio panel lateral desde la izquierda, con un botón de lápiz al principio de la fila de estados. Los chips de filtro y ese panel tienen un aspecto más prolijo.
- El filtro de estados es más claro: los activos llevan ✓, una línea dice qué estás viendo y "Limpiar" vuelve a todos.
- **Importar todas mis reseñas** (⚙ Configuración → Reseñas de Steam): trae todas las reseñas que escribiste en Steam a los juegos que todavía no tienen nota. Va de a una para que Steam no la frene, muestra el progreso y se puede detener. Las notas que ya escribiste no se tocan.
- **Borrar mis datos** (⚙ Configuración, o "Desvincular y borrar todo" en el menú de la cuenta): borra todo lo que la extensión guarda en este navegador y, si querés, también el respaldo en la nube. Antes ofrece exportar un respaldo.

## [0.4.2] - 2026-12-04

### English
- Notification bubbles now fit their text (short messages get short bubbles, up to a maximum width) and have a softer shadow.

### Español
- Los globos de notificaciones se ajustan a su texto (un aviso corto queda en un globo corto, con un ancho máximo) y tienen una sombra más suave.

## [0.4.1] - 2026-12-04

### English
- **Notifications bell**: a bell at the bottom right of the library gathers the sync result, backup and import messages, errors and status suggestions. Each new one pops up for a few seconds and then waits there; the bell shows how many you haven't read. Click it to see them all stacked.
- The line of messages at the top of the library is gone, for a cleaner view. While syncing, a ring spins around the bell.
- Status suggestions no longer come one at a time with a daily limit: all pending ones (up to 10) wait in the bell, and the ones you've already seen don't pop up again until you play that game again.

### Español
- **Campanita de notificaciones**: abajo a la derecha de la biblioteca se juntan el resultado de la sincronización, los avisos del respaldo e importar, los errores y las sugerencias de estado. Cada una nueva salta unos segundos y después queda guardada; la campanita marca cuántas no leíste. Con un click las ves todas apiladas.
- Se fue la línea de avisos de arriba de la biblioteca, así la vista queda más limpia. Mientras sincroniza, gira un anillo alrededor de la campanita.
- Las sugerencias de estado ya no salen de a una con tope diario: todas las pendientes (hasta 10) esperan en la campanita, y las que ya viste no vuelven a saltar hasta que juegues de nuevo ese juego.

## [0.4.0] - 2026-12-04

### English
- **Notes ⇄ Steam reviews**: when a game already has your Steam review, its note icon shows a small dot, and hovering over it offers to import the review. "Import my Steam review" brings the full text into the note (Esc undoes it).
- **Turn a note into a review**: for games you own that you haven't reviewed, "Turn into a Steam review" opens the store page with the review form already filled in with your note. You pick 👍 or 👎 and click Publish; the extension never publishes anything. On a game's store page you can also use "Use my Backlog Manager note".
- Notes now hold up to **8,000 characters** (the same as a Steam review). Long notes show their first lines in the tooltip; the editor grows to fit.
- The backup in your browser account is now compressed (about half the size). If it still doesn't fit, the longest notes are trimmed in the cloud copy only, with a notice: they stay complete in this browser and in Export, and restoring never shortens a note.

### Español
- **Notas ⇄ reseñas de Steam**: si ya reseñaste un juego en Steam, su ícono de nota lleva un puntito, y al pasar el mouse te ofrece importarla. "Importar mi reseña de Steam" trae el texto completo a la nota (Esc lo deshace).
- **Pasar una nota a reseña**: en tus juegos sin reseña, "Pasar a reseña de Steam" abre la página de la tienda con el formulario de reseña ya relleno con tu nota. Vos elegís 👍 o 👎 y tocás Publicar; la extensión nunca publica nada. En la página de un juego también tenés "Usar mi nota de Backlog Manager".
- Las notas ahora admiten hasta **8000 caracteres** (lo mismo que una reseña de Steam). Las notas largas muestran sus primeras líneas en el tooltip; el editor se agranda.
- El respaldo en tu cuenta del navegador ahora va comprimido (ocupa más o menos la mitad). Si aun así no entra, las notas más largas se recortan solo en la copia de la nube, con un aviso: siguen completas en este navegador y al Exportar, y restaurar nunca acorta una nota.

## [0.3.2] - 2026-12-04

### English
- New **Recently added** sort in the library: newest games in your library first, with an "Added" column showing the date.
- Purchase dates now cover more of your games (including ones that can't be shared with your Steam Family), so "Got something new?" reminders work for more games.
- Games that someone else in your Steam Family also owns no longer jump to the top because of *their* recent purchase: if you played it earlier, the date is your first play. Those dates get a small ⓘ that explains them, and the sort explains the rule when you hover over it.

### Español
- Nuevo orden **Añadidos recientemente** en la biblioteca: primero los últimos juegos que entraron a tu biblioteca, con una columna "Añadido" que muestra la fecha.
- La fecha de compra ahora llega para más juegos (también los que no se pueden compartir con tu grupo familiar), así que el recordatorio "¿Te compraste algo nuevo?" funciona con más juegos.
- Los juegos que también tiene otro miembro de tu grupo familiar ya no saltan arriba por *su* compra reciente: si lo jugaste antes, se usa la primera vez que lo jugaste. Esas fechas llevan una ⓘ chica que las explica, y el orden explica la regla al pasar el mouse.

## [0.3.1] - 2026-12-03

### English
- Reminders now recognize **new games**: when you open something you just got and it has no status yet, the notice asks "Got something new? You opened Hades yesterday. Move it to Playing?". A game you bought long ago and only opened now still gets the usual question, so the two don't get mixed up.
- The purchase date comes from Steam when you're in a Steam Family group; otherwise the extension notices games that show up in your library after installing it.

### Español
- Los recordatorios reconocen los **juegos nuevos**: si abrís algo que acabás de conseguir y todavía no tiene estado, el aviso pregunta "¿Te compraste algo nuevo? Abriste Hades ayer. ¿Lo pasamos a Jugando?". Un juego comprado hace mucho y abierto recién ahora sigue con la pregunta de siempre, así no se confunden.
- La fecha de compra la da Steam si estás en un grupo familiar; si no, la extensión reconoce los juegos que aparecen en tu biblioteca después de instalarla.

## [0.3.0] - 2026-12-03

Everything new since 0.2.9 (the 0.2.10–0.2.14 releases), in one place. · Todo lo nuevo desde la 0.2.9 (versiones 0.2.10 a 0.2.14), en un solo lugar.

### English
- **Status reminders**: a small notice in your library when a game seems to be in the wrong status ("You opened Hades yesterday and it isn't in Playing. Move it?" or "You haven't opened Celeste in 45 days. Did you finish it?"). One click answers, with undo; at most 3 a day, and nothing changes without your click. Turn them off in ⚙ Settings.
- **Recommend and Hide** for each status: "to play" is now **Recommend**, and **Hide** is your blacklist: hidden games leave the All view and every recommendation. Unclassified games get their own row, and status filters can be combined.
- **"What should I play today?" is a little card game**: suggestions are dealt face down and revealed with a click, or all at once with "Reveal all". You can turn it off in ⚙. Cards now show a "% match" with an explanation, **Play** launches the game if it's installed, and the buttons are clearer: Swap, Snooze 7 days, Never in this mood.
- **Library**: each game shows its Steam icon, rest the mouse on a name to see its cover, a new **Never opened** filter shows games you bought and never launched, and the keyboard shortcuts **/** (search) and **Esc** (clear) work.
- **Look and feel**: tooltips with the page's light-blue style, a loading animation on first load, and smooth transitions (turned off if your system asks for reduced motion).
- Inside the Steam client's browser, the "Backlog Manager" link opens your backlog in your default browser.

### Español
- **Recordatorios de estado**: un aviso chico en la biblioteca cuando un juego parece estar en el estado equivocado ("Abriste Hades ayer y no está en Jugando. ¿Lo pasamos?" o "Hace 45 días que no abrís Celeste. ¿Ya lo terminaste?"). Se responde con un click y se puede deshacer; como máximo 3 por día, y nada cambia sin tu click. Se apagan en ⚙ Configuración.
- **Recomendar y Ocultar** en cada estado: "por jugar" ahora se llama **Recomendar**, y **Ocultar** es tu lista negra: los juegos ocultos salen de la vista Todos y de todas las recomendaciones. Sin clasificar tiene su propia fila, y los filtros de estado se pueden combinar.
- **"¿Qué juego hoy?" es un pequeño juego de cartas**: las sugerencias salen boca abajo y se revelan con un click, o todas juntas con "Revelar todas". Se puede apagar en ⚙. Las cartas muestran el "% de afinidad" con su explicación, **Jugar** abre el juego si está instalado, y los botones son más claros: Cambiar, Posponer 7 días, Nunca en este mood.
- **Biblioteca**: cada juego muestra su ícono de Steam, al dejar el mouse sobre el nombre ves su portada, el nuevo filtro **Nunca abiertos** muestra lo que compraste y nunca abriste, y funcionan los atajos **/** (buscar) y **Esc** (borrar).
- **Aspecto**: carteles con el estilo celeste de la página, animación de carga la primera vez y transiciones suaves (se apagan si el sistema pide reducir movimiento).
- Dentro del navegador del cliente de Steam, el link "Backlog Manager" abre tu backlog en tu navegador predeterminado.

## [0.2.14] - 2026-12-03

### English
- New **Never opened** filter next to the search: games you bought and never launched (0 minutes), with a counter. Free and family games don't count. "Reset filters" turns it off.
- **Status reminders**: a small notice in your library when a game seems to be in the wrong status. "You opened Hades yesterday and it isn't in Playing. Move it?" or "You haven't opened Celeste in 45 days and it's still in Playing. Did you finish it?". One click answers, and you can undo. At most 3 a day, never while syncing, and nothing changes without your click. Turn them off or pick your "playing" status in ⚙ Settings.
- Statuses named "Playing", "Now playing", "Finished" or "Completed" are now recognized, so "What should I play today?" also offers to move the game you launch.
- Keyboard shortcuts: press **/** anywhere to jump to the search, and **Esc** to clear it (or to close the statuses and roles editor).

### Español
- Nuevo filtro **Nunca abiertos** junto a la búsqueda: los juegos que compraste y nunca abriste (0 minutos), con su contador. No cuenta los gratis ni los de la familia. "Reiniciar filtros" lo apaga.
- **Recordatorios de estado**: un aviso chico en la biblioteca cuando un juego parece estar en el estado equivocado. "Abriste Hades ayer y no está en Jugando ahora. ¿Lo pasamos?" o "Hace 45 días que no abrís Celeste y sigue en Jugando ahora. ¿Ya lo terminaste?". Se responde con un click y se puede deshacer. Como máximo 3 por día, nunca mientras sincroniza, y nada cambia sin tu click. Se apagan, o se elige tu estado de "jugando", en ⚙ Configuración.
- Ahora se reconocen estados como "Jugando", "Jugando ahora", "Terminado" o "Completado", así "¿Qué juego hoy?" también ofrece pasar el juego que abrís.
- Atajos de teclado: tocá **/** en cualquier parte para ir a la búsqueda, y **Esc** para borrarla (o para cerrar el editor de estados y roles).

## [0.2.13] - 2026-12-03

### English
- "What should I play today?" is now a little card game: suggestions are dealt face down and you reveal each one with a click. Impatient? "Reveal all" flips them at once. A card you ask to swap ("Another") arrives already face up.
- Don't like it? Turn it off in ⚙ Settings › What should I play today?. With your system's "reduce motion" setting on, cards always come face up and animations are turned off.
- Clearer cards: the green number now reads "69% match", with a tooltip explaining what it combines. **Play** launches the game if it's installed (otherwise Steam offers to install it). The other buttons are now **Swap**, **Snooze 7 days** and **Never in this mood**, laid out in two tidy rows.
- Smoother transitions: switching tabs fades, library rows slide in the first time the table appears, and panels and notices fade in.

### Español
- "¿Qué juego hoy?" ahora es un pequeño juego de cartas: las sugerencias salen boca abajo y revelás cada una con un click. ¿Impaciente? "Revelar todas" las da vuelta de una. La carta que pedís cambiar ("Otro") llega ya revelada.
- ¿No te gusta? Se apaga en ⚙ Configuración › ¿Qué juego hoy?. Con "reducir movimiento" activado en el sistema, las cartas siempre salen reveladas y no hay animaciones.
- Cartas más claras: el número verde ahora dice "69 % afinidad", con un cartel que explica qué combina. **Jugar** abre el juego si está instalado (si no, Steam te ofrece instalarlo). Los demás botones ahora son **Cambiar**, **Posponer 7 días** y **Nunca en este mood**, ordenados en dos filas prolijas.
- Transiciones más suaves: el cambio de pestaña hace un fundido, las filas de la biblioteca entran escalonadas la primera vez que aparece la tabla, y los paneles y avisos aparecen suavemente.

## [0.2.12] - 2026-12-03

### English
- Each game in the library now shows its Steam icon next to the name. Icons are fetched on the next sync.
- Rest the mouse on a game's name to see its cover image.
- Tooltips (notes, Recommend and Hide) have larger text and a light-blue border that matches the page. The note tooltip in the store panel looks the same.
- The "N games without store data are hidden" notice moved to the bottom of the table.
- While your library loads for the first time, the table shows a loading animation instead of an empty page.

### Español
- Cada juego de la biblioteca muestra su ícono de Steam junto al nombre. Los íconos se traen en la próxima sincronización.
- Dejá el mouse sobre el nombre de un juego para ver su imagen de portada.
- Los carteles (notas, Recomendar y Ocultar) tienen letra más grande y un borde celeste acorde a la página. El cartel de notas del panel de la tienda se ve igual.
- El aviso "N juegos sin datos de la tienda están ocultos" pasó al pie de la tabla.
- Mientras tu biblioteca se carga por primera vez, la tabla muestra una animación de carga en vez de una página vacía.

## [0.2.11] - 2026-12-03

### English
- Statuses: "to play" is now **Recommend**, and there is a new **Hide** option, your blacklist. Hidden games leave the All view and every recommendation (store panel and "What should I play today?"); you only see them by filtering by that status.
- Each option has a tooltip explaining what happens if you check or uncheck it. Hiding a status also stops recommending it.
- **Unclassified** now has its own row in Statuses and roles, so you can choose whether unclassified games are recommended (on by default) or hidden.
- The status filters can be combined: click "In progress" and "Paused" to see both at once. "All" goes back to every game except hidden ones. Hidden statuses show a crossed-out eye.

### Español
- Estados: "por jugar" ahora se llama **Recomendar**, y hay una opción nueva, **Ocultar**: tu lista negra. Los juegos ocultos salen de la vista Todos y de todas las recomendaciones (panel de la tienda y "¿Qué juego hoy?"); solo los ves filtrando por ese estado.
- Cada opción tiene un cartel que explica qué pasa si la marcás o la desmarcás. Ocultar un estado también deja de recomendarlo.
- **Sin clasificar** tiene su propia fila en Estados y roles: elegís si esos juegos se recomiendan (activado por defecto) o se ocultan.
- Los filtros de estado se pueden combinar: tocá "En curso" y "Pausado" para ver los dos a la vez. "Todos" vuelve a todos los juegos menos los ocultos. Los estados ocultos llevan un ojo tachado.

## [0.2.10] - 2026-12-03

### English
- Inside the Steam client's browser, the "Backlog Manager" link in the store panel now opens your backlog in your default browser. The extension must be installed in that browser too; if it isn't, you just land on the same store page.

### Español
- Dentro del navegador del cliente de Steam, el link "Backlog Manager" del panel de la tienda ahora abre tu backlog en tu navegador predeterminado. La extensión tiene que estar instalada también en ese navegador; si no lo está, solo se abre la misma página de la tienda.

## [0.2.9] - 2026-12-02

### English
- Notes are now an icon: hover it to read the whole note in a tooltip, click it to edit. The Notes column takes much less space.
- Notes have a 500-character limit (with a counter) and a "Clear" button while editing.
- On store pages, each similar game also shows your rating (★) and your note (hover the icon to read it) under the similarity percentage, if it has them.
- The store panel only suggests games you still have to play: those whose status is marked "to play" in Statuses and roles, plus unclassified ones. Finished or dropped games no longer show up.
- The store panel is cleaner: the "You have N pending games" line is gone. If your library isn't synced yet, the panel shows your Steam account with "Sign in to Steam" or "Link this account", so you can sync right from the store.

### Español
- Las notas ahora son un ícono: pasá el mouse para leer la nota completa en un cartel, y hacé click para editarla. La columna de Notas ocupa mucho menos lugar.
- Las notas tienen un límite de 500 caracteres (con contador) y un botón "Borrar" al editarlas.
- En la tienda, cada juego parecido muestra también tu puntaje (★) y tu nota (pasá el mouse por el ícono para leerla) debajo del porcentaje de parecido, si los tiene.
- El panel de la tienda solo sugiere juegos que te quedan por jugar: los que tienen un estado marcado "por jugar" en Estados y roles, y los sin clasificar. Los terminados o abandonados ya no aparecen.
- El panel de la tienda está más limpio: se quitó la línea "Tenés N juegos pendientes". Si todavía no sincronizaste, el panel muestra tu cuenta de Steam con "Iniciar sesión en Steam" o "Vincular esta cuenta", para sincronizar desde la tienda misma.

## [0.2.8] - 2026-12-02

### English
- New header: the logo next to the name, and your Steam avatar at the top right, next to ⚙. Click it to open the account panel: sign in, link, sync and unlink, all in one place.
- While syncing, a ring spins around your avatar. If no account is linked yet, it shows a dot.
- Settings (⚙) now opens with "Your data and backup" near the top.
- "Log out of Steam" was removed: signing you out of Steam in the whole browser was too invasive. "Unlink" only affects the extension. To sign out of Steam, do it on Steam.
- Statuses and roles are edited from the library now: "✎ Statuses and roles" next to the status filters. The ⚙ button is just the gear.
- Sturdier recommendations: only games (no DLC or soundtracks), no free games you never played (licenses Steam adds on its own), and tags with very few votes no longer count, so a joke tag can't drag in an unrelated game.
- New "Recommendations" setting: adult games (explicit sexual content, per the official Steam store rating) are hidden from the store panel, on by default. They still show in your library, marked +18. The next sync refreshes store data to get this info.

### Español
- Encabezado nuevo: el logo junto al nombre y tu avatar de Steam arriba a la derecha, al lado de ⚙. Tocándolo se abre el panel de la cuenta: iniciar sesión, vincular, sincronizar y desvincular, todo en un lugar.
- Mientras sincroniza, gira un anillo alrededor de tu avatar. Si todavía no vinculaste una cuenta, muestra un punto.
- En Configuración (⚙), "Tus datos y el respaldo" pasa más arriba.
- Se quitó "Cerrar sesión de Steam": cerrarte Steam en todo el navegador era demasiado invasivo. "Desvincular" afecta solo a la extensión. Para salir de Steam, hacelo desde Steam.
- Los estados y roles se editan desde la biblioteca: "✎ Estados y roles", al lado de los filtros de estado. El botón ⚙ queda solo con la rueda.
- Recomendaciones más firmes: solo juegos (sin DLC ni bandas sonoras), sin juegos gratis que nunca jugaste (licencias que Steam suma solo), y los tags con muy pocos votos ya no cuentan, así un tag puesto en broma no trae un juego que no tiene nada que ver.
- Nueva opción "Recomendaciones": los juegos para adultos (contenido sexual explícito, según la clasificación oficial de la tienda de Steam) se ocultan del panel de la tienda; viene activada. En tu biblioteca se siguen viendo, con la marca +18. La próxima sincronización actualiza los datos de la tienda para obtener esta información.

## [0.2.7] - 2026-12-02

### English
- Redesigned Steam account panel (⚙ → Account and data): it shows whether you're signed in to Steam in this browser, your Steam name and avatar, and whether the account is linked.
- New buttons for each case: "Sign in to Steam", "Link this account" (also after unlinking), "Sync now", and "Use the X account" when the browser session belongs to another account.
- When a sync fails because there's no Steam session, the message and the store panel include a "Sign in to Steam" link.

### Español
- Panel de la cuenta de Steam renovado (⚙ → Cuenta y datos): muestra si iniciaste sesión en Steam en este navegador, tu nombre y avatar de Steam, y si la cuenta está vinculada.
- Botones nuevos según el caso: "Iniciar sesión en Steam", "Vincular esta cuenta" (también después de desvincular), "Sincronizar ahora" y "Usar la cuenta X" cuando la sesión del navegador es de otra cuenta.
- Si una sincronización falla porque no hay sesión de Steam, el mensaje y el panel de la tienda muestran el link "Iniciar sesión en Steam".

## [0.2.6] - 2026-12-02

### English
- Fixed: playtime, the Steam Family library and account linking work again. Steam changed how it provides the session token; the extension now reads it from your Steam session cookie, which is why it now uses the cookies permission (the token is only sent to Steam).

### Español
- Corregido: vuelven a funcionar las horas jugadas, la biblioteca familiar y la vinculación de la cuenta. Steam cambió cómo entrega el token de la sesión; ahora la extensión lo lee de la cookie de tu sesión de Steam, por eso usa el permiso de cookies (el token se envía solo a Steam).

## [0.2.5] - 2026-12-02

### English
- Fixed: playtime and the Steam Family library weren't syncing anymore (Steam changed where it provides the session token).

### Español
- Corregido: las horas jugadas y la biblioteca familiar ya no se sincronizaban (Steam cambió dónde entrega el token de la sesión).

## [0.2.4] - 2026-12-02

### English
- Firefox: back to updating from GitHub, as before. The Firefox download (backlog-manager-firefox.xpi) is in each release again.

### Español
- Firefox: vuelve a actualizarse desde GitHub, como antes. La descarga para Firefox (backlog-manager-firefox.xpi) vuelve a estar en cada versión.

## [0.2.3] - 2026-12-02

### English
- Firefox: first version listed on Mozilla's add-ons store (addons.mozilla.org).
- Privacy policy updated: how updates are installed and the alarms permission.

### Español
- Firefox: primera versión publicada en la tienda de complementos de Mozilla (addons.mozilla.org).
- Política de privacidad actualizada: cómo se instalan las actualizaciones y el permiso alarms.

## [0.2.2] - 2026-12-02

### English
- Firefox: Backlog Manager is moving to Mozilla's add-ons store (addons.mozilla.org). If you installed it from GitHub, it keeps updating itself and keeps your data; from this version on, updates come from the store.

### Español
- Firefox: Backlog Manager pasa a la tienda de complementos de Mozilla (addons.mozilla.org). Si la instalaste desde GitHub, se sigue actualizando sola y conserva tus datos; desde esta versión, las actualizaciones llegan desde la tienda.

## [0.2.1] - 2026-12-02

### English
- New **Sync now** button in the store panel: update your library from Steam without leaving the store page. Useful where the extension's own page can't open, such as inside the Steam client.

### Español
- Nuevo botón **Sincronizar ahora** en el panel de la tienda: actualizá tu biblioteca desde Steam sin salir de la página. Sirve donde no se puede abrir la página de la extensión, como dentro del cliente de Steam.

## [0.2.0] - 2026-12-01

### English
- The extension is now available in English. It follows your browser's language, and you can switch it under ⚙ Settings → Language.
- Steam tag names and store data follow the chosen language too.
- New installs in English start with English statuses and roles (Backlog, In progress, Paused… / Main, Filler, With friends). If you already use the extension, your statuses and roles stay as they are; you can rename them in ⚙.

### Español
- La extensión ahora también está en inglés. Usa el idioma del navegador y lo podés cambiar en ⚙ Configuración → Idioma.
- Los nombres de las etiquetas de Steam y los datos de la tienda también siguen el idioma elegido.
- Las instalaciones nuevas en inglés empiezan con estados y roles en inglés. Si ya usás la extensión, tus estados y roles quedan como están; los podés renombrar en ⚙.

## [0.1.11] - 2026-12-01

### English
- New extension icon.
- The extension name and description now follow your browser's language (English or Spanish).
- Ready for the Chrome Web Store: when installed from there, the update notice says updates arrive automatically.

### Español
- Ícono nuevo para la extensión.
- El nombre y la descripción de la extensión ahora siguen el idioma del navegador (inglés o español).
- Lista para la Chrome Web Store: si se instala desde ahí, el aviso de versión nueva indica que las actualizaciones llegan solas.

## [0.1.10] - 2026-12-01

### English
- Chrome, Edge, Brave and Opera: the extension now keeps a fixed ID, so the automatic backup in your browser account can be restored after reinstalling it, even from another folder or computer.
- Chrome, Edge, Brave and Opera: the automatic backup no longer gets lost when the browser puts the extension to sleep. Changes are saved about 30 seconds after your last edit.
- If you used the Chrome version before 0.1.10: export a backup (⚙ → Cuenta y datos → Exportar) before updating, and import it afterwards.

### Español
- Chrome, Edge, Brave y Opera: la extensión ahora tiene un ID fijo, así que el respaldo automático en tu cuenta del navegador se puede recuperar al reinstalarla, aunque sea desde otra carpeta u otra computadora.
- Chrome, Edge, Brave y Opera: el respaldo automático ya no se pierde cuando el navegador pone la extensión en pausa. Los cambios se guardan unos 30 segundos después de la última edición.
- Si usabas la versión de Chrome anterior a la 0.1.10: exportá un backup (⚙ → Cuenta y datos → Exportar) antes de actualizar e importalo después.

## [0.1.9] - 2026-11-30

### English
- Everything on GitHub is now available in English: README, install guide, privacy policy, contributing guide and issue forms.
- Release notes are now bilingual, and the extension shows them in your language.

### Español
- Todo lo publicado en GitHub ahora también está en inglés: README, guía de instalación, política de privacidad, guía para contribuir y formularios de issues.
- Las notas de versión ahora son bilingües y la extensión las muestra en tu idioma.

## [0.1.8] - 2026-11-30

### English
- Release notes are now shown inside the extension, in the new-version notice and under ⚙ → Updates.
- Firefox: replaced the "Install now" button (Firefox blocks installs started from an extension) with clear instructions and a link to the download page.

### Español
- Las novedades de cada versión ahora se ven dentro de la extensión, en el aviso de versión nueva y en ⚙ → Actualizaciones.
- Firefox: se reemplazó el botón "Instalar ahora", que Firefox bloquea desde una extensión, por instrucciones claras y un link a la página de descarga.

## [0.1.7] - 2026-11-30

### English
- Personal 1–5 star rating in the library, next to your notes. Click the same star again to clear it.
- New "My rating" sort order.

### Español
- Puntaje personal con estrellas de 1 a 5 en la biblioteca, junto a las notas. Click en la misma estrella para borrarlo.
- Nuevo orden "Mi puntaje".

## [0.1.6] - 2026-11-30

### English
- The store panel now tells whether a game is yours or from your Steam Family ("you can already play it without buying"), with your hours and status.

### Español
- El panel de la tienda distingue si el juego es tuyo o de tu grupo familiar ("ya lo podés jugar sin comprarlo"), con tus horas y estado.

## [0.1.5] - 2026-11-30

### English
- New ⚙ → Updates section: installed version, last check and a "Check for updates" button.

### Español
- Nueva sección ⚙ → Actualizaciones: versión instalada, última búsqueda y botón "Buscar actualizaciones".

## [0.1.4] - 2026-11-30

### English
- Store panel: the percentage now reads "% similar", with an explanation and colors by level.
- "Family" tag on similar games that come from your Steam Family library.

### Español
- Panel de la tienda: el porcentaje ahora dice "% parecido", con explicación y colores por nivel.
- Etiqueta "Familia" en los juegos parecidos de tu biblioteca familiar.

## [0.1.3] - 2026-11-30

### English
- Library filters and sort order are remembered between sessions.
- "Reset filters" button when any filter is active.
- New-version notice in the library.
- Firefox updates automatically starting with this version.

### Español
- Los filtros y el orden de la biblioteca se recuerdan entre aperturas.
- Botón "Reiniciar filtros" cuando hay alguno activo.
- Aviso de versión nueva en la biblioteca.
- Firefox se actualiza solo a partir de esta versión.

## [0.1.2] - 2026-11-30

### English
- Cafecito button in the extension to support the project.

### Español
- Botón de Cafecito en la extensión para apoyar el proyecto.

## [0.1.1] - 2026-11-30

### English
- First release with a signed Firefox installer (.xpi).

### Español
- Primera versión con instalador firmado para Firefox (.xpi).

## [0.1.0] - 2026-11-30

### English
- First release: Steam sync, "Do you really need it?" panel on the store, library with statuses, roles and notes, mood-based "What should I play today?", automatic backup and bulk editing.

### Español
- Primera versión: sincronización con Steam, panel "¿Lo necesitás?" en la tienda, biblioteca con estados, roles y notas, "¿Qué juego hoy?" por mood, respaldo automático y edición en lote.
