import { describe, expect, it } from 'vitest';
import { compareRows, DEFAULT_SORT, nextSort, type SortableRow, type SortKey } from '../sort';

const rows: SortableRow[] = [
  { name: 'Hades', minutes: 2520, lastPlayed: 100, reviews: 98, estadoIndex: 3, score: 5, added: 10 },
  { name: 'Celeste', minutes: 600, lastPlayed: 300, reviews: 97, estadoIndex: 0 },
  { name: 'Alyx', minutes: 0, lastPlayed: 0 },
  { name: 'Dead Cells', minutes: 1200, lastPlayed: 200, reviews: 90, estadoIndex: 1, score: 3, added: 30 },
];
const names = (key: SortKey, dir: 'asc' | 'desc') =>
  [...rows].sort(compareRows({ key, dir })).map((r) => r.name);

describe('orden por columnas', () => {
  it('por defecto: jugado más recientemente primero; nunca jugado al final', () => {
    expect([...rows].sort(compareRows(DEFAULT_SORT)).map((r) => r.name)).toEqual(['Celeste', 'Dead Cells', 'Hades', 'Alyx']);
  });

  it('reseñas en los dos sentidos; sin reseñas siempre al final', () => {
    expect(names('resenas', 'desc')).toEqual(['Hades', 'Celeste', 'Dead Cells', 'Alyx']);
    expect(names('resenas', 'asc')).toEqual(['Dead Cells', 'Celeste', 'Hades', 'Alyx']);
  });

  it('nombre, estado (orden de la lista), puntaje y nunca jugado al final', () => {
    expect(names('nombre', 'asc')).toEqual(['Alyx', 'Celeste', 'Dead Cells', 'Hades']);
    expect(names('estado', 'asc')).toEqual(['Celeste', 'Dead Cells', 'Hades', 'Alyx']);
    expect(names('puntaje', 'desc')).toEqual(['Hades', 'Dead Cells', 'Alyx', 'Celeste']);
    expect(names('reciente', 'asc')).toEqual(['Hades', 'Dead Cells', 'Celeste', 'Alyx']);
    expect(names('agregado', 'desc')).toEqual(['Dead Cells', 'Hades', 'Alyx', 'Celeste']);
  });

  it('clic: la misma columna invierte; otra arranca en su sentido natural', () => {
    expect(nextSort(DEFAULT_SORT, 'reciente')).toEqual({ key: 'reciente', dir: 'asc' });
    expect(nextSort(DEFAULT_SORT, 'horas')).toEqual({ key: 'horas', dir: 'desc' });
    expect(nextSort(DEFAULT_SORT, 'nombre')).toEqual({ key: 'nombre', dir: 'asc' });
    expect(nextSort({ key: 'nombre', dir: 'asc' }, 'resenas')).toEqual({ key: 'resenas', dir: 'desc' });
  });
});
