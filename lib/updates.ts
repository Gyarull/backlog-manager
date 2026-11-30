// Aviso de versión nueva: consulta la última Release pública en GitHub (sin enviar datos del usuario).
import { storage } from '#imports';
import { META } from './meta';
import { compareVersions, parseLatestRelease, type UpdateInfo } from './versions';

export type { UpdateInfo };

const CHECK_EVERY_MS = 24 * 3600 * 1000;
const API_LATEST = `https://api.github.com/repos/${META.github}/${META.repo.split('/').pop()}/releases/latest`;

interface UpdateCache { checkedAt: number; latest: UpdateInfo | null; dismissed?: string }
const cacheItem = storage.defineItem<UpdateCache>('local:updateCheck', { fallback: { checkedAt: 0, latest: null } });

/** Devuelve la versión nueva disponible (si la hay y no fue descartada). Consulta GitHub como mucho una vez por día. */
export async function checkForUpdate(current: string, now = Date.now(), force = false): Promise<UpdateInfo | null> {
  let cache = await cacheItem.getValue();
  if (force || now - cache.checkedAt > CHECK_EVERY_MS) {
    try {
      const res = await fetch(API_LATEST, { headers: { Accept: 'application/vnd.github+json' } });
      cache = {
        ...cache,
        checkedAt: now,
        latest: res.ok ? parseLatestRelease(await res.json(), `${META.repo}/releases/latest`) : cache.latest,
      };
      await cacheItem.setValue(cache);
    } catch { /* sin conexión: se reintenta en la próxima apertura */ }
  }
  const l = cache.latest;
  return l && compareVersions(l.version, current) > 0 && cache.dismissed !== l.version ? l : null;
}

/** Último chequeo guardado (para mostrar "última búsqueda hace X"). */
export async function lastUpdateCheck(): Promise<{ checkedAt: number; latest: UpdateInfo | null }> {
  const { checkedAt, latest } = await cacheItem.getValue();
  return { checkedAt, latest };
}

export { compareVersions };

/** "Más tarde": no volver a avisar por esta versión. */
export async function dismissUpdate(version: string): Promise<void> {
  await cacheItem.setValue({ ...(await cacheItem.getValue()), dismissed: version });
}
