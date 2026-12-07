// Cambios en lote sobre varios juegos. Función pura: devuelve un nuevo mapa.
import type { Tracking } from './types';

export type BulkOp =
  | { type: 'estado'; value: string }
  | { type: 'addRol'; value: string }
  | { type: 'removeRol'; value: string };

export function applyBulk(tracking: Record<number, Tracking>, appids: Iterable<number>, op: BulkOp, now = Date.now()): Record<number, Tracking> {
  const out = { ...tracking };
  for (const id of appids) {
    const cur: Tracking = out[id] ?? { estado: '', roles: [], updatedAt: 0 };
    let next: Tracking;
    if (op.type === 'estado') next = { ...cur, estado: op.value };
    else if (op.type === 'addRol') next = cur.roles.includes(op.value) ? cur : { ...cur, roles: [...cur.roles, op.value] };
    else next = { ...cur, roles: cur.roles.filter((r) => r !== op.value) };
    if (next !== cur) out[id] = { ...next, updatedAt: now };
  }
  return out;
}


/** Lo necesario para deshacer un lote: cómo estaba cada juego que cambió (null = no tenía datos) y la marca del lote. */
export interface BulkUndo { before: Record<number, Tracking | null>; stamp: number }

/** Aplica el lote y devuelve también cómo deshacerlo (solo los juegos que de verdad cambiaron). */
export function applyBulkWithUndo(tracking: Record<number, Tracking>, appids: Iterable<number>, op: BulkOp, now = Date.now()) {
  const next = applyBulk(tracking, appids, op, now);
  const before: Record<number, Tracking | null> = {};
  for (const id of Object.keys(next).map(Number)) if (next[id] !== tracking[id]) before[id] = tracking[id] ?? null;
  return { next, undo: { before, stamp: now } as BulkUndo };
}

/**
 * Deshace un lote sobre el estado actual. Solo vuelve atrás los juegos que siguen como los dejó el lote:
 * si después cambiaste uno a mano (o se importó una nota), ese cambio se respeta.
 */
export function undoBulk(tracking: Record<number, Tracking>, undo: BulkUndo): Record<number, Tracking> {
  const out = { ...tracking };
  for (const [k, prev] of Object.entries(undo.before)) {
    const id = Number(k);
    if (out[id]?.updatedAt !== undo.stamp) continue;
    if (prev) out[id] = prev; else delete out[id];
  }
  return out;
}
