# Política de privacidad — Backlog Manager

🌐 **Español** · [English](PRIVACY.md)

_Última actualización: 2 de diciembre de 2026_

Backlog Manager es una extensión de navegador creada por Guillermo Yarull. Esta política explica qué datos usa y por qué. Resumen: **tus datos no salen de tu navegador, salvo los pedidos que se le hacen directamente a Steam.**

## Qué datos usa

| Dato | Para qué | Dónde queda |
|---|---|---|
| Lista de juegos, horas jugadas y última vez jugado | Mostrar tu biblioteca y calcular recomendaciones | Solo en el almacenamiento local de la extensión en tu navegador |
| Estados, roles, puntajes, notas y configuración que vos cargás | Gestionar tu backlog | Solo en tu navegador |
| Datos públicos de la tienda (nombre, tags, reseñas, compatibilidad con Steam Deck) | Comparar juegos y explicar recomendaciones | Caché local en tu navegador |
| Identificador de tu cuenta de Steam (SteamID) | Saber qué cuenta está vinculada y evitar mezclar bibliotecas | Solo en tu navegador |
| API key de Steam (opcional) | Sincronizar sin sesión iniciada | Solo en tu navegador. Nunca se exporta ni se envía a otro lugar que no sea Steam |

## Con quién se comunica

### Respaldo en tu cuenta del navegador

Tus estados, roles, notas y configuración (**nunca** la API key ni la biblioteca) se respaldan con el almacenamiento sincronizado del propio navegador (`storage.sync`). Si tenés activada la sincronización (Firefox Sync, cuenta de Google en Chrome o cuenta Microsoft en Edge), **tu navegador** los guarda en tu cuenta para que no se pierdan al reinstalar y estén en tus otros dispositivos. Ese servicio lo provee el fabricante del navegador bajo su propia política de privacidad; Backlog Manager no tiene acceso a esos servidores. Podés desactivarlo en ⚙ Configuración → Cuenta y datos.

### Aviso de versiones nuevas

Una vez por día como máximo, al abrir la biblioteca, la extensión consulta la última versión publicada en la API pública de GitHub (`api.github.com/repos/Gyarull/backlog-manager/releases/latest`). Es una consulta anónima: **no envía ningún dato tuyo**. Las actualizaciones las instala el navegador desde su tienda (addons.mozilla.org o la Chrome Web Store). Las copias instaladas desde GitHub antes de la v0.2.2 pueden consultar además, una vez, `raw.githubusercontent.com/Gyarull/backlog-manager/main/updates.json` para pasar a la versión de la tienda.

### Conexiones

Aparte de lo anterior, la extensión se conecta **únicamente con servidores de Steam / Valve** (`store.steampowered.com`, `api.steampowered.com`, `steamcommunity.com` y sus imágenes), usando tu propia sesión del navegador o tu API key. No existe un servidor de Backlog Manager.

**No** recolectamos, vendemos ni compartimos datos con terceros. **No** hay analíticas, publicidad ni rastreo.

## Permisos

- **storage**: guardar tu biblioteca y configuración localmente.
- **alarms**: programar el respaldo automático poco después de tu último cambio.
- **Acceso a sitios de Steam**: leer tu biblioteca con tu sesión, consultar datos públicos de la tienda y mostrar el panel en las páginas de juegos.
- **cookies** (opcional, se pide solo si lo usás): cerrar tu sesión de Steam desde ⚙ Configuración → *Cerrar sesión de Steam*.

## Control de tus datos

- **Exportar**: ⚙ Configuración → Cuenta y datos → Exportar.
- **Borrar la biblioteca sincronizada**: ⚙ Configuración → Desvincular cuenta.
- **Borrar todo**: desinstalar la extensión elimina sus datos del navegador. Si tenías el respaldo activado, desactivalo antes en ⚙ Configuración para que tampoco quede en tu cuenta del navegador.

## Contacto

Preguntas o pedidos sobre privacidad: abrí un issue en [github.com/Gyarull/backlog-manager](https://github.com/Gyarull/backlog-manager/issues).

_Backlog Manager no está afiliado con Valve Corporation. Steam es una marca registrada de Valve Corporation._
