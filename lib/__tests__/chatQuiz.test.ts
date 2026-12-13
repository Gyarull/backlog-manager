import { describe, expect, it } from 'vitest';
import batch from '../../fixtures/steam/GetItems-batch50.json';
import tagList from '../../fixtures/steam/IStoreService-GetTagList.json';
import { quizThemes, quizUnderstood } from '../chatQuiz';
import { parseItems, parseTagNames } from '../steam';
import type { GameMeta, LibraryEntry } from '../types';

const games: Record<number, GameMeta> = Object.fromEntries(parseItems(batch).map((g) => [g.appid, g]));
const library: Record<number, LibraryEntry> = Object.fromEntries(
  Object.keys(games).map((id) => [+id, { appid: +id, minutes: 0, lastPlayed: 0, origin: 'propio' as const }]),
);
const tagNames = parseTagNames(tagList);

describe('cuestionario "Ayudame a elegir"', () => {
  it('las respuestas arman el pedido', () => {
    expect(quizUnderstood({ time: 'corto', company: 'friends', vibe: 'relax', theme: { id: 1628, name: 'Metroidvania' } })).toEqual({
      plus: [{ kind: 'concept', id: 'relax' }, { kind: 'concept', id: 'friends' }, { kind: 'tag', id: 1628, name: 'Metroidvania' }],
      minus: [],
      time: 'corto',
    });
  });

  it('"me da igual" no agrega nada', () => {
    expect(quizUnderstood({})).toEqual({ plus: [], minus: [] });
  });

  it('los temas salen de tu biblioteca, sin las etiquetas generales', () => {
    const themes = quizThemes(library, games, tagNames);
    expect(themes.length).toBeGreaterThan(3);
    expect(themes.length).toBeLessThanOrEqual(8);
    expect(themes.map((x) => x.id)).not.toContain(492); // Indie
    for (const x of themes) expect(x.name).toBe(tagNames[x.id]);
  });
});
