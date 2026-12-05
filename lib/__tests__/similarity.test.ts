import { describe, expect, it } from 'vitest';
import batch from '../../fixtures/steam/GetItems-batch50.json';
import { parseItems } from '../steam';
import { buildIdf, cosine, findSimilar, isAdult, isVrOnly, recommendable, strongTags, toVector } from '../similarity';
import type { GameMeta } from '../types';

const corpus = parseItems(batch);
const byId = (id: number) => corpus.find((g) => g.appid === id)!;
const game = (appid: number, tags: Record<number, number>): GameMeta =>
  ({ appid, name: `g${appid}`, type: 0, tags, reviewCount: 0, percentPositive: 0, reviewLabel: '', deck: 0, fetchedAt: 0 });

describe('similitud por tags', () => {
  it('isVrOnly: solo con vrOnly true (metadatos viejos sin el dato no cuentan)', () => {
    expect(isVrOnly({ vrOnly: true })).toBe(true);
    expect(isVrOnly({ vrOnly: false })).toBe(false);
    expect(isVrOnly({})).toBe(false);
  });

  it('vectores normalizados: coseno consigo mismo = 1', () => {
    const idf = buildIdf(corpus);
    const v = toVector(byId(1145360), idf);
    expect(cosine(v, v)).toBeCloseTo(1, 6);
  });

  it('sin tags en común = 0', () => {
    const idf = buildIdf([game(1, { 1: 10 }), game(2, { 2: 10 })]);
    expect(cosine(toVector(game(1, { 1: 10 }), idf), toVector(game(2, { 2: 10 }), idf))).toBe(0);
  });

  it('IDF: un tag ubicuo pesa menos que uno raro', () => {
    const c = [game(1, { 1: 10, 2: 10 }), game(2, { 1: 10 }), game(3, { 1: 10 })];
    const idf = buildIdf(c);
    expect(idf.get(2)!).toBeGreaterThan(idf.get(1)!);
  });

  it('excluye al propio juego y ordena por puntaje', () => {
    const res = findSimilar(byId(1145360), corpus, 5);
    expect(res).toHaveLength(5);
    expect(res.map((m) => m.game.appid)).not.toContain(1145360);
    for (let i = 1; i < res.length; i++) expect(res[i - 1]!.score).toBeGreaterThanOrEqual(res[i]!.score);
    expect(res[0]!.sharedTagIds.length).toBeGreaterThan(0);
  });

  it('Hades se parece más a Dead Cells (roguelike) que a Stardew Valley (granja)', () => {
    const res = findSimilar(byId(1145360), corpus, corpus.length);
    const rank = (id: number) => res.findIndex((m) => m.game.appid === id);
    expect(rank(588650)).toBeGreaterThanOrEqual(0);
    expect(rank(588650)).toBeLessThan(rank(413150));
  });

  it('un tag con pocos votos no cuenta (p.ej. un "Souls-like" puesto en broma)', () => {
    expect(strongTags({ 1: 1000, 2: 99, 3: 100 }).map(([t]) => t)).toEqual([1, 3]);
    const SOULS = 100, DIFICIL = 101, ACCION = 102, SIMULACION = 200, VIDA = 201, CASUAL = 202;
    const darkSouls = game(1, { [SOULS]: 1100, [DIFICIL]: 900, [ACCION]: 700 });
    const sims = game(2, { [SIMULACION]: 900, [VIDA]: 800, [CASUAL]: 600, [SOULS]: 40 });
    const otroSouls = game(3, { [SOULS]: 800, [ACCION]: 500 });
    const res = findSimilar(darkSouls, [sims, otroSouls], 2);
    expect(res[0]!.game.appid).toBe(3);
    expect(res.find((m) => m.game.appid === 2)!.score).toBe(0);
  });
});

describe('qué se puede recomendar', () => {
  const meta = (appid: number, extra: Partial<GameMeta> = {}) => ({ ...game(appid, { 1: 10 }), ...extra });
  it('solo juegos propios o de la familia, sin DLC ni gratis sin jugar', () => {
    const library = {
      1: { appid: 1, origin: 'propio' as const, minutes: 0, lastPlayed: 0 },
      2: { appid: 2, origin: 'familia' as const, minutes: 0, lastPlayed: 0 },
      3: { appid: 3, origin: 'otro' as const, minutes: 50, lastPlayed: 0 },
      4: { appid: 4, origin: 'propio' as const, minutes: 0, lastPlayed: 0 },
      5: { appid: 5, origin: 'propio' as const, minutes: 0, lastPlayed: 0 },
      6: { appid: 6, origin: 'propio' as const, minutes: 30, lastPlayed: 0 },
      7: { appid: 7, origin: 'propio' as const, minutes: 0, lastPlayed: 0 },
    };
    const games = { 1: meta(1), 2: meta(2), 3: meta(3), 4: meta(4, { type: 4 }), 5: meta(5, { free: true }), 6: meta(6, { free: true }) };
    expect(recommendable(library, games).map((g) => g.appid)).toEqual([1, 2, 6]);
    // Con estados: solo los que siguen "por jugar"
    expect(recommendable(library, games, (id) => id !== 2).map((g) => g.appid)).toEqual([1, 6]);
  });
  it('+18: solo contenido sexual (descriptores 3 y 4)', () => {
    expect(isAdult({ descriptors: [3] })).toBe(true);
    expect(isAdult({ descriptors: [1, 4] })).toBe(true);
    expect(isAdult({ descriptors: [1, 2, 5] })).toBe(false); // p.ej. Cyberpunk 2077
    expect(isAdult({})).toBe(false);
  });
});
