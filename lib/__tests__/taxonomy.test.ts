import { describe, expect, it } from 'vitest';
import { migrateTaxonomy, migrateTracking } from '../migrations';
import {
  addEntry, hiddenSet, matchesEstados, pickEstado, names, pendingSet, removeEntry, renameEntry, setRolDesc, setUnclassified,
  toggleOculto, toggleRol, togglePendiente, usage,
} from '../taxonomy';
import { DEFAULT_TAXONOMY, type Tracking } from '../types';

const tr = (estado: string, roles: string[] = []): Tracking => ({ estado, roles, updatedAt: 0 });
const tracking = { 1: tr('Backlog', ['Filler', 'Con Amigos']), 2: tr('Jugado', ['Filler']), 3: tr('Backlog') };

describe('taxonomía', () => {
  it('agrega sin duplicar (ignora mayúsculas y espacios)', () => {
    const t = addEntry(DEFAULT_TAXONOMY, 'estado', '  Para   Deck ');
    expect(t.estados.at(-1)).toEqual({ name: 'Para Deck', pendiente: false });
    expect(() => addEntry(t, 'estado', 'para deck')).toThrow();
    expect(() => addEntry(t, 'rol', '   ')).toThrow();
    expect(addEntry(t, 'rol', 'Portátil').roles.at(-1)).toEqual({ name: 'Portátil', desc: '' });
  });

  it('renombrar un rol propaga a los juegos (varios roles por juego)', () => {
    const [t, out] = renameEntry(DEFAULT_TAXONOMY, tracking, 'rol', 'Filler', 'Chill');
    expect(names(t, 'rol')).toEqual(['Principal', 'Chill', 'Con Amigos']);
    expect(t.roles[1]!.desc).toBe(DEFAULT_TAXONOMY.roles[1]!.desc); // conserva la descripción
    expect(out[1]!.roles).toEqual(['Con Amigos', 'Chill']);
    expect(out[3]!.roles).toEqual([]);
    expect(() => renameEntry(DEFAULT_TAXONOMY, tracking, 'rol', 'Filler', 'principal')).toThrow();
  });

  it('eliminar estado: pasa a sin clasificar o se mueve', () => {
    expect(usage(tracking, 'estado', 'Backlog')).toBe(2);
    const [t, out] = removeEntry(DEFAULT_TAXONOMY, tracking, 'estado', 'Backlog');
    expect(names(t, 'estado')).not.toContain('Backlog');
    expect(out[1]!.estado).toBe('');
    expect(out[2]!.estado).toBe('Jugado');
    const [, moved] = removeEntry(DEFAULT_TAXONOMY, tracking, 'estado', 'Backlog', 'Pausado');
    expect(moved[1]!.estado).toBe('Pausado');
    expect(() => removeEntry(DEFAULT_TAXONOMY, tracking, 'estado', 'Backlog', 'Backlog')).toThrow();
  });

  it('eliminar rol: se quita o se reemplaza sin duplicar', () => {
    expect(usage(tracking, 'rol', 'Filler')).toBe(2);
    const [, removed] = removeEntry(DEFAULT_TAXONOMY, tracking, 'rol', 'Filler');
    expect(removed[1]!.roles).toEqual(['Con Amigos']);
    const [, moved] = removeEntry(DEFAULT_TAXONOMY, tracking, 'rol', 'Filler', 'Con Amigos');
    expect(moved[1]!.roles).toEqual(['Con Amigos']);
    expect(moved[2]!.roles).toEqual(['Con Amigos']);
  });

  it('toggleRol y descripción', () => {
    expect(toggleRol(['Filler'], 'Con Amigos')).toEqual(['Filler', 'Con Amigos']);
    expect(toggleRol(['Filler', 'Con Amigos'], 'Filler')).toEqual(['Con Amigos']);
    expect(setRolDesc(DEFAULT_TAXONOMY, 'Filler', '  corto  ').roles[1]!.desc).toBe('corto');
  });

  it('pendientes: los marcados + sin clasificar', () => {
    expect([...pendingSet(DEFAULT_TAXONOMY)].sort()).toEqual(['', 'Backlog', 'En curso', 'Pausado']);
    expect(pendingSet(togglePendiente(DEFAULT_TAXONOMY, 'Jugado')).has('Jugado')).toBe(true);
  });

  it('ocultar: deja de recomendar y no se puede volver a recomendar mientras esté oculto', () => {
    const t = toggleOculto(DEFAULT_TAXONOMY, 'Backlog');
    expect(t.estados[0]).toEqual({ name: 'Backlog', pendiente: false, oculto: true });
    expect(pendingSet(t).has('Backlog')).toBe(false);
    expect(hiddenSet(t)).toEqual(new Set(['Backlog']));
    expect(togglePendiente(t, 'Backlog')).toEqual(t);
    expect(toggleOculto(t, 'Backlog').estados[0]).toEqual({ name: 'Backlog', pendiente: false, oculto: false });
  });

  it('sin clasificar: se recomienda por defecto y se puede apagar u ocultar', () => {
    expect(pendingSet(setUnclassified(DEFAULT_TAXONOMY, { pendiente: false })).has('')).toBe(false);
    const hidden = setUnclassified(DEFAULT_TAXONOMY, { oculto: true });
    expect(hidden.sinClasificar).toEqual({ pendiente: false, oculto: true });
    expect(hiddenSet(hidden).has('')).toBe(true);
    expect(pendingSet(hidden).has('')).toBe(false);
  });

  it('filtro de estados: Todos sin ocultos; con selección, solo los elegidos (aunque estén ocultos)', () => {
    const hidden = new Set(['Abandonado']);
    expect(matchesEstados('Backlog', [], hidden)).toBe(true);
    expect(matchesEstados('Abandonado', [], hidden)).toBe(false);
    expect(matchesEstados('Abandonado', ['Abandonado'], hidden)).toBe(true);
    expect(matchesEstados('Pausado', ['En curso', 'Pausado'], hidden)).toBe(true);
    expect(matchesEstados('Backlog', ['En curso', 'Pausado'], hidden)).toBe(false);
    expect(matchesEstados('', [''], hidden)).toBe(true);
  });

  it('chips: clic deja solo ese estado; Ctrl+clic lo suma o lo saca', () => {
    expect(pickEstado([], 'Backlog', false)).toEqual(['Backlog']);
    expect(pickEstado(['Backlog'], 'Pausado', false)).toEqual(['Pausado']);
    expect(pickEstado(['Backlog', 'Pausado'], 'Pausado', false)).toEqual(['Pausado']);
    expect(pickEstado(['Backlog'], 'Backlog', false)).toEqual([]);
    expect(pickEstado(['Backlog'], 'Pausado', true)).toEqual(['Backlog', 'Pausado']);
    expect(pickEstado(['Backlog', 'Pausado'], 'Backlog', true)).toEqual(['Pausado']);
    expect(pickEstado([], '', true)).toEqual(['']);
  });

  it('la migración conserva las opciones de sin clasificar', () => {
    const t = setUnclassified(DEFAULT_TAXONOMY, { oculto: true });
    expect(migrateTaxonomy(t).sinClasificar).toEqual({ pendiente: false, oculto: true });
  });
});

describe('migraciones v1 → v2', () => {
  it('taxonomía con roles string → con descripción', () => {
    const t = migrateTaxonomy({ estados: DEFAULT_TAXONOMY.estados, roles: ['Principal', 'Zapping'] });
    expect(t.roles).toEqual([{ name: 'Principal', desc: DEFAULT_TAXONOMY.roles[0]!.desc }, { name: 'Zapping', desc: '' }]);
  });

  it('tracking con rol único → lista de roles', () => {
    const out = migrateTracking({ 1: { estado: 'Backlog', rol: 'Filler', notas: 'x', updatedAt: 5 }, 2: { estado: 'Jugado', rol: '' } });
    expect(out[1]).toEqual({ estado: 'Backlog', roles: ['Filler'], notas: 'x', updatedAt: 5 });
    expect(out[2]!.roles).toEqual([]);
    expect(migrateTracking({ 3: tr('Backlog', ['A']) })[3]!.roles).toEqual(['A']);
  });
});
