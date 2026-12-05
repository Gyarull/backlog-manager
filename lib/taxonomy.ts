// Estados y roles personalizables. Funciones puras; el storage las aplica.
import { AppError } from './errors';
import type { Taxonomy, Tracking, UnclassifiedDef } from './types';

export type Kind = 'estado' | 'rol';
type TrackingMap = Record<number, Tracking>;

export const names = (t: Taxonomy, k: Kind) => (k === 'estado' ? t.estados : t.roles).map((e) => e.name);
const clean = (s: string) => s.trim().replace(/\s+/g, ' ');

export function addEntry(t: Taxonomy, k: Kind, raw: string): Taxonomy {
  const name = clean(raw);
  if (!name) throw new AppError('emptyName');
  if (names(t, k).some((n) => n.toLowerCase() === name.toLowerCase())) throw new AppError('duplicateName', { name });
  return k === 'estado'
    ? { ...t, estados: [...t.estados, { name, pendiente: false }] }
    : { ...t, roles: [...t.roles, { name, desc: '' }] };
}

/** Renombra y propaga el cambio a todos los juegos que lo usan. */
export function renameEntry(t: Taxonomy, tr: TrackingMap, k: Kind, from: string, raw: string): [Taxonomy, TrackingMap] {
  const to = clean(raw);
  if (!to) throw new AppError('emptyName');
  if (to !== from && names(t, k).some((n) => n.toLowerCase() === to.toLowerCase())) throw new AppError('duplicateName', { name: to });
  const nt: Taxonomy = k === 'estado'
    ? { ...t, estados: t.estados.map((e) => (e.name === from ? { ...e, name: to } : e)) }
    : { ...t, roles: t.roles.map((r) => (r.name === from ? { ...r, name: to } : r)) };
  return [nt, reassign(tr, k, from, to)];
}

/** Elimina; los juegos que lo usaban pasan a `moveTo` ('' = sin estado / se quita el rol). */
export function removeEntry(t: Taxonomy, tr: TrackingMap, k: Kind, name: string, moveTo = ''): [Taxonomy, TrackingMap] {
  if (moveTo === name) throw new AppError('moveToSame');
  const nt: Taxonomy = k === 'estado'
    ? { ...t, estados: t.estados.filter((e) => e.name !== name) }
    : { ...t, roles: t.roles.filter((r) => r.name !== name) };
  return [nt, reassign(tr, k, name, moveTo)];
}

/** "Recomendar". Un estado oculto no se recomienda: ahí no hace nada. */
export function togglePendiente(t: Taxonomy, name: string): Taxonomy {
  return { ...t, estados: t.estados.map((e) => (e.name === name && !e.oculto ? { ...e, pendiente: !e.pendiente } : e)) };
}

/** "Ocultar". Ocultar implica dejar de recomendar. */
export function toggleOculto(t: Taxonomy, name: string): Taxonomy {
  return {
    ...t,
    estados: t.estados.map((e) => (e.name !== name ? e : e.oculto ? { ...e, oculto: false } : { ...e, oculto: true, pendiente: false })),
  };
}

/** Opciones de "Sin clasificar" (con sus valores por defecto si nunca se tocaron). */
export const unclassified = (t: Taxonomy): UnclassifiedDef => t.sinClasificar ?? { pendiente: true, oculto: false };

/** Cambia las opciones de "Sin clasificar" con la misma regla: oculto ⇒ no se recomienda. */
export function setUnclassified(t: Taxonomy, patch: Partial<UnclassifiedDef>): Taxonomy {
  const u = { ...unclassified(t), ...patch };
  if (u.oculto) u.pendiente = false;
  return { ...t, sinClasificar: u };
}

/** Estados ocultos; '' si "Sin clasificar" está oculto. */
export function hiddenSet(t: Taxonomy): Set<string> {
  const s = new Set(t.estados.filter((e) => e.oculto).map((e) => e.name));
  if (unclassified(t).oculto) s.add('');
  return s;
}

/**
 * Filtro de estados de la biblioteca. Sin selección ("Todos"): todo menos lo oculto.
 * Con selección: solo los elegidos, aunque estén ocultos (es la forma de verlos).
 */
export const matchesEstados = (estado: string, selected: readonly string[], hidden: Set<string>) =>
  selected.length ? selected.includes(estado) : !hidden.has(estado);

/**
 * Clic en un chip de estado. Clic solo: queda únicamente ese estado (si ya era el único, vuelve a Todos).
 * Con Ctrl (Cmd en Mac): lo suma o lo saca de la selección.
 */
export function pickEstado(selected: readonly string[], estado: string, multi: boolean): string[] {
  if (multi) return selected.includes(estado) ? selected.filter((x) => x !== estado) : [...selected, estado];
  return selected.length === 1 && selected[0] === estado ? [] : [estado];
}

export function setRolDesc(t: Taxonomy, name: string, desc: string): Taxonomy {
  return { ...t, roles: t.roles.map((r) => (r.name === name ? { ...r, desc: desc.trim() } : r)) };
}

export function usage(tr: TrackingMap, k: Kind, name: string): number {
  return Object.values(tr).filter((x) => (k === 'estado' ? x.estado === name : (x.roles ?? []).includes(name))).length;
}

/** Estados que se recomiendan ("Recomendar" y no ocultos); '' (sin clasificar) según su opción, activa por defecto. */
export function pendingSet(t: Taxonomy): Set<string> {
  const s = new Set(t.estados.filter((e) => e.pendiente && !e.oculto).map((e) => e.name));
  const u = unclassified(t);
  if (u.pendiente && !u.oculto) s.add('');
  return s;
}

/** Agrega o quita un rol de un juego. */
export function toggleRol(roles: string[], name: string): string[] {
  return roles.includes(name) ? roles.filter((r) => r !== name) : [...roles, name];
}

function reassign(tr: TrackingMap, k: Kind, from: string, to: string): TrackingMap {
  const out: TrackingMap = {};
  for (const [id, x] of Object.entries(tr)) {
    if (k === 'estado') {
      out[+id] = x.estado === from ? { ...x, estado: to, updatedAt: Date.now() } : x;
    } else if ((x.roles ?? []).includes(from)) {
      const roles = x.roles.filter((r) => r !== from);
      if (to && !roles.includes(to)) roles.push(to);
      out[+id] = { ...x, roles, updatedAt: Date.now() };
    } else out[+id] = x;
  }
  return out;
}

/**
 * Estados con significado especial para las sugerencias, reconocidos por nombre en ambos idiomas
 * (los nombres son del usuario: si los renombra a otra cosa, simplemente dejan de tener ese efecto).
 */
const SPECIAL_ESTADOS = {
  inProgress: ['en curso', 'in progress', 'jugando', 'jugando ahora', 'playing', 'now playing', 'currently playing'],
  paused: ['pausado', 'paused', 'en pausa', 'on hold'],
  dropped: ['abandonado', 'dropped', 'abandoned'],
  finished: ['terminado', 'completado', 'finished', 'completed', 'beaten', 'done'],
} as const;
export type SpecialEstado = keyof typeof SPECIAL_ESTADOS;

export function estadoKind(estado: string): SpecialEstado | null {
  const e = estado.trim().toLowerCase();
  for (const [k, list] of Object.entries(SPECIAL_ESTADOS)) if ((list as readonly string[]).includes(e)) return k as SpecialEstado;
  return null;
}

/** Nombre del estado "en curso" de esta taxonomía (en el idioma en que esté), si existe. */
export const inProgressName = (t: Taxonomy) => t.estados.find((e) => estadoKind(e.name) === 'inProgress')?.name ?? null;

/** Estado "jugando": el elegido en ⚙ (si todavía existe) o el detectado por nombre. */
export function playingEstado(t: Taxonomy, chosen?: string): string | null {
  if (chosen && t.estados.some((e) => e.name === chosen)) return chosen;
  return inProgressName(t);
}

/** Primer estado de cada tipo especial (para ofrecerlos como respuesta). */
export function estadoOfKind(t: Taxonomy, kind: SpecialEstado): string | null {
  return t.estados.find((e) => estadoKind(e.name) === kind)?.name ?? null;
}
