// Similitud por tags: coseno sobre pesos de tags ponderados por IDF,
// para que tags ubicuos ("Indie", "Un jugador") no dominen.
import type { GameMeta } from './types';

export type Vector = Map<number, number>;

/** IDF por tag calculado sobre un corpus (normalmente la biblioteca propia). */
export function buildIdf(corpus: GameMeta[]): Map<number, number> {
  const df = new Map<number, number>();
  for (const g of corpus) for (const t of Object.keys(g.tags)) df.set(+t, (df.get(+t) ?? 0) + 1);
  const n = corpus.length;
  const idf = new Map<number, number>();
  for (const [t, d] of df) idf.set(t, Math.log((n + 1) / (d + 1)) + 1);
  return idf;
}

/** Vector normalizado: peso relativo dentro del juego × IDF. */
export function toVector(game: GameMeta, idf: Map<number, number>): Vector {
  const entries = Object.entries(game.tags);
  const max = Math.max(1, ...entries.map(([, w]) => w));
  const v: Vector = new Map();
  // Tags desconocidos para el corpus pesan como los más raros.
  const maxIdf = Math.max(1, ...idf.values());
  for (const [t, w] of entries) v.set(+t, (w / max) * (idf.get(+t) ?? maxIdf));
  const norm = Math.hypot(...v.values()) || 1;
  for (const [t, x] of v) v.set(t, x / norm);
  return v;
}

export function cosine(a: Vector, b: Vector): number {
  let s = 0;
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  for (const [t, x] of small) s += x * (big.get(t) ?? 0);
  return s;
}

export interface Match { game: GameMeta; score: number; sharedTagIds: number[] }

/** Top N juegos del corpus más parecidos a target (excluye al propio target). */
export function findSimilar(target: GameMeta, corpus: GameMeta[], n = 5, idf = buildIdf(corpus)): Match[] {
  const tv = toVector(target, idf);
  return corpus
    .filter((g) => g.appid !== target.appid && Object.keys(g.tags).length)
    .map((g) => {
      const gv = toVector(g, idf);
      const shared = [...tv.keys()].filter((t) => gv.has(t)).sort((x, y) => tv.get(y)! * gv.get(y)! - tv.get(x)! * gv.get(x)!);
      return { game: g, score: cosine(tv, gv), sharedTagIds: shared.slice(0, 4) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, n);
}
