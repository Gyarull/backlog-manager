import { describe, expect, it } from 'vitest';
import items from '../../fixtures/steam/IStoreBrowseService-GetItems.json';
import tagList from '../../fixtures/steam/IStoreService-GetTagList.json';
import { parseItems, parseOwnedAppIds, parsePlaytimes, parseTagNames, parseWebApiToken, steamIdFromToken } from '../steam';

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

  it('parseWebApiToken lee el token del JSON viejo o del HTML de la tienda', () => {
    const tok = 'eyJhbGciOiJFZERTQSJ9.eyJzdWIiOiI3NjU2MTE5ODAwMDAwMDAwMCJ9.c2ln-_x';
    expect(parseWebApiToken(JSON.stringify({ logged_in: true, steamid: '76561198000000000', token: tok }))).toBe(tok);
    expect(parseWebApiToken(JSON.stringify({ logged_in: false }))).toBeNull();
    expect(parseWebApiToken(JSON.stringify({ success: 1, data: { webapi_token: tok } }))).toBe(tok);
    expect(parseWebApiToken(`<div id="application_config" data-loyalty_webapi_token="&quot;${tok}&quot;"></div>`)).toBe(tok);
    expect(parseWebApiToken(`<div data-store_user_config="{&quot;webapi_token&quot;:&quot;${tok}&quot;}">`)).toBe(tok);
    expect(parseWebApiToken(`<script>var c = {"webapi_token": "${tok}"};</script>`)).toBe(tok);
    // Sin sesión: la página no trae token, o trae uno vacío.
    expect(parseWebApiToken('<html><body>Historial de puntos</body></html>')).toBeNull();
    expect(parseWebApiToken('<div data-loyalty_webapi_token="&quot;&quot;"></div>')).toBeNull();
    expect(parseWebApiToken(JSON.stringify({ success: 1, data: {} }))).toBeNull();
  });
});
