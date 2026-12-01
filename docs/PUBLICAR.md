# Guía de publicación

Checklist para publicar Backlog Manager. Lo marcado con 👤 lo tenés que hacer vos (cuentas, pagos, aceptar términos).

## 1. Repositorio en GitHub

- [ ] 👤 Crear el repo público `backlog-manager` en tu cuenta **Gyarull** (sin README ni licencia: ya están acá).
- [ ] Subir el código:
  ```bash
  git remote add origin https://github.com/Gyarull/backlog-manager.git
  git push -u origin main
  ```
- [ ] 👤 En *Settings → General → Features*, activar **Issues** y **Discussions**.
- [ ] 👤 En *About* (columna derecha), poner descripción y temas: `steam`, `backlog`, `browser-extension`, `firefox-addon`, `chrome-extension`.

Los formularios de "Sugerir una función" y "Reportar un error" ya están en `.github/ISSUE_TEMPLATE/` y se activan solos al subir el código. La extensión enlaza a ellos desde ⚙ Configuración → Acerca de y desde el pie de la biblioteca.

## 2. Cafecito ☕ — ✅ hecho: https://cafecito.app/livier

1. 👤 Crear tu cuenta en [cafecito.app](https://cafecito.app) y elegir tu usuario. Tu link queda como `https://cafecito.app/tu-usuario`.
2. 👤 Completar el perfil (foto, descripción: "Hago Backlog Manager, una extensión gratis para tu backlog de Steam") y vincular el medio de cobro que te pida la plataforma. Revisá sus condiciones y comisiones en el sitio.
3. Con el link, actualizar estos tres lugares (o pedímelo y lo hago):
   - `lib/meta.ts` → `cafecito: 'https://cafecito.app/tu-usuario'` (activa el botón en la extensión).
   - `.github/FUNDING.yml` → descomentar la línea `custom` (activa el botón *Sponsor* en GitHub).
   - `README.md` → sección *Apoyar el proyecto*.

## 3. Descarga directa desde GitHub (Releases)

El workflow [`.github/workflows/release.yml`](../.github/workflows/release.yml) publica una Release automáticamente al subir un tag `v*`: compila, corre los tests y adjunta `backlog-manager-chrome.zip` y `backlog-manager-firefox.xpi` (firmado). Los links del README e [INSTALAR.md](../INSTALAR.md) apuntan siempre a la última Release.

**Una sola vez — claves para firmar la versión de Firefox:**

1. 👤 Entrá a [addons.mozilla.org/developers/addon/api/key](https://addons.mozilla.org/developers/addon/api/key/) con tu cuenta de Mozilla y generá las credenciales.
2. 👤 En GitHub: *Settings → Secrets and variables → Actions → New repository secret*. Cargá:
   - `AMO_JWT_ISSUER` = el "JWT issuer"
   - `AMO_JWT_SECRET` = el "JWT secret"

   Nunca las pegues en el código ni en un issue. Sin estas claves, la Release se publica igual pero sin el `.xpi` (queda el `.zip` de Firefox, que solo sirve para cargarlo temporalmente).

**Cada versión nueva:**

Antes, agregá la sección de la versión nueva arriba de todo en [CHANGELOG.md](../CHANGELOG.md) (`## [0.1.9] - fecha` + viñetas cortas para usuarios). Esas notas se publican en la Release y se muestran dentro de la extensión ("Ver novedades").

```bash
git pull --rebase      # trae el updates.json que el workflow publicó en la versión anterior
npm version patch      # sube la versión en package.json y crea el commit + tag (p.ej. v0.1.1)
git push --follow-tags # dispara la Release
```

**Actualizaciones automáticas:** con cada versión firmada, el workflow publica `updates.json` en `main`. Firefox lo consulta (`update_url` del manifest) y se actualiza solo. En los demás navegadores, la biblioteca muestra un aviso de versión nueva (consulta la API de GitHub una vez por día). Si algún día se publica como *listed* en Firefox Add-ons, esa versión no debe incluir `update_url`.

La firma de Firefox es "unlisted": Mozilla la revisa automáticamente pero no la publica en su tienda. Cada versión firmada debe tener un número de versión nuevo.

**Paquetes locales** (para probar sin publicar):

```bash
npm run zip            # .output/backlog-manager-chrome.zip
npm run zip:firefox    # .output/backlog-manager-firefox.zip + backlog-manager-sources.zip
```

## 4. Firefox Add-ons (gratis)

- [ ] 👤 Cuenta en [addons.mozilla.org/developers](https://addons.mozilla.org/developers/).
- [ ] Subir el zip de Firefox. Mozilla pide **también el código fuente** (el zip `-sources` que genera `npm run zip:firefox`) con instrucciones de build: `npm install && npm run build:firefox`.
- [ ] La extensión declara que **no recolecta datos** (`data_collection_permissions: none`), requisito de AMO.

## 5. Chrome Web Store (pago único de US$5)

- [ ] 👤 Registrarte como desarrollador en el [Developer Dashboard](https://chrome.google.com/webstore/devconsole) y pagar la inscripción.
- [ ] Subir el zip de Chrome.
- [ ] Pestaña **Privacidad**: propósito único y justificación de cada permiso (textos abajo), y link a la política: `https://github.com/Gyarull/backlog-manager/blob/main/PRIVACY.md`.

## 6. Edge Add-ons (gratis)

- [ ] 👤 Cuenta en [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/). Se sube el **mismo zip de Chrome**.

---

## Textos para las fichas

**Nombre**: Backlog Manager

**Resumen corto** (≤132 caracteres):
> Gestioná tu backlog de Steam, mirá qué juegos parecidos ya tenés antes de comprar y elegí qué jugar según tu mood.

**Descripción**:
> ¿Tenés cientos de juegos sin empezar y seguís comprando? Backlog Manager se integra con la tienda de Steam y te ayuda a decidir.
>
> • ¿LO NECESITÁS? En cada página de juego ves los juegos parecidos que ya tenés, con horas jugadas y estado.
> • TU BIBLIOTECA SIN PLANILLAS: sincroniza juegos, horas y reseñas con tu propia sesión de Steam. Distingue juegos propios y de tu grupo familiar.
> • ESTADOS Y ROLES A TU MEDIDA: Backlog, En curso, Pausado… y roles como Principal, Filler o Con Amigos.
> • ¿QUÉ JUEGO HOY?: elegís tu mood y tu tiempo, y te sugiere 3 juegos de tu biblioteca explicando por qué.
>
> Gratis, de código abierto y privada: sin servidores, sin cuentas y sin analíticas. Tus datos quedan en tu navegador.
>
> Creada por Guillermo Yarull. No afiliada con Valve ni Steam. Steam es marca registrada de Valve Corporation.

**Propósito único** (Chrome): Ayudar a gestionar la biblioteca de Steam del usuario y a decidir qué jugar o si comprar un juego, comparándolo con los que ya tiene.

**Justificación de permisos** (Chrome):
- `storage`: guardar localmente la biblioteca, los estados y la configuración del usuario.
- Acceso a `*.steampowered.com` y `steamcommunity.com`: leer la biblioteca con la sesión del usuario, consultar datos públicos de la tienda y mostrar el panel en las páginas de juegos.
- `cookies` (opcional): solo para el botón "Cerrar sesión de Steam", a pedido del usuario.

**Datos del usuario** (Chrome): no se recolectan ni transmiten datos a servidores del desarrollador ni a terceros. Estados, roles y notas se respaldan con `chrome.storage.sync` (la sincronización del propio navegador del usuario), desactivable.

**Capturas sugeridas** (1280×800): panel "¿Lo necesitás?" en una página de la tienda · biblioteca con filtros · "¿Qué juego hoy?" con tarjetas · Configuración de estados y roles.
