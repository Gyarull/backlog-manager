// Utilidades puras de versiones (testeables sin navegador).

export interface UpdateInfo { version: string; url: string; notes?: string }

/** Separador entre las notas y las instrucciones de instalación en el cuerpo de la Release. */
export const NOTES_END = '\n---\n';

/** Notas de cambios de una sección del CHANGELOG (sin el título). null si no existe. */
export function changelogSection(changelog: string, version: string): string | null {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith(`## [${version}]`));
  if (start < 0) return null;
  const end = lines.findIndex((l, i) => i > start && l.startsWith('## ['));
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim() || null;
}

const LANG_HEADINGS: Record<string, string> = { en: 'english', es: 'español' };

/**
 * De unas notas bilingües ("### English" / "### Español") devuelve la parte del idioma pedido.
 * Si no hay subsecciones de idioma (notas viejas), devuelve todo. Si falta el idioma, cae a inglés.
 */
export function notesForLanguage(notes: string, lang: string): string {
  const sections = new Map<string, string[]>();
  let current: string[] | null = null;
  for (const line of notes.split(/\r?\n/)) {
    const m = line.match(/^###\s+(.+?)\s*$/);
    const key = m ? Object.entries(LANG_HEADINGS).find(([, h]) => m[1]!.toLowerCase().includes(h))?.[0] : undefined;
    if (key) { current = []; sections.set(key, current); continue; }
    current?.push(line);
  }
  if (!sections.size) return notes;
  const pick = sections.get(lang.slice(0, 2).toLowerCase()) ?? sections.get('en') ?? [...sections.values()][0]!;
  return pick.join('\n').trim();
}

export type NoteBlock ={ type: 'h' | 'li' | 'p'; text: string };

/**
 * Markdown simple → bloques de texto plano (títulos, viñetas, párrafos).
 * Se muestra como texto, nunca como HTML: no hay riesgo de inyectar código.
 */
export function parseNotes(md: string): NoteBlock[] {
  const clean = (s: string) => s
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // links → texto
    .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1')
    .trim();
  const out: NoteBlock[] = [];
  for (const raw of md.split(/\r?\n/)) {
    const l = raw.trim();
    if (!l) continue;
    if (/^#{1,6}\s/.test(l)) out.push({ type: 'h', text: clean(l.replace(/^#+\s*/, '')) });
    else if (/^[-*]\s/.test(l)) out.push({ type: 'li', text: clean(l.slice(2)) });
    else out.push({ type: 'p', text: clean(l) });
  }
  return out;
}

/** Compara versiones "1.2.3" (ignora una "v" inicial). >0 si a es más nueva. */
export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** Respuesta de GitHub `releases/latest` → versión publicada (ignora borradores y prereleases). */
export function parseLatestRelease(j: any, fallbackUrl: string): UpdateInfo | null {
  if (!j?.tag_name || j.draft || j.prerelease) return null;
  const body = typeof j.body === 'string' ? j.body : '';
  const notes = body.split(NOTES_END)[0]!.trim();
  return {
    version: String(j.tag_name).replace(/^v/, ''),
    url: String(j.html_url ?? fallbackUrl),
    ...(notes ? { notes } : {}),
  };
}

/** Manifiesto de actualizaciones de Firefox (update_url) para una versión publicada. */
export function firefoxUpdatesJson(addonId: string, version: string, repo: string) {
  return {
    addons: {
      [addonId]: {
        updates: [{ version, update_link: `${repo}/releases/download/v${version}/backlog-manager-firefox.xpi` }],
      },
    },
  };
}
