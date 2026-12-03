// Armado de la biblioteca: lógica pura, sin red ni storage (testeable).
import type { GameMeta, LibraryEntry, Origin, Playtime } from './types';
import { APP_TYPE } from './types';
import type { FamilyApp } from './steam';

export interface BuildInput {
  steamid: string | null;
  /** rgOwnedApps de la tienda (incluye DLC, bandas sonoras, etc.). */
  ownedIds: number[];
  /** null si no hay grupo familiar o no se pudo consultar. */
  familyApps: FamilyApp[] | null;
  playtimes: Playtime[];
  prev: Record<number, LibraryEntry>;
}

/** Une las fuentes y clasifica el origen de cada app. */
export function buildLibrary({ steamid, ownedIds, familyApps, playtimes, prev }: BuildInput): Record<number, LibraryEntry> {
  const origin = new Map<number, Origin>();
  for (const id of ownedIds) origin.set(id, 'propio');
  for (const a of familyApps ?? []) {
    if (origin.get(a.appid) === 'propio') continue;
    origin.set(a.appid, steamid && a.owners.includes(steamid) ? 'propio' : 'familia');
  }
  const times = new Map(playtimes.map((p) => [p.appid, p]));
  for (const id of times.keys()) if (!origin.has(id)) origin.set(id, 'otro');

  const familyNames = new Map((familyApps ?? []).filter((a) => a.name).map((a) => [a.appid, a.name!]));
  const library: Record<number, LibraryEntry> = {};
  for (const [appid, o] of origin) {
    const t = times.get(appid);
    const name = t?.name ?? familyNames.get(appid) ?? prev[appid]?.name;
    library[appid] = {
      appid,
      origin: o,
      minutes: t?.minutes ?? prev[appid]?.minutes ?? 0,
      lastPlayed: t?.lastPlayed ?? prev[appid]?.lastPlayed ?? 0,
      ...(name ? { name } : {}),
    };
  }
  return library;
}

/** Nombre a mostrar: tienda → nombre de respaldo → null (sin datos). */
export function displayName(entry: LibraryEntry, meta?: GameMeta): string | null {
  return meta?.name || entry.name || null;
}

/**
 * Comprado y nunca abierto: propio (lo de la familia no lo compraste), 0 minutos, con datos de la tienda
 * y no gratis (Steam suma solo los free-to-play y las promociones).
 */
export function neverOpened(entry: LibraryEntry, meta?: GameMeta): boolean {
  return entry.origin === 'propio' && !entry.minutes && !!meta?.name && !meta.free;
}

/**
 * Solo juegos: descarta DLC, bandas sonoras, herramientas, etc.
 * Si todavía no hay metadatos de la app, se conserva (se resuelve en el próximo sync).
 */
export function onlyGames(library: Record<number, LibraryEntry>, games: Record<number, GameMeta>): Record<number, LibraryEntry> {
  return Object.fromEntries(
    Object.entries(library).filter(([id]) => {
      const t = games[+id]?.type;
      return t === undefined || t === APP_TYPE.game || t === APP_TYPE.unknown;
    }),
  );
}

export function countByOrigin(library: Record<number, LibraryEntry>): Record<Origin, number> {
  const c: Record<Origin, number> = { propio: 0, familia: 0, otro: 0 };
  for (const e of Object.values(library)) c[e.origin]++;
  return c;
}
