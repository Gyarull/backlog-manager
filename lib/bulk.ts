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

export function describeBulk(op: BulkOp, n: number): string {
  const juegos = `${n} ${n === 1 ? 'juego' : 'juegos'}`;
  if (op.type === 'estado') return `${juegos} → estado ${op.value || 'Sin clasificar'}`;
  if (op.type === 'addRol') return `Rol ${op.value} agregado a ${juegos}`;
  return `Rol ${op.value} quitado de ${juegos}`;
}
