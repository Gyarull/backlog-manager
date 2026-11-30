// Utilidades puras de versiones (testeables sin navegador).

export interface UpdateInfo { version: string; url: string }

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
  return { version: String(j.tag_name).replace(/^v/, ''), url: String(j.html_url ?? fallbackUrl) };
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
