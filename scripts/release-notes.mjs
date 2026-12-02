// Cuerpo de la Release: notas bilingües de la versión (desde CHANGELOG.md) + instrucciones de instalación.
// Uso: node scripts/release-notes.mjs 0.1.9 > notes.md
// La extensión muestra solo lo que está antes del separador "---", en el idioma del usuario
// (subsecciones "### English" / "### Español").
import { readFileSync } from 'node:fs';

const version = process.argv[2];
if (!version) {
  console.error('Usage: node scripts/release-notes.mjs <version>');
  process.exit(1);
}

const lines = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8').split(/\r?\n/);
const start = lines.findIndex((l) => l.startsWith(`## [${version}]`));
let notes = '';
if (start >= 0) {
  const end = lines.findIndex((l, i) => i > start && l.startsWith('## ['));
  notes = lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim();
}
if (!notes) {
  // Anotación visible en GitHub Actions; la Release se publica igual.
  console.error(`::warning::CHANGELOG.md has no section for ${version}`);
  notes = '### English\n- Improvements and fixes.\n\n### Español\n- Mejoras y correcciones.';
}

const repo = 'https://github.com/Gyarull/backlog-manager';
const cws = 'https://chromewebstore.google.com/detail/backlog-manager/mgiikfbjmajjjgkcjhedhinnppppfpla';
process.stdout.write(`${notes}

---

## Install · Cómo instalar
- **Firefox**: download \`backlog-manager-firefox.xpi\` and open it with Firefox ([guide](${repo}/blob/main/INSTALL.md#firefox)). Already installed? It updates itself. · Descargá \`backlog-manager-firefox.xpi\` y abrilo con Firefox ([guía](${repo}/blob/main/INSTALAR.md#firefox)). Si ya la tenés, se actualiza sola.
- **Chrome, Edge, Brave**: [Chrome Web Store](${cws}). New versions arrive after Google's review. · Las versiones nuevas llegan después de la revisión de Google.
- **Opera, or without the store · o sin la tienda**: download \`backlog-manager-chrome.zip\` and follow [the guide](${repo}/blob/main/INSTALL.md). · Descargá \`backlog-manager-chrome.zip\` y seguí [la guía](${repo}/blob/main/INSTALAR.md).
- \`backlog-manager-chrome-cws.zip\` and \`backlog-manager-sources.zip\` are for uploading to the stores; don't install them. · Son para subir a las tiendas; no los instales.
`);
