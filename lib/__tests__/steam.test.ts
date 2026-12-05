import { describe, expect, it } from 'vitest';
import items from '../../fixtures/steam/IStoreBrowseService-GetItems.json';
import tagList from '../../fixtures/steam/IStoreService-GetTagList.json';
import { headerUrl, iconUrl, parseItems, parseOwnedAppIds, parsePlaytimes, parseTagNames, parseLoginCookie, parseProfileXml, parseWebApiToken, steamIdFromToken } from '../steam';

describe('parsers de Steam', () => {
  it('GetItems -> GameMeta con tags, reseñas y Deck', () => {
    const hades = parseItems(items, 1)[0]!;
    expect(hades).toMatchObject({ appid: 1145360, name: 'Hades', deck: 3, fetchedAt: 1 });
    expect(Object.keys(hades.tags)).toHaveLength(20);
    expect(hades.reviewCount).toBeGreaterThan(100_000);
    expect(hades.percentPositive).toBeGreaterThan(90);
    expect(hades).toMatchObject({ descriptors: [], free: false });
    expect(parseItems({ response: { store_items: [{ success: 1, appid: 9, content_descriptorids: [1, 2, 5], is_free: true }] } })[0])
      .toMatchObject({ descriptors: [1, 2, 5], free: true });
  });

  it('GetItems -> ícono (assets.community_icon) y URLs de imágenes', () => {
    const [con, sin] = parseItems({ response: { store_items: [
      { success: 1, appid: 374320, assets: { community_icon: '7abe1a33' } },
      { success: 1, appid: 9 },
    ] } });
    expect(con!.icon).toBe('7abe1a33');
    expect(sin!.icon).toBe('');
    expect(iconUrl(374320, '7abe1a33')).toBe('https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/374320/7abe1a33.jpg');
    expect(headerUrl(374320)).toBe('https://cdn.cloudflare.steamstatic.com/steam/apps/374320/header.jpg');
  });

  it('GetItems -> vrOnly solo si requiere casco (VR opcional no cuenta)', () => {
    const [alyx, nms, plano] = parseItems({ response: { store_items: [
      { success: 1, appid: 546560, platforms: { vr_support: { vrhmd: true, vrhmd_only: true } } },
      { success: 1, appid: 275850, platforms: { vr_support: { vrhmd: true, show_optional_vr_mode_notice: true } } },
      { success: 1, appid: 9, platforms: { vr_support: {} } },
    ] } });
    expect(alyx!.vrOnly).toBe(true);
    expect(nms!.vrOnly).toBe(false);
    expect(plano!.vrOnly).toBe(false);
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

  it('parseLoginCookie saca la sesión de steamLoginSecure', () => {
    const sid = '76561198000000000';
    const jwt = (claims: object) => `eyJhbGciOiJFZERTQSJ9.${btoa(JSON.stringify(claims)).replace(/=+$/, '')}.c2ln-_x`;
    const tok = jwt({ sub: sid, aud: ['web:store'], exp: 2_000_000_000 });
    const now = 1_800_000_000_000;
    expect(parseLoginCookie(`${sid}%7C%7C${tok}`, now)).toEqual({ steamid: sid, token: tok });
    expect(parseLoginCookie(`${sid}||${tok}`, now)).toEqual({ steamid: sid, token: tok });
    expect(parseLoginCookie(`76561198000000001%7C%7C${tok}`, now)).toBeNull(); // otra cuenta
    expect(parseLoginCookie(`${sid}%7C%7C${jwt({ sub: sid, exp: 1_700_000_000 })}`, now)).toBeNull(); // vencida
    expect(parseLoginCookie('basura', now)).toBeNull();
    expect(parseLoginCookie('%E0%A4%A', now)).toBeNull();
  });

  it('parseProfileXml lee nombre y avatar del perfil público', () => {
    const xml = `<?xml version="1.0"?><profile>
	<steamID64>76561198000000000</steamID64>
	<steamID><![CDATA[Livier & co]]></steamID>
	<privacyState>private</privacyState>
	<avatarMedium><![CDATA[https://avatars.akamai.steamstatic.com/abc_medium.jpg]]></avatarMedium>
</profile>`;
    expect(parseProfileXml(xml)).toEqual({ name: 'Livier & co', avatar: 'https://avatars.akamai.steamstatic.com/abc_medium.jpg' });
    expect(parseProfileXml('<profile><steamID>Sin avatar</steamID></profile>')).toEqual({ name: 'Sin avatar', avatar: '' });
    expect(parseProfileXml('<response><error><![CDATA[The specified profile could not be found.]]></error></response>')).toBeNull();
    expect(parseProfileXml('<!DOCTYPE html><html></html>')).toBeNull();
  });

  it('parseWebApiToken lee la respuesta JSON vieja de la tienda', () => {
    const tok = 'eyJhbGciOiJFZERTQSJ9.eyJzdWIiOiI3NjU2MTE5ODAwMDAwMDAwMCJ9.c2ln-_x';
    expect(parseWebApiToken(JSON.stringify({ success: 1, data: { webapi_token: tok } }))).toBe(tok);
    expect(parseWebApiToken(JSON.stringify({ success: 1, data: {} }))).toBeNull();
    expect(parseWebApiToken('<!DOCTYPE html><html>Historial de puntos</html>')).toBeNull();
  });
});
