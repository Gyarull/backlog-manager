import type { LinkedAccount } from './account';
import { storage } from '#imports';
import { AppError } from './errors';
import { safeSettings } from './backup';
import { migrateTaxonomy, migrateTracking } from './migrations';
import type { CustomMood } from './mood';
import { EMPTY_MEMORY, type ReminderMemory } from './reminders';
import type { ReviewsCache } from './reviews';
import { DEFAULT_TAXONOMY, type GameMeta, type LibraryEntry, type Settings, type Taxonomy, type Tracking } from './types';

export const gamesItem = storage.defineItem<Record<number, GameMeta>>('local:games', { fallback: {} });
export const libraryItem = storage.defineItem<Record<number, LibraryEntry>>('local:library', { fallback: {} });
export const trackingItem = storage.defineItem<Record<number, Tracking>>('local:tracking', {
  fallback: {}, version: 2, migrations: { 2: migrateTracking },
});
let trackingQueue: Promise<unknown> = Promise.resolve();
/**
 * Única forma de cambiar `tracking` (estados, roles, notas, puntaje): lee el valor actual justo antes de escribir y
 * encola los cambios, así dos escrituras seguidas (importar reseñas, renombrar un estado, un lote…) no se pisan.
 * `fn` recibe una copia que puede modificar y devuelve el mapa nuevo; si tira error, no se escribe nada.
 */
export function mutateTracking(fn: (current: Record<number, Tracking>) => Record<number, Tracking>): Promise<Record<number, Tracking>> {
  const run = trackingQueue.then(async () => {
    const next = fn({ ...(await trackingItem.getValue()) });
    await trackingItem.setValue(next);
    return next;
  });
  trackingQueue = run.catch(() => undefined);
  return run;
}
export const tagNamesItem = storage.defineItem<Record<number, string>>('local:tagNames', { fallback: {} });
/**
 * Idioma (de Steam: 'spanish' / 'english') en que están guardados los nombres de etiquetas y los datos de la tienda.
 * Si no coincide con el de la interfaz, se vuelven a pedir. Vacío = español (lo que se usaba antes del inglés).
 */
export const tagNamesLangItem = storage.defineItem<string>('local:tagNamesLang', { fallback: 'spanish' });
export const metaLangItem = storage.defineItem<string>('local:metaLang', { fallback: 'spanish' });
export const settingsItem = storage.defineItem<Settings>('local:settings', { fallback: {} });
export const taxonomyItem = storage.defineItem<Taxonomy>('local:taxonomy', {
  fallback: DEFAULT_TAXONOMY, version: 2, migrations: { 2: migrateTaxonomy },
});
export const lastSyncItem = storage.defineItem<number>('local:lastSync', { fallback: 0 });
/** `trimmed`: notas largas que se guardaron recortadas en la nube (completas en el navegador y al exportar). */
export interface BackupStatus { at: number; ok: boolean; count: number; bytes: number; error?: string; trimmed?: number }
/** Resultado del último respaldo en la cuenta del navegador. */
export const backupStatusItem = storage.defineItem<BackupStatus | null>('local:backupStatus', { fallback: null });
/** Ya vio el aviso de cómo se guardan los datos. */
export const noticeSeenItem = storage.defineItem<boolean>('local:noticeSeen', { fallback: false });
/** Fecha del respaldo remoto que el usuario decidió no restaurar. */
export const restoreDismissedItem = storage.defineItem<number>('local:restoreDismissed', { fallback: 0 });
/** Cuenta de Steam vinculada a esta biblioteca. */
export const accountItem = storage.defineItem<LinkedAccount | null>('local:account', { fallback: null });
/** appid -> epoch ms hasta cuando no se sugiere ("Hoy no"). */
/** "¿Qué juego hoy?": appid -> última vez que salió en una carta (para que Renovar no repita). */
export const shownItem = storage.defineItem<Record<number, number>>('local:moodShown', { fallback: {} });
export const snoozedItem = storage.defineItem<Record<number, number>>('local:snoozed', { fallback: {} });
/** Por mood: juegos descartados ("No para este mood") y elegidos ("Jugar"). */
export const moodFeedbackItem = storage.defineItem<Record<string, { blocked: number[]; liked: number[] }>>('local:moodFeedback', { fallback: {} });

/** Moods guardados por el usuario en "¿Qué juego hoy?" (p.ej. desde el chat). */
export const customMoodsItem = storage.defineItem<CustomMood[]>('local:customMoods', { fallback: [] });

/** Une moods propios por id: gana el que llega. */
export function mergeMoods(local: CustomMood[], incoming: CustomMood[] | undefined): CustomMood[] {
  if (!incoming?.length) return local;
  const ids = new Set(incoming.map((m) => m.id));
  return [...local.filter((m) => !ids.has(m.id)), ...incoming];
}

export interface Backup {
  version: 1;
  exportedAt: number;
  tracking: Record<number, Tracking>;
  taxonomy?: Taxonomy;
  settings: Settings;
  moods?: CustomMood[];
}

export async function exportBackup(): Promise<Backup> {
  const settings = safeSettings(await settingsItem.getValue()); // nunca exportar las claves
  const moods = await customMoodsItem.getValue();
  return {
    version: 1,
    exportedAt: Date.now(),
    tracking: await trackingItem.getValue(),
    taxonomy: await taxonomyItem.getValue(),
    settings,
    ...(moods.length ? { moods } : {}),
  };
}

export async function importBackup(b: Backup): Promise<number> {
  if (b?.version !== 1 || typeof b.tracking !== 'object') throw new AppError('invalidBackup');
  const incoming = migrateTracking(b.tracking); // acepta backups v1
  await mutateTracking((current) => ({ ...current, ...incoming }));
  if (b.taxonomy?.estados && b.taxonomy.roles) await taxonomyItem.setValue(migrateTaxonomy(b.taxonomy));
  if (Array.isArray(b.moods)) await customMoodsItem.setValue(mergeMoods(await customMoodsItem.getValue(), b.moods));
  return Object.keys(b.tracking).length;
}
/** Recordatorios de estado: lo que ya se respondió y cuántos se mostraron hoy. */
export const remindersItem = storage.defineItem<ReminderMemory>('local:reminders', { fallback: EMPTY_MEMORY });
/** Reseñas de Steam del usuario (appid → pulgar). Se relee cada 6 h en la sincronización y al abrir la página de un juego. */
export const reviewsItem = storage.defineItem<ReviewsCache | null>('local:reviews', { fallback: null });
