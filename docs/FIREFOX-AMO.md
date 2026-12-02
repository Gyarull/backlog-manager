# Publicar en la tienda de Firefox (addons.mozilla.org)

> **En pausa (v0.2.4).** Se intentó en la v0.2.2 y la v0.2.3, pero las dos quedaron firmadas como **no listadas**: el panel no ofreció publicarlas en la tienda. Firefox volvió a distribuirse desde GitHub (`update_url` + `updates.json`, variable `AMO_CHANNEL` sin definir). La ficha cargada en AMO quedó oculta. Para retomarlo: averiguar en el panel cómo pasar el complemento a listado, quitar `update_url` en esa versión y seguir esta guía.

Desde la v0.2.3, la versión de Firefox se publica en la tienda de complementos de Mozilla (AMO) con el mismo ID (`backlog-manager@gyarull`). La v0.2.2 se firmó como no listada y ya no trae `update_url`: quienes la instalaron desde GitHub la reciben por `updates.json` (el `.xpi` está en la Release v0.2.2) y desde ahí Firefox los actualiza desde la tienda, sin perder datos.

Una versión no puede estar a la vez en la tienda y "no listada" (cada número de versión se usa una sola vez). Por eso el workflow elige el canal con la variable del repo `AMO_CHANNEL`:

| `AMO_CHANNEL` | Qué hace la Release con Firefox |
|---|---|
| (vacía) | Firma "no listada": `.xpi` en la Release y `updates.json` actualizado. Era lo de antes. |
| `manual` | No manda nada a Mozilla. La versión se sube a mano en el panel. |
| `listed` | La envía a la tienda (sin esperar la aprobación). Se publica cuando Mozilla la aprueba. |

## Primera publicación (una sola vez)

1. **Antes de la Release**: GitHub → el repo → **Settings** → **Secrets and variables** → **Actions** → pestaña **Variables** → `AMO_CHANNEL` = `manual`.
2. Publicar la versión (tag; la primera listada fue la v0.2.3). La Release trae `backlog-manager-firefox.zip` y `backlog-manager-sources.zip`.
3. Entrar a [addons.mozilla.org/developers](https://addons.mozilla.org/developers/) → **Mis complementos** → Backlog Manager → **Subir nueva versión**.
4. **¿Cómo distribuir?**: **En este sitio** (listado en addons.mozilla.org). Si se elige "Por tu cuenta", queda no listada y ese número de versión ya no se puede usar en la tienda.
5. Subir `backlog-manager-firefox.zip`.
6. **¿Necesitás enviar el código fuente?**: **Sí** (el código está empaquetado con Vite). Subir `backlog-manager-sources.zip`.
7. Completar la ficha con los textos de abajo y **Enviar versión**.
8. Cuando Mozilla la apruebe (llega un mail):
   - Cambiar `AMO_CHANNEL` a `listed`. Desde ahí, cada Release la envía sola.
   - Agregar el link de la tienda a README, README.es, INSTALL e INSTALAR.

## Versiones nuevas

Con `AMO_CHANNEL` = `listed`, publicar la versión en GitHub (tag) alcanza. Mozilla revisa cada versión; la revisión automática suele tardar minutos y a veces hay una manual. Si la rechazan, llega un mail con el motivo.

## Textos de la ficha

- **Nombre**: Backlog Manager
- **URL del complemento**: `backlog-manager` (queda `addons.mozilla.org/firefox/addon/backlog-manager/`; las notas de cada Release ya apuntan ahí).
- **Resumen** (máx. 250 caracteres):
  - Inglés: `Manage your Steam backlog, see similar games you already own before buying, and pick what to play by mood.`
  - Español: `Gestioná tu backlog de Steam, mirá qué parecidos ya tenés antes de comprar y elegí qué jugar según tu mood.`
- **Descripción**: las mismas de la Chrome Web Store, en [CHROME-WEB-STORE.md](CHROME-WEB-STORE.md#descripción-en-inglés-principal). El inglés va en el idioma predeterminado; el español, cambiando el idioma de la ficha a **Español** (es-ES; si aparece, también es-AR).
- **Categorías**: **Juegos y entretenimiento**; si deja elegir otra, **Compras**.
- **Email de soporte**: el mismo de la Chrome Web Store.
- **Sitio de soporte**: `https://github.com/Gyarull/backlog-manager/issues`
- **Página de inicio**: `https://github.com/Gyarull/backlog-manager`
- **Licencia**: MIT.
- **Política de privacidad**: marcar que tiene y pegar el texto de [PRIVACY.md](../PRIVACY.md) (AMO pide el texto, no un link).
- **Capturas**: las cuatro de `store/screenshots/en/` (y las de `es/` en la ficha en español, si lo permite).
- **Ícono**: lo toma del paquete; si lo pide, `public/icon/128.png`.

### Notas para el revisor (Notes to reviewer)

```
The extension is built with WXT (Vite) + React + TypeScript, so the submitted code is bundled.
Source code is attached (backlog-manager-sources.zip). To reproduce the build:

  Node.js 22, npm 10
  npm ci
  npx wxt zip -b firefox

The output is .output/backlog-manager-firefox.zip (unpacked in .output/firefox-mv2).

The extension only talks to Steam (store.steampowered.com, *.steampowered.com, steamcommunity.com)
using the user's existing session, to read their own library. No data is sent anywhere else and
there are no remote scripts. To test it you need a Steam account: log in on store.steampowered.com,
click the toolbar icon and click your account at the top right → "Link this account", then open any game page on the store.
```
