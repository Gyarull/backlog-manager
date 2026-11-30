import { describe, expect, it } from 'vitest';
import batch from '../../fixtures/steam/GetItems-batch50.json';
import { parseItems } from '../steam';
import { buildIdf, cosine, findSimilar, toVector } from '../similarity';
import type { GameMeta } from '../types';

const corpus = parseItems(batch);
const byId = (id: number) => corpus.find((g) => g.appid === id)!;
const game = (appid: number, tags: Record<number, number>): GameMeta =>
  ({ appid, name: `g${appid}`, type: 0, tags, reviewCount: 0, percentPositive: 0, reviewLabel: '', deck: 0, fetchedAt: 0 });

describe('similitud por tags', () => {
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
});
