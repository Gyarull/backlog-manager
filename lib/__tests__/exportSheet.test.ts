import { describe, expect, it } from 'vitest';
import batch from '../../fixtures/steam/GetItems-batch50.json';
import tagList from '../../fixtures/steam/IStoreService-GetTagList.json';
import { libraryRows, summarize, type ExportInput } from '../exportSheet';
import { parseItems, parseTagNames } from '../steam';
import { DEFAULT_TAXONOMY, type GameMeta, type LibraryEntry, type Tracking } from '../types';

const games: Record<number, GameMeta> = Object.fromEntries(parseItems(batch).map((g) => [g.appid, g]));
const ids = Object.keys(games).map(Number);
const [a, b, c] = ids as [number, number, number];
const library: Record<number, LibraryEntry> = Object.fromEntries(
  ids.map((id) => [id, { appid: id, minutes: 0, lastPlayed: 0, origin: 'propio' as const }]),
);
library[a] = { appid: a, minutes: 754, lastPlayed: 1_700_000_000, firstPlayed: 1_600_000_000, acquired: 1_500_000_000, origin: 'familia' };
library[999_999_999] = { appid: 999_999_999, minutes: 30, lastPlayed: 0, origin: 'otro', name: 'Juego retirado' };
const tracking: Record<number, Tracking> = {
  [a]: { estado: 'Jugado', roles: ['Con Amigos', 'Filler'], personalScore: 4, notas: 'Muy bueno\n& corto', updatedAt: 1_750_000_000_000 },
  [b]: { estado: 'Abandonado', roles: [], updatedAt: 1 },
  [c]: { estado: 'Estado viejo', roles: [], personalScore: 1, updatedAt: 1 },
};
const input: ExportInput = {
  library, games, tracking, taxonomy: DEFAULT_TAXONOMY, tagNames: parseTagNames(tagList),
  reviews: { fetchedAt: 0, steamid: 'x', byApp: { [a]: { up: true }, [b]: { up: false } } },
};

describe('exportSheet', () => {
  const rows = libraryRows(input);

  it('una fila por juego, ordenadas por nombre', () => {
    expect(rows).toHaveLength(ids.length + 1);
    const names = rows.map((r) => r.name);
    expect(names).toEqual([...names].sort((x, y) => x.localeCompare(y, undefined, { sensitivity: 'base', numeric: true })));
  });

  it('juego con todo el seguimiento', () => {
    const r = rows.find((x) => x.appid === a)!;
    expect(r).toMatchObject({
      name: games[a]!.name, estado: 'Jugado', roles: ['Con Amigos', 'Filler'], score: 4, review: true,
      notes: 'Muy bueno\n& corto', hours: 12.6, lastPlayed: 1_700_000_000_000, firstPlayed: 1_600_000_000_000,
      added: 1_500_000_000_000, origin: 'familia', updated: 1_750_000_000_000,
    });
    expect(r.tags.length).toBeGreaterThan(0);
    expect(r.tags.length).toBeLessThanOrEqual(5);
    // La valoración de Steam va aparte del puntaje personal.
    if (games[a]!.reviewCount) expect(r.steamPositive).toBe(games[a]!.percentPositive);
  });

  it('juego sin seguimiento ni datos de la tienda', () => {
    const r = rows.find((x) => x.appid === 999_999_999)!;
    expect(r).toMatchObject({ name: 'Juego retirado', estado: '', roles: [], notes: '', hours: 0.5, origin: 'otro', tags: [] });
    expect(r.score).toBeUndefined();
    expect(r.review).toBeUndefined();
    expect(r.deck).toBeUndefined();
  });

  it('resumen', () => {
    const s = summarize(rows, DEFAULT_TAXONOMY);
    expect(s.games).toBe(ids.length + 1);
    expect(s.scored).toBe(2);
    expect(s.avgScore).toBe(2.5);
    expect(s.reviewed).toBe(2);
    // Orden de la taxonomía; lo que ya no está en ella después; sin clasificar al final.
    expect(s.byEstado.map(([e]) => e)).toEqual(['Jugado', 'Abandonado', 'Estado viejo', '']);
    expect(s.byEstado.at(-1)![1]).toBe(ids.length + 1 - 3);
    expect(s.byRol).toEqual(DEFAULT_TAXONOMY.roles.map((r) => r.name).filter((n) => ['Con Amigos', 'Filler'].includes(n)).map((n) => [n, 1]));
  });
});
