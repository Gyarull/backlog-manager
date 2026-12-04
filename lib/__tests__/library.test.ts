import { describe, expect, it } from 'vitest';
import { acquiredAt, acquiredDate, buildLibrary, countByOrigin, displayName, neverOpened, onlyGames } from '../library';
import { mergeFamilyApps, parseFamilyApps, parseFamilyGroupId, parseProfileInput } from '../steam';
import type { GameMeta } from '../types';

const ME = '76561198000000001';
const OTHER = '76561198000000002';
const meta = (appid: number, type: number) => ({ appid, type }) as GameMeta;

describe('buildLibrary', () => {
  const lib = buildLibrary({
    steamid: ME,
    ownedIds: [10, 11],
    familyApps: [{ appid: 10, owners: [ME] }, { appid: 20, owners: [OTHER] }, { appid: 21, owners: [ME, OTHER] }],
    playtimes: [{ appid: 10, minutes: 120, lastPlayed: 5 }, { appid: 20, minutes: 30, lastPlayed: 6 }, { appid: 99, minutes: 15, lastPlayed: 7 }],
    prev: { 11: { appid: 11, minutes: 50, lastPlayed: 1, origin: 'propio' } },
  });

  it('clasifica propio / familia / otro', () => {
    expect(lib[10]!.origin).toBe('propio');
    expect(lib[11]!.origin).toBe('propio');
    expect(lib[20]!.origin).toBe('familia');
    expect(lib[21]!.origin).toBe('propio'); // el usuario figura entre los dueños
    expect(lib[99]!.origin).toBe('otro'); // horas sin licencia: demo, reembolso…
    expect(countByOrigin(lib)).toEqual({ propio: 3, familia: 1, otro: 1 });
  });

  it('toma las horas de Steam y conserva las anteriores si no vienen', () => {
    expect(lib[10]!.minutes).toBe(120);
    expect(lib[11]!.minutes).toBe(50);
    expect(lib[21]!.minutes).toBe(0);
  });

  it('las excluidas del préstamo no cuentan como familia, pero dan la fecha', () => {
    const l = buildLibrary({
      steamid: ME, ownedIds: [1], playtimes: [], prev: {},
      familyApps: [{ appid: 1, owners: [ME], acquired: 100, excluded: true }, { appid: 2, owners: [OTHER], excluded: true }],
    });
    expect(l[1]!.acquired).toBe(100);
    expect(l[2]).toBeUndefined();
  });

  it('sin grupo familiar todo lo licenciado es propio', () => {
    const l = buildLibrary({ steamid: ME, ownedIds: [1], familyApps: null, playtimes: [], prev: {} });
    expect(l[1]!.origin).toBe('propio');
  });
});

describe('fecha de adquisición', () => {
  const NOW = 1_800_000_000_000;
  const old = { appid: 1, minutes: 0, lastPlayed: 0, origin: 'propio' as const };

  it('primera sincronización: no marca firstSeen (no se sabe qué es nuevo)', () => {
    const l = buildLibrary({ steamid: ME, ownedIds: [1, 2], familyApps: null, playtimes: [], prev: {}, now: NOW });
    expect(l[1]!.firstSeen).toBeUndefined();
    expect(acquiredAt(l[2]!)).toBeUndefined();
  });

  it('lo que aparece después queda marcado y se conserva', () => {
    const l = buildLibrary({ steamid: ME, ownedIds: [1, 2], familyApps: null, playtimes: [], prev: { 1: old }, now: NOW });
    expect(l[1]!.firstSeen).toBeUndefined();
    expect(l[2]!.firstSeen).toBe(NOW);
    const again = buildLibrary({ steamid: ME, ownedIds: [1, 2], familyApps: null, playtimes: [], prev: l, now: NOW + 1000 });
    expect(again[2]!.firstSeen).toBe(NOW);
  });

  it('juego de varios dueños: la fecha de la familia solo es tope; manda la primera vez que lo jugaste', () => {
    const owners = [ME, OTHER];
    // Lo jugaste antes de la fecha de la familia (la compra de otro): fecha aproximada = primera vez jugado.
    expect(acquiredDate({ appid: 1, owners, acquired: 2000 }, ME, 1000)).toEqual({ acquired: 1000, guess: 'firstPlay' });
    // Lo jugaste después: la fecha de la familia sirve.
    expect(acquiredDate({ appid: 1, owners, acquired: 2000 }, ME, 3000)).toEqual({ acquired: 2000 });
    // Nunca lo jugaste: la de Steam igual, marcada (puede ser la de otro).
    expect(acquiredDate({ appid: 1, owners, acquired: 2000 }, ME)).toEqual({ acquired: 2000, guess: 'family' });
    // Un solo dueño, o de la familia: la fecha es la de Steam.
    expect(acquiredDate({ appid: 1, owners: [ME], acquired: 2000 }, ME, 1000)).toEqual({ acquired: 2000 });
    expect(acquiredDate({ appid: 1, owners: [OTHER], acquired: 2000 }, ME)).toEqual({ acquired: 2000 });
  });

  it('con datos de la familia manda lo que diga ahora, no lo guardado antes', () => {
    const prev = { 1: { appid: 1, minutes: 0, lastPlayed: 0, origin: 'propio' as const, acquired: 2000 } };
    const l = buildLibrary({ steamid: ME, ownedIds: [1], familyApps: [{ appid: 1, owners: [ME, OTHER], acquired: 2000 }], playtimes: [], prev, now: NOW });
    expect(l[1]).toMatchObject({ acquired: 2000, acquiredGuess: 'family' });
    const played = buildLibrary({ steamid: ME, ownedIds: [1], familyApps: [{ appid: 1, owners: [ME, OTHER], acquired: 2000 }],
      playtimes: [{ appid: 1, minutes: 60, lastPlayed: 1500, firstPlayed: 1000 }], prev, now: NOW });
    expect(played[1]).toMatchObject({ acquired: 1000, acquiredGuess: 'firstPlay' });
  });

  it('la fecha de Steam (familia) manda y se conserva si después no llega', () => {
    const l = buildLibrary({ steamid: ME, ownedIds: [1], familyApps: [{ appid: 1, owners: [ME], acquired: 1_700_000_000 }], playtimes: [], prev: { 1: old }, now: NOW });
    expect(l[1]!.acquired).toBe(1_700_000_000);
    expect(acquiredAt(l[1]!)).toBe(1_700_000_000_000);
    const again = buildLibrary({ steamid: ME, ownedIds: [1], familyApps: null, playtimes: [], prev: l, now: NOW });
    expect(again[1]!.acquired).toBe(1_700_000_000);
  });
});

describe('nombres de respaldo', () => {
  it('usa el nombre de la familia o de GetOwnedGames si la tienda no devuelve datos', () => {
    const lib = buildLibrary({
      steamid: ME, ownedIds: [1], familyApps: [{ appid: 2, owners: [OTHER], name: 'Juego Retirado' }],
      playtimes: [{ appid: 1, minutes: 5, lastPlayed: 0, name: 'Desde API' }], prev: {},
    });
    expect(displayName(lib[1]!)).toBe('Desde API');
    expect(displayName(lib[2]!)).toBe('Juego Retirado');
    expect(displayName(lib[2]!, { name: 'De la tienda' } as GameMeta)).toBe('De la tienda');
    expect(displayName({ appid: 3, minutes: 0, lastPlayed: 0, origin: 'propio' })).toBeNull();
  });
});

describe('neverOpened', () => {
  const g = (extra: Partial<GameMeta> = {}) => ({ appid: 1, name: 'Juego', ...extra }) as GameMeta;
  const e = (origin: 'propio' | 'familia' | 'otro', minutes: number) => ({ appid: 1, origin, minutes, lastPlayed: 0 });
  it('propio con 0 minutos sí; con horas, de la familia, gratis o sin datos no', () => {
    expect(neverOpened(e('propio', 0), g())).toBe(true);
    expect(neverOpened(e('propio', 30), g())).toBe(false);
    expect(neverOpened(e('familia', 0), g())).toBe(false);
    expect(neverOpened(e('propio', 0), g({ free: true }))).toBe(false);
    expect(neverOpened(e('propio', 0))).toBe(false);
  });
});

describe('onlyGames', () => {
  it('descarta DLC y música, conserva juegos y apps sin metadatos', () => {
    const lib = buildLibrary({ steamid: ME, ownedIds: [1, 2, 3, 4], familyApps: null, playtimes: [], prev: {} });
    const res = onlyGames(lib, { 1: meta(1, 0), 2: meta(2, 4), 3: meta(3, 11) });
    expect(Object.keys(res).map(Number)).toEqual([1, 4]);
  });
});

describe('parsers de familia y perfil', () => {
  it('grupo familiar', () => {
    expect(parseFamilyGroupId({ response: { family_groupid: '123' } })).toBe('123');
    expect(parseFamilyGroupId({ response: { is_not_member_of_any_group: true } })).toBeNull();
    expect(parseFamilyApps({ response: { apps: [{ appid: 5, owner_steamids: [ME] }] } })).toEqual([{ appid: 5, owners: [ME] }]);
    expect(parseFamilyApps({ response: { apps: [{ appid: 6, owner_steamids: [ME], rt_time_acquired: 1700000000 }] } }))
      .toEqual([{ appid: 6, owners: [ME], acquired: 1700000000 }]);
    expect(mergeFamilyApps([{ appid: 1, owners: [ME] }], [{ appid: 1, owners: [ME], acquired: 5 }, { appid: 2, owners: [ME], acquired: 6 }]))
      .toEqual([{ appid: 1, owners: [ME] }, { appid: 2, owners: [ME], acquired: 6, excluded: true }]);
  });

  it('perfil: SteamID64, URLs y vanity', () => {
    expect(parseProfileInput(ME)).toEqual({ steamid: ME });
    expect(parseProfileInput(`https://steamcommunity.com/profiles/${ME}/`)).toEqual({ steamid: ME });
    expect(parseProfileInput('https://steamcommunity.com/id/gaben/')).toEqual({ vanity: 'gaben' });
    expect(parseProfileInput('gaben')).toEqual({ vanity: 'gaben' });
    expect(parseProfileInput('  ')).toBeNull();
  });
});
