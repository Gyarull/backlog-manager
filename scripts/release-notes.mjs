// Cuerpo de la Release: notas de la versión (desde CHANGELOG.md) + instrucciones de instalación.
// Uso: node scripts/release-notes.mjs 0.1.8 > notes.md
// La extensión muestra solo lo que está antes del separador "---".
import { readFileSync } from 'node:fs';

const version = process.argv[2];
if (!version) {
  console.error('Uso: node scripts/release-notes.mjs <versión>');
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
  console.error(`::warning::CHANGELOG.md no tiene sección para ${version}`);
  notes = '- Mejoras y correcciones.';
}

const repo = 'https://github.com/Gyarull/backlog-manager';
process.stdout.write(`${notes}

---

## Cómo instalar
- **Firefox**: descargá \`backlog-manager-firefox.xpi\` y abrilo con Firefox ([guía](${repo}/blob/main/INSTALAR.md#firefox)). Si ya la tenés instalada, se actualiza sola.
- **Chrome, Edge, Brave u Opera**: descargá \`backlog-manager-chrome.zip\` y seguí [la guía](${repo}/blob/main/INSTALAR.md#chrome-edge-brave-u-opera).
`);
