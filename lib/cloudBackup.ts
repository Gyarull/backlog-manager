// Respaldo en la cuenta del navegador (storage.sync): Firefox Sync, Google o Microsoft.
// Si el usuario no tiene la sincronización activada, storage.sync queda solo en este navegador.
import { AppError } from './errors';
import {
  chunkString, countClassified, decodeSnapshot, encodeSnapshot, mergeRestored, packSnapshot, unpackSnapshot, type Snapshot,
} from './backup';
import {
  accountItem, backupStatusItem, customMoodsItem, mergeMoods, mutateTracking, settingsItem, taxonomyItem, trackingItem, type BackupStatus,
} from './storage';

const META = 'bm_meta';
const chunkKey = (i: number) => `bm_${i}`;
/** storage.sync permite ~100 KB en total; dejamos margen. */
export const SYNC_LIMIT_BYTES = 95 * 1024;

/** `format` 'gz': JSON comprimido en base64 (desde 0.4.0). Sin formato: JSON plano. */
interface Meta { at: number; chunks: number; count: number; bytes: number; format?: 'gz'; trimmed?: number }

export async function readRemoteMeta(): Promise<Meta | null> {
  const r = await browser.storage.sync.get(META);
  return (r[META] as Meta | undefined) ?? null;
}

export async function readRemote(): Promise<Snapshot | null> {
  const meta = await readRemoteMeta();
  if (!meta) return null;
  const keys = Array.from({ length: meta.chunks }, (_, i) => chunkKey(i));
  const r = await browser.storage.sync.get(keys);
  return unpackSnapshot(keys.map((k) => r[k] as string).join(''), meta.format);
}

/** Guarda el respaldo. No pisa un respaldo con datos usando uno vacío (p.ej. recién reinstalada). */
export async function writeBackup(): Promise<BackupStatus> {
  const [tracking, taxonomy, settings, account, moods] = await Promise.all([
    trackingItem.getValue(), taxonomyItem.getValue(), settingsItem.getValue(), accountItem.getValue(), customMoodsItem.getValue(),
  ]);
  const count = countClassified(tracking);
  const finish = async (s: BackupStatus) => { await backupStatusItem.setValue(s); return s; };
  try {
    if (settings.cloudBackup === false) return finish({ at: Date.now(), ok: false, count, bytes: 0, error: 'desactivado' });
    const remote = await readRemoteMeta();
    if (count === 0 && remote && remote.count > 0) {
      return finish({ at: Date.now(), ok: false, count, bytes: 0, error: 'pendiente-restaurar' });
    }
    const snap = encodeSnapshot(tracking, taxonomy, settings, account?.steamid, Date.now(), moods);
    const { text, bytes, trimmed } = await packSnapshot(snap, SYNC_LIMIT_BYTES);
    if (text === null) return finish({ at: Date.now(), ok: false, count, bytes, error: 'excede-limite' });

    const parts = chunkString(text, chunkKey);
    const items: Record<string, unknown> = {};
    parts.forEach((p, i) => { items[chunkKey(i)] = p; });
    await browser.storage.sync.set(items);
    const meta: Meta = { at: Date.now(), chunks: parts.length, count, bytes, format: 'gz', ...(trimmed ? { trimmed } : {}) };
    await browser.storage.sync.set({ [META]: meta });
    const stale = Array.from({ length: Math.max(0, (remote?.chunks ?? 0) - parts.length) }, (_, i) => chunkKey(parts.length + i));
    if (stale.length) await browser.storage.sync.remove(stale);
    return finish({ at: Date.now(), ok: true, count, bytes, ...(trimmed ? { trimmed } : {}) });
  } catch (e) {
    return finish({ at: Date.now(), ok: false, count, bytes: 0, error: e instanceof Error ? e.message : String(e) });
  }
}

/**
 * Restaura desde la cuenta del navegador: combina con lo local, gana lo remoto por juego. Una nota que quedó
 * recortada en la nube no acorta la completa que haya en este navegador.
 */
export async function restoreBackup(): Promise<number> {
  const snap = await readRemote();
  if (!snap) throw new AppError('noRemoteBackup');
  const { tracking, taxonomy, settings, moods } = decodeSnapshot(snap);
  await mutateTracking((current) => mergeRestored(current, tracking));
  await taxonomyItem.setValue(taxonomy);
  await settingsItem.setValue({ ...(await settingsItem.getValue()), ...settings });
  if (moods) await customMoodsItem.setValue(mergeMoods(await customMoodsItem.getValue(), moods));
  return Object.keys(tracking).length;
}

/** Borra el respaldo de la cuenta del navegador (afecta a los demás navegadores con la misma cuenta). */
export async function clearCloudBackup(): Promise<void> {
  const meta = await readRemoteMeta();
  const keys = [META, ...Array.from({ length: Math.max(meta?.chunks ?? 0, 1) }, (_, i) => chunkKey(i))];
  await browser.storage.sync.remove(keys);
}

/**
 * "Borrar mis datos": todo lo local (biblioteca, estados, roles, notas, puntajes, configuración, cuenta vinculada)
 * y, si se pide, también el respaldo en la nube. Solo se conserva el idioma elegido.
 */
export async function wipeAllData({ cloud }: { cloud: boolean }): Promise<void> {
  const { language } = await settingsItem.getValue();
  // Primero la nube: si falla, lo local sigue intacto y se puede reintentar.
  if (cloud) await clearCloudBackup();
  await browser.storage.local.clear();
  if (language && language !== 'auto') await settingsItem.setValue({ language });
}
