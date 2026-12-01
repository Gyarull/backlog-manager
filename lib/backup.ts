// Respaldo compacto de lo que carga el usuario (estados, roles, notas, configuración).
// La biblioteca no se respalda: se vuelve a traer de Steam. Funciones puras.
import { AppError } from './errors';
import { migrateTaxonomy } from './migrations';
import type { Settings, Taxonomy, Tracking } from './types';

/** [appid, índice de estado (-1 = sin estado), índices de roles, notas, puntaje personal] */
type Row = [number, number, number[]?, string?, number?];

export interface Snapshot {
  v: 1;
  at: number;
  steamid?: string;
  tax: Taxonomy;
  settings: Omit<Settings, 'apiKey'>;
  /** Diccionarios: los estados y roles se guardan por índice para ocupar menos. */
  E: string[];
  R: string[];
  t: Row[];
}

const hasData = (x: Tracking) => !!(x.estado || x.roles?.length || x.notas || x.personalScore != null);

export const countClassified = (tr: Record<number, Tracking>) => Object.values(tr).filter(hasData).length;

export function encodeSnapshot(
  tracking: Record<number, Tracking>, taxonomy: Taxonomy, settings: Settings, steamid: string | undefined, now: number,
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
  const { apiKey: _omit, ...safeSettings } = settings; // la API key nunca sale del navegador
  return { v: 1, at: now, ...(steamid ? { steamid } : {}), tax: taxonomy, settings: safeSettings, E, R, t };
}

export function decodeSnapshot(s: Snapshot): { tracking: Record<number, Tracking>; taxonomy: Taxonomy; settings: Omit<Settings, 'apiKey'> } {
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
  return { tracking, taxonomy: migrateTaxonomy(s.tax), settings: s.settings ?? {} };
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
