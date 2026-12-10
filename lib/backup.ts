// Respaldo compacto de lo que carga el usuario (estados, roles, notas, configuración).
// La biblioteca no se respalda: se vuelve a traer de Steam. Funciones puras.
import { AppError } from './errors';
import { migrateTaxonomy } from './migrations';
import type { CustomMood } from './mood';
import type { Settings, Taxonomy, Tracking } from './types';

/** Configuración que viaja en respaldos y exportaciones: sin la API key (nunca sale del navegador). */
export type SafeSettings = Omit<Settings, 'apiKey'>;
export function safeSettings(s: Settings): SafeSettings {
  const { apiKey: _a, ...rest } = s;
  return rest;
}

/** [appid, índice de estado (-1 = sin estado), índices de roles, notas, puntaje personal] */
type Row = [number, number, number[]?, string?, number?];

export interface Snapshot {
  v: 1;
  at: number;
  steamid?: string;
  tax: Taxonomy;
  settings: SafeSettings;
  /** Moods propios de "¿Qué juego hoy?" (desde 0.5.0; opcional). */
  moods?: CustomMood[];
  /** Diccionarios: los estados y roles se guardan por índice para ocupar menos. */
  E: string[];
  R: string[];
  t: Row[];
}

const hasData = (x: Tracking) => !!(x.estado || x.roles?.length || x.notas || x.personalScore != null);

export const countClassified = (tr: Record<number, Tracking>) => Object.values(tr).filter(hasData).length;

export function encodeSnapshot(
  tracking: Record<number, Tracking>, taxonomy: Taxonomy, settings: Settings, steamid: string | undefined, now: number,
  moods: CustomMood[] = [],
): Snapshot {
  const E: string[] = [], R: string[] = [];
  const idx = (dict: string[], v: string) => { let i = dict.indexOf(v); if (i < 0) i = dict.push(v) - 1; return i; };
  const t: Row[] = [];
  for (const [id, x] of Object.entries(tracking)) {
    if (!hasData(x)) continue;
    const row: Row = [+id, x.estado ? idx(E, x.estado) : -1];
    const roles = (x.roles ?? []).map((r) => idx(R, r));
    if (roles.length || x.notas || x.personalScore != null) row.push(roles);
    if (x.notas || x.personalScore != null) row.push(x.notas ?? '');
    if (x.personalScore != null) row.push(x.personalScore);
    t.push(row);
  }
  return {
    v: 1, at: now, ...(steamid ? { steamid } : {}), tax: taxonomy, settings: safeSettings(settings), ...(moods.length ? { moods } : {}), E, R, t,
  };
}

export function decodeSnapshot(s: Snapshot): {
  tracking: Record<number, Tracking>; taxonomy: Taxonomy; settings: SafeSettings; moods?: CustomMood[];
} {
  if (s?.v !== 1 || !Array.isArray(s.t)) throw new AppError('invalidBackup');
  const tracking: Record<number, Tracking> = {};
  for (const [appid, e, roles, notas, score] of s.t) {
    tracking[appid] = {
      estado: e >= 0 ? s.E[e] ?? '' : '',
      roles: (roles ?? []).map((i) => s.R[i]).filter((r): r is string => !!r),
      ...(notas ? { notas } : {}),
      ...(score != null ? { personalScore: score } : {}),
      updatedAt: s.at,
    };
  }
  return {
    tracking, taxonomy: migrateTaxonomy(s.tax), settings: safeSettings(s.settings ?? {}),
    ...(Array.isArray(s.moods) ? { moods: s.moods } : {}),
  };
}

const bytes = (s: string) => new TextEncoder().encode(s).length;

/**
 * Parte un texto en trozos que, guardados como valor JSON bajo `key`, no superen `maxItemBytes`
 * (storage.sync limita ~8 KB por ítem).
 */
export function chunkString(text: string, key: (i: number) => string, maxItemBytes = 8000): string[] {
  const out: string[] = [];
  let pos = 0;
  while (pos < text.length) {
    let len = Math.min(text.length - pos, maxItemBytes);
    while (len > 1 && bytes(key(out.length)) + bytes(JSON.stringify(text.slice(pos, pos + len))) > maxItemBytes) {
      len = Math.floor(len * 0.9);
    }
    out.push(text.slice(pos, pos + len));
    pos += len;
  }
  return out;
}

// ---------- Compresión para la nube ----------

/** Largo al que se recortan las notas en la copia de la nube cuando no entra (las completas quedan en el navegador). */
export const CLOUD_NOTE_TRIM = 500;

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([data as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

function toBase64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function gzipBase64(text: string): Promise<string> {
  return toBase64(await pipe(new TextEncoder().encode(text), new CompressionStream('gzip')));
}

export async function gunzipBase64(b64: string): Promise<string> {
  return new TextDecoder().decode(await pipe(fromBase64(b64), new DecompressionStream('gzip')));
}

/**
 * Snapshot → texto para storage.sync, comprimido. Si aun así supera `limit`, recorta en la copia las notas más largas
 * (de a una, de mayor a menor) hasta que entre. `trimmed` cuenta las notas recortadas; `text` null si ni así entra.
 */
export async function packSnapshot(snap: Snapshot, limit: number): Promise<{ text: string | null; bytes: number; trimmed: number }> {
  let text = await gzipBase64(JSON.stringify(snap));
  if (text.length <= limit) return { text, bytes: text.length, trimmed: 0 };
  const rows = snap.t.map((r) => [...r] as Row);
  const longest = rows.filter((r) => (r[3]?.length ?? 0) > CLOUD_NOTE_TRIM).sort((a, b) => b[3]!.length - a[3]!.length);
  let trimmed = 0;
  for (const r of longest) {
    r[3] = r[3]!.slice(0, CLOUD_NOTE_TRIM);
    trimmed++;
    // Se recorta de a una y se vuelve a medir: así quedan completas todas las que entran (comprimir ~100 KB tarda ms).
    text = await gzipBase64(JSON.stringify({ ...snap, t: rows }));
    if (text.length <= limit) return { text, bytes: text.length, trimmed };
  }
  return { text: null, bytes: text.length, trimmed };
}

/** Texto guardado en la nube → snapshot. `format` 'gz' = comprimido; sin formato = JSON plano (respaldos ≤ 0.3.x). */
export async function unpackSnapshot(text: string, format?: string): Promise<Snapshot> {
  return JSON.parse(format === 'gz' ? await gunzipBase64(text) : text) as Snapshot;
}

/**
 * Combina lo restaurado con lo local: gana lo remoto por juego, salvo la nota, que nunca se acorta. Si la nota remota
 * es el comienzo de la local (quedó recortada en la nube), se conserva la local.
 */
export function mergeRestored(local: Record<number, Tracking>, remote: Record<number, Tracking>): Record<number, Tracking> {
  const out = { ...local };
  for (const [id, r] of Object.entries(remote)) {
    const mine = local[+id]?.notas;
    const keep = mine && r.notas && mine.length > r.notas.length && mine.startsWith(r.notas);
    out[+id] = keep ? { ...r, notas: mine } : r;
  }
  return out;
}
