import { describe, expect, it } from 'vitest';
import batch from '../../fixtures/steam/GetItems-batch50.json';
import tagList from '../../fixtures/steam/IStoreService-GetTagList.json';
import { parseItems, parseTagNames } from '../steam';
import { candidates, DEFAULT_MOODS, moodMatch, pickVaried, wilson, type MoodContext } from '../mood';
import type { GameMeta, LibraryEntry } from '../types';

const games: Record<number, GameMeta> = Object.fromEntries(parseItems(batch).map((g) => [g.appid, g]));
const library: Record<number, LibraryEntry> = Object.fromEntries(
  Object.keys(games).map((id) => [+id, { appid: +id, minutes: 0, lastPlayed: 0, origin: 'propio' as const }]),
);
const mood = (id: string) => DEFAULT_MOODS.find((m) => m.id === id)!;
const ctx = (over: Partial<MoodContext> = {}): MoodContext => ({
  library, games, tracking: {}, tagNames: parseTagNames(tagList), pending: new Set(['', 'Backlog', 'En curso', 'Pausado']),
  snoozed: {}, blocked: new Set(), liked: new Set(), now: Date.now(), ...over,
});
const hasTag = (appid: number, tagid: number) => !!games[appid]?.tags[tagid];
const SOULSLIKE = 29482;

describe('mood', () => {
  it('Wilson: más reseñas con el mismo % puntúa más', () => {
    expect(wilson(95, 200_000)).toBeGreaterThan(wilson(95, 20));
    expect(wilson(0, 0)).toBe(0.5);
  });

  it('Relajado no sugiere soulslikes; Desafío sí los prioriza', () => {
    const relax = candidates(ctx(), { mood: mood('relajado'), time: 'sesion' });
    expect(relax.length).toBeGreaterThan(0);
    expect(relax.slice(0, 5).some((p) => hasTag(p.appid, SOULSLIKE))).toBe(false);
    const hard = candidates(ctx(), { mood: mood('desafio'), time: 'sesion' });
    expect(hard.slice(0, 5).some((p) => hasTag(p.appid, SOULSLIKE))).toBe(true);
  });

  it('moodMatch: Stardew es más Relajado que Dark Souls III', () => {
    expect(moodMatch(games[413150]!, mood('relajado')).score).toBeGreaterThan(moodMatch(games[374320]!, mood('relajado')).score);
  });

  it('respeta estados no pendientes, ocultos, descartados y familia', () => {
    const all = candidates(ctx(), { mood: mood('sorpresa'), time: 'sesion' });
    const [a, b, c] = all.map((p) => p.appid);
    const res = candidates(
      ctx({
        tracking: { [a!]: { estado: 'Jugado', roles: [], updatedAt: 0 } },
        snoozed: { [b!]: Date.now() + 1e6 },
        blocked: new Set([c!]),
      }),
      { mood: mood('sorpresa'), time: 'sesion' },
    ).map((p) => p.appid);
    expect(res).not.toContain(a);
    expect(res).not.toContain(b);
    expect(res).not.toContain(c);
    const fam = { ...library, [a!]: { ...library[a!]!, origin: 'familia' as const } };
    expect(candidates(ctx({ library: fam }), { mood: mood('sorpresa'), time: 'sesion', includeFamily: false }).map((p) => p.appid)).not.toContain(a);
  });

  it('"No tengo VR" saltea los juegos que solo se juegan con casco', () => {
    const [top] = candidates(ctx(), { mood: mood('sorpresa'), time: 'sesion' });
    const vr = { ...games, [top!.appid]: { ...games[top!.appid]!, vrOnly: true } };
    expect(candidates(ctx({ games: vr }), { mood: mood('sorpresa'), time: 'sesion' }).map((p) => p.appid)).toContain(top!.appid);
    expect(candidates(ctx({ games: vr }), { mood: mood('sorpresa'), time: 'sesion', hideVr: true }).map((p) => p.appid)).not.toContain(top!.appid);
  });

  it('cada sugerencia trae explicación', () => {
    const [p] = candidates(ctx(), { mood: mood('historia'), time: 'largo' });
    expect(p!.reasons.length).toBeGreaterThan(0);
    expect(p!.reasons[0]).toMatchObject({ kind: 'moodTags', mood: 'historia' });
  });

  it('pickVaried: 3 distintos del top, determinista con rand fijo', () => {
    const list = candidates(ctx(), { mood: mood('sorpresa'), time: 'sesion' });
    const picks = pickVaried(list, 3, 10, () => 0);
    expect(new Set(picks.map((p) => p.appid)).size).toBe(3);
    expect(picks[0]!.appid).toBe(list[0]!.appid);
  });
});
