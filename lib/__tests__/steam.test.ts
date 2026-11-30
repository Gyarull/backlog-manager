import { describe, expect, it } from 'vitest';
import items from '../../fixtures/steam/IStoreBrowseService-GetItems.json';
import tagList from '../../fixtures/steam/IStoreService-GetTagList.json';
import { parseItems, parseOwnedAppIds, parsePlaytimes, parseTagNames, steamIdFromToken } from '../steam';

describe('parsers de Steam', () => {
  it('GetItems -> GameMeta con tags, reseñas y Deck', () => {
    const hades = parseItems(items, 1)[0]!;
    expect(hades).toMatchObject({ appid: 1145360, name: 'Hades', deck: 3, fetchedAt: 1 });
    expect(Object.keys(hades.tags)).toHaveLength(20);
    expect(hades.reviewCount).toBeGreaterThan(100_000);
    expect(hades.percentPositive).toBeGreaterThan(90);
  });

  it('GetTagList -> id a nombre', () => {
    const names = parseTagNames(tagList);
    expect(Object.keys(names).length).toBeGreaterThan(400);
    expect(names[19]).toBe('Acción');
  });

  it('userdata y playtimes toleran respuestas vacías', () => {
    expect(parseOwnedAppIds({ rgOwnedApps: [1, 2] })).toEqual([1, 2]);
    expect(parseOwnedAppIds({})).toEqual([]);
    expect(parsePlaytimes({ response: { games: [{ appid: 5, playtime_forever: 90, last_playtime: 10 }] } }))
      .toEqual([{ appid: 5, minutes: 90, lastPlayed: 10 }]);
    expect(parsePlaytimes({ response: {} })).toEqual([]);
  });

  it('steamIdFromToken lee el sub del JWT', () => {
    const payload = btoa(JSON.stringify({ sub: '76561198000000000' })).replace(/=+$/, '');
    expect(steamIdFromToken(`x.${payload}.y`)).toBe('76561198000000000');
    expect(steamIdFromToken('basura')).toBeNull();
  });
});
