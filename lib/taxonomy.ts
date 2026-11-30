// Estados y roles personalizables. Funciones puras; el storage las aplica.
import type { Taxonomy, Tracking } from './types';

export type Kind = 'estado' | 'rol';
type TrackingMap = Record<number, Tracking>;

export const names = (t: Taxonomy, k: Kind) => (k === 'estado' ? t.estados : t.roles).map((e) => e.name);
const clean = (s: string) => s.trim().replace(/\s+/g, ' ');

export function addEntry(t: Taxonomy, k: Kind, raw: string): Taxonomy {
  const name = clean(raw);
  if (!name) throw new Error('El nombre no puede estar vacío');
  if (names(t, k).some((n) => n.toLowerCase() === name.toLowerCase())) throw new Error(`"${name}" ya existe`);
  return k === 'estado'
    ? { ...t, estados: [...t.estados, { name, pendiente: false }] }
    : { ...t, roles: [...t.roles, { name, desc: '' }] };
}

/** Renombra y propaga el cambio a todos los juegos que lo usan. */
export function renameEntry(t: Taxonomy, tr: TrackingMap, k: Kind, from: string, raw: string): [Taxonomy, TrackingMap] {
  const to = clean(raw);
  if (!to) throw new Error('El nombre no puede estar vacío');
  if (to !== from && names(t, k).some((n) => n.toLowerCase() === to.toLowerCase())) throw new Error(`"${to}" ya existe`);
  const nt: Taxonomy = k === 'estado'
    ? { ...t, estados: t.estados.map((e) => (e.name === from ? { ...e, name: to } : e)) }
    : { ...t, roles: t.roles.map((r) => (r.name === from ? { ...r, name: to } : r)) };
  return [nt, reassign(tr, k, from, to)];
}

/** Elimina; los juegos que lo usaban pasan a `moveTo` ('' = sin estado / se quita el rol). */
export function removeEntry(t: Taxonomy, tr: TrackingMap, k: Kind, name: string, moveTo = ''): [Taxonomy, TrackingMap] {
  if (moveTo === name) throw new Error('No se puede mover al mismo valor que se elimina');
  const nt: Taxonomy = k === 'estado'
    ? { ...t, estados: t.estados.filter((e) => e.name !== name) }
    : { ...t, roles: t.roles.filter((r) => r.name !== name) };
  return [nt, reassign(tr, k, name, moveTo)];
}

export function togglePendiente(t: Taxonomy, name: string): Taxonomy {
  return { ...t, estados: t.estados.map((e) => (e.name === name ? { ...e, pendiente: !e.pendiente } : e)) };
}

export function setRolDesc(t: Taxonomy, name: string, desc: string): Taxonomy {
  return { ...t, roles: t.roles.map((r) => (r.name === name ? { ...r, desc: desc.trim() } : r)) };
}

export function usage(tr: TrackingMap, k: Kind, name: string): number {
  return Object.values(tr).filter((x) => (k === 'estado' ? x.estado === name : (x.roles ?? []).includes(name))).length;
}

/** Estados que cuentan como pendientes; '' (sin clasificar) también cuenta. */
export function pendingSet(t: Taxonomy): Set<string> {
  return new Set(['', ...t.estados.filter((e) => e.pendiente).map((e) => e.name)]);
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
