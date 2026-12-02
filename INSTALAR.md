# Cómo instalar Backlog Manager

🌐 **Español** · [English](INSTALL.md)

Elegí tu navegador y seguí los pasos. Tarda menos de un minuto.

| Navegador | Dónde |
|---|---|
| Chrome, Edge, Brave | [Chrome Web Store](https://chromewebstore.google.com/detail/backlog-manager/mgiikfbjmajjjgkcjhedhinnppppfpla) |
| Firefox | [`backlog-manager-firefox.xpi`](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-firefox.xpi) |
| Opera, o sin la tienda | [`backlog-manager-chrome.zip`](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-chrome.zip) |

La interfaz está en español e inglés: sigue el idioma del navegador y se puede cambiar en ⚙ → **Idioma**.

---

## Chrome, Edge o Brave

1. Abrí la [página de Backlog Manager en la Chrome Web Store](https://chromewebstore.google.com/detail/backlog-manager/mgiikfbjmajjjgkcjhedhinnppppfpla).
2. Tocá **Agregar a Chrome** (en Edge: **Obtener**, después de permitir extensiones de otras tiendas si te lo pregunta).
3. Listo: se actualiza sola. Fijá el ícono en la barra (ícono de pieza de rompecabezas → 📌).

## Firefox

1. Descargá [`backlog-manager-firefox.xpi`](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-firefox.xpi). Si Firefox pregunta, elegí **Permitir**.
2. Tocá **Agregar** en el cartel que aparece.
3. Listo: queda instalada de forma permanente.

> ¿Firefox no lo abrió solo? Andá a `about:addons`, tocá el engranaje ⚙ → **Instalar complemento desde archivo…** y elegí el `.xpi` que descargaste.

## Opera, o sin la tienda (modo desarrollador)

Para Opera, o si preferís no usar la Chrome Web Store. Instalada así, no se actualiza sola.

> Esta copia y la de la tienda son extensiones distintas: no comparten datos. Para pasar de una a otra, usá **Exportar** en la vieja e **Importar** en la nueva (⚙ → **Tus datos y el respaldo**).

1. Descargá [`backlog-manager-chrome.zip`](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-chrome.zip) y **descomprimilo** (clic derecho → *Extraer todo…*). Guardá la carpeta en un lugar fijo, por ejemplo `Documentos\Backlog Manager`: **si la borrás o la movés, la extensión deja de funcionar**.
2. Abrí la página de extensiones:
   - Chrome / Brave: `chrome://extensions`
   - Edge: `edge://extensions`
   - Opera: `opera://extensions`
3. Activá el **Modo desarrollador** (arriba a la derecha; en Edge, a la izquierda).
4. Tocá **Cargar descomprimida** y elegí la carpeta que descomprimiste (la que tiene adentro el archivo `manifest.json`).
5. Listo. Fijá el ícono en la barra para tenerlo a mano (ícono de pieza de rompecabezas → 📌).

> Chrome puede mostrar de vez en cuando un aviso sobre "extensiones en modo desarrollador". Es normal para extensiones instaladas así; podés cerrarlo.

## Primer uso

1. Iniciá sesión en [la tienda de Steam](https://store.steampowered.com) en ese navegador.
2. Tocá el ícono de Backlog Manager → tu cuenta (arriba a la derecha) → **Vincular esta cuenta**, o **Sincronizar ahora** en el panel de cualquier página de la tienda.
3. Entrá a la página de cualquier juego en la tienda: vas a ver el panel **¿Lo necesitás?** con los parecidos que ya tenés.

## Actualizar a una versión nueva

Cuando haya una versión nueva, la biblioteca de Backlog Manager te lo avisa con un cartel.

- **Firefox**: se actualiza **solo** (desde la v0.1.3), normalmente dentro del día. Para hacerlo ya: `about:addons` → ⚙ → **Buscar actualizaciones**. Si tenés una versión anterior a la 0.1.3, instalá la última a mano una vez, abriendo el `.xpi` nuevo.
- **Desde la Chrome Web Store**: se actualiza **sola**. Las versiones nuevas pueden tardar unos días en llegar, porque la tienda revisa cada una.
- **Modo desarrollador (`.zip`)**: descargá el `.zip` nuevo, reemplazá el contenido de la misma carpeta y tocá ↻ (*Recargar*) en la tarjeta de la extensión en la página de extensiones. No la quites para actualizarla: quitarla borra sus datos de este navegador.

Tus estados, roles y notas se conservan al actualizar. Igual, antes de **desinstalar**, hacé un **Exportar** en ⚙ → Tus datos y el respaldo.

## ¿Problemas?

[Reportalo acá](https://github.com/Gyarull/backlog-manager/issues/new?template=bug_report.yml) y lo vemos.
