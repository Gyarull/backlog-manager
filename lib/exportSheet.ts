/**
 * Datos para exportar la biblioteca a una planilla: una fila por juego y un resumen.
 * No arma textos: los encabezados y las etiquetas (origen, Steam Deck…) los pone la interfaz.
 */
import { acquiredAt, displayName } from './library';
import type { ReviewsCache } from './reviews';
import type { GameMeta, LibraryEntry, Origin, Taxonomy, Tracking } from './types';

export interface ExportInput {
  library: Record<number, LibraryEntry>;
  games: Record<number, GameMeta>;
  tracking: Record<number, Tracking>;
  reviews: ReviewsCache | null;
  taxonomy: Taxonomy;
  tagNames: Record<number, string>;
}

export type DeckLevel = 'verified' | 'playable' | 'unsupported';

export interface ExportRow {
  appid: number;
  name: string;
  /** '' = sin clasificar. */
  estado: string;
  roles: string[];
  score?: number;
  /** Tu reseña en Steam: true 👍, false 👎. */
  review?: boolean;
  notes: string;
  hours: number;
  /** epoch ms. */
  lastPlayed?: number;
  firstPlayed?: number;
  added?: number;
  origin: Origin;
  /** 0–100. */
  steamPositive?: number;
  steamReviews?: number;
  deck?: DeckLevel;
  tags: string[];
  updated?: number;
}

const DECK: Record<number, DeckLevel | undefined> = { 1: 'unsupported', 2: 'playable', 3: 'verified' };
const TOP_TAGS = 5;

export const storeUrl = (appid: number) => `https://store.steampowered.com/app/${appid}/`;

/** Todos los juegos de la biblioteca (también los ocultos y sin clasificar), ordenados por nombre. */
export function libraryRows({ library, games, tracking, reviews, tagNames }: ExportInput): ExportRow[] {
  const rows = Object.values(library).map((e): ExportRow => {
    const g = games[e.appid];
    const tr = tracking[e.appid];
    const review = reviews?.byApp[e.appid];
    const tags = g
      ? Object.entries(g.tags).sort((a, b) => b[1] - a[1]).map(([id]) => tagNames[Number(id)]).filter((n): n is string => !!n).slice(0, TOP_TAGS)
      : [];
    return {
      appid: e.appid,
      name: displayName(e, g) ?? `App ${e.appid}`,
      estado: tr?.estado ?? '',
      roles: tr?.roles ?? [],
      ...(tr?.personalScore != null ? { score: tr.personalScore } : {}),
      ...(review ? { review: review.up } : {}),
      notes: tr?.notas ?? '',
      hours: Math.round((e.minutes / 60) * 10) / 10,
      ...(e.lastPlayed ? { lastPlayed: e.lastPlayed * 1000 } : {}),
      ...(e.firstPlayed ? { firstPlayed: e.firstPlayed * 1000 } : {}),
      ...(acquiredAt(e) ? { added: acquiredAt(e) } : {}),
      origin: e.origin,
      ...(g && g.reviewCount > 0 ? { steamPositive: g.percentPositive, steamReviews: g.reviewCount } : {}),
      ...(g && DECK[g.deck] ? { deck: DECK[g.deck] } : {}),
      tags,
      ...(tr?.updatedAt ? { updated: tr.updatedAt } : {}),
    };
  });
  return rows.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }) || a.appid - b.appid);
}

export interface ExportSummary {
  games: number;
  hours: number;
  /** Estados en el orden de la taxonomía; '' (sin clasificar) al final. Solo los que tienen juegos. */
  byEstado: [string, number][];
  /** Roles en el orden de la taxonomía; solo los que tienen juegos. */
  byRol: [string, number][];
  scored: number;
  /** Promedio de tu puntaje (1–5) con un decimal; falta si no puntuaste nada. */
  avgScore?: number;
  reviewed: number;
}

export function summarize(rows: ExportRow[], taxonomy: Taxonomy): ExportSummary {
  const estados = new Map<string, number>();
  const roles = new Map<string, number>();
  let hours = 0, scoreSum = 0, scored = 0, reviewed = 0;
  for (const r of rows) {
    hours += r.hours;
    estados.set(r.estado, (estados.get(r.estado) ?? 0) + 1);
    for (const rol of r.roles) roles.set(rol, (roles.get(rol) ?? 0) + 1);
    if (r.score != null) { scoreSum += r.score; scored++; }
    if (r.review != null) reviewed++;
  }
  // Primero en el orden de la taxonomía; después lo que ya no está en ella (p.ej. de un respaldo viejo).
  const ordered = (known: string[], m: Map<string, number>, last: string[] = []) =>
    [...known, ...[...m.keys()].filter((k) => !known.includes(k) && !last.includes(k)).sort(), ...last]
      .filter((k) => m.get(k)).map((k): [string, number] => [k, m.get(k)!]);
  return {
    games: rows.length,
    hours: Math.round(hours),
    byEstado: ordered(taxonomy.estados.map((e) => e.name), estados, ['']),
    byRol: ordered(taxonomy.roles.map((r) => r.name), roles),
    scored,
    ...(scored ? { avgScore: Math.round((scoreSum / scored) * 10) / 10 } : {}),
    reviewed,
  };
}
