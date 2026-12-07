import { describe, expect, it } from 'vitest';
import { applyBulk, applyBulkWithUndo, undoBulk } from '../bulk';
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
});

describe('deshacer un lote', () => {
  it('vuelve atrás solo los juegos que cambió el lote; los nuevos se borran', () => {
    const { next, undo } = applyBulkWithUndo(base, [1, 2, 3], { type: 'estado', value: 'Jugado' }, 5);
    expect(Object.keys(undo.before).map(Number).sort()).toEqual([1, 2, 3]);
    expect(undoBulk(next, undo)).toEqual(base);
  });

  it('respeta lo que cambió después del lote (otra nota, otro estado, otros juegos)', () => {
    const { next, undo } = applyBulkWithUndo(base, [1, 2], { type: 'estado', value: 'Pausado' }, 5);
    const later = {
      ...next,
      2: { ...next[2]!, notas: 'importada', updatedAt: 9 },
      4: { estado: 'Backlog', roles: [], updatedAt: 9 },
    };
    const out = undoBulk(later, undo);
    expect(out[1]).toEqual(base[1]);
    expect(out[2]).toEqual(later[2]);
    expect(out[4]).toEqual(later[4]);
  });
});
