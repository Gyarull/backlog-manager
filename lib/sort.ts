// Orden de la tabla de la biblioteca por columna. Lógica pura: la página solo dice qué columna y en qué sentido.

export type SortKey = 'nombre' | 'horas' | 'reciente' | 'agregado' | 'resenas' | 'estado' | 'puntaje';
export type SortDir = 'asc' | 'desc';
export interface SortState { key: SortKey; dir: SortDir }

/** El orden de siempre (y al que se vuelve al tocar un chip de estado). */
export const DEFAULT_SORT: SortState = { key: 'reciente', dir: 'desc' };

/** Primer clic en una columna: texto de la A a la Z; números, fechas y puntajes de mayor a menor. */
export const naturalDir = (key: SortKey): SortDir => (key === 'nombre' || key === 'estado' ? 'asc' : 'desc');

/** Clic en un encabezado: la misma columna invierte el sentido; otra empieza en su sentido natural. */
export function nextSort(cur: SortState, key: SortKey): SortState {
  return cur.key === key ? { key, dir: cur.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: naturalDir(key) };
}

/** Lo que hace falta de cada fila para ordenar. */
export interface SortableRow {
  name: string;
  minutes: number;
  /** Segundos (0 = nunca jugado). */
  lastPlayed: number;
  /** Fecha en que entró a la biblioteca (ms), si se conoce. */
  added?: number;
  /** % de reseñas positivas en Steam; sin reseñas, undefined. */
  reviews?: number;
  /** Posición del estado en la lista de estados; sin clasificar, undefined. */
  estadoIndex?: number;
  /** Puntaje personal 1–5, si tiene. */
  score?: number;
}

/** Valor por el que se ordena; undefined = sin dato (va siempre al final, en cualquier sentido). */
function value(r: SortableRow, key: SortKey): string | number | undefined {
  switch (key) {
    case 'nombre': return r.name;
    case 'horas': return r.minutes;
    case 'reciente': return r.lastPlayed || undefined;
    case 'agregado': return r.added;
    case 'resenas': return r.reviews;
    case 'estado': return r.estadoIndex;
    case 'puntaje': return r.score || undefined;
  }
}

export function compareRows(s: SortState) {
  const sign = s.dir === 'asc' ? 1 : -1;
  return (a: SortableRow, b: SortableRow): number => {
    const va = value(a, s.key);
    const vb = value(b, s.key);
    if (va === undefined || vb === undefined) {
      if (va !== vb) return va === undefined ? 1 : -1;
    } else {
      const c = typeof va === 'string' ? va.localeCompare(vb as string) : va - (vb as number);
      if (c) return sign * c;
    }
    // Empates (y filas sin dato): por nombre, siempre de la A a la Z.
    return a.name.localeCompare(b.name);
  };
}
