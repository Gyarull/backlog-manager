import { describe, expect, it } from 'vitest';
import { applyBulk, describeBulk } from '../bulk';
import type { Tracking } from '../types';

const base: Record<number, Tracking> = {
  1: { estado: 'Backlog', roles: ['Filler'], notas: 'nota', updatedAt: 0 },
  2: { estado: 'Jugado', roles: [], updatedAt: 0 },
};

describe('cambios en lote', () => {
  it('estado: aplica a todos, crea registros nuevos y conserva notas y roles', () => {
    const out = applyBulk(base, [1, 2, 3], { type: 'estado', value: 'Pausado' }, 5);
    expect(out[1]).toEqual({ estado: 'Pausado', roles: ['Filler'], notas: 'nota', updatedAt: 5 });
    expect(out[3]).toEqual({ estado: 'Pausado', roles: [], updatedAt: 5 });
    expect(base[1]!.estado).toBe('Backlog'); // no muta el original
  });

  it('agregar rol no duplica; quitar rol solo toca a quien lo tiene', () => {
    const added = applyBulk(base, [1, 2], { type: 'addRol', value: 'Filler' }, 5);
    expect(added[1]!.roles).toEqual(['Filler']);
    expect(added[1]!.updatedAt).toBe(0); // sin cambios reales
    expect(added[2]!.roles).toEqual(['Filler']);
    const removed = applyBulk(added, [1, 2], { type: 'removeRol', value: 'Filler' }, 6);
    expect(removed[1]!.roles).toEqual([]);
    expect(removed[2]!.roles).toEqual([]);
  });

  it('describe la operación', () => {
    expect(describeBulk({ type: 'estado', value: '' }, 3)).toBe('3 juegos → estado Sin clasificar');
    expect(describeBulk({ type: 'addRol', value: 'Filler' }, 1)).toBe('Rol Filler agregado a 1 juego');
  });
});
