// Similitud por tags: coseno sobre pesos de tags ponderados por IDF,
// para que tags ubicuos ("Indie", "Un jugador") no dominen.
import { APP_TYPE, type GameMeta, type LibraryEntry } from './types';

export type Vector = Map<number, number>;

/**
 * Un tag cuenta solo si tiene al menos esta fracción de los votos del tag principal del juego.
 * Los tags de la tienda los vota la comunidad: así uno puesto por pocos (o en broma) no suma.
 */
export const MIN_TAG_SHARE = 0.1;

/** Tags con votos suficientes (ver MIN_TAG_SHARE). */
export function strongTags(tags: Record<number, number>): [number, number][] {
  const entries = Object.entries(tags).map(([t, w]) => [+t, w] as [number, number]);
  const max = Math.max(0, ...entries.map(([, w]) => w));
  return entries.filter(([, w]) => w > 0 && w >= max * MIN_TAG_SHARE);
}

/**
 * +18: contenido sexual explícito según la clasificación oficial de la tienda (descriptores 3: solo adultos,
 * 4: desnudez o sexo frecuente). El descriptor 1 ("algo de desnudez") no alcanza: lo tienen Cyberpunk 2077,
 * Baldur's Gate 3 o The Witcher 3. Los tags (p.ej. "Hentai") no se usan: los pone la comunidad y hay muchos
 * falsos positivos (Muse Dash, MiSide…).
 */
export const isAdult = (g: Pick<GameMeta, 'descriptors'>) => !!g.descriptors?.some((d) => d === 3 || d === 4);

/** Requiere casco VR según la tienda (los de VR opcional no). */
export const isVrOnly = (g: Pick<GameMeta, 'vrOnly'>) => g.vrOnly === true;

/**
 * Juegos de la biblioteca que pueden recomendarse: propios o de la familia, que sean juegos (no DLC ni música)
 * y que no sean gratis sin jugar (licencias que Steam suma solas, p.ej. free-to-play o promociones).
 * Con pending: solo los que siguen "por jugar" según su estado (ver pendingSet; sin clasificar cuenta como por jugar).
 */
export function recommendable(
  library: Record<number, LibraryEntry>, games: Record<number, GameMeta>, pending?: (appid: number) => boolean,
): GameMeta[] {
  const out: GameMeta[] = [];
  for (const e of Object.values(library)) {
    if (e.origin === 'otro') continue;
    const g = games[e.appid];
    if (!g || g.type !== APP_TYPE.game) continue;
    if (g.free && !e.minutes) continue;
    if (pending && !pending(e.appid)) continue;
    out.push(g);
  }
  return out;
}

/** IDF por tag calculado sobre un corpus (normalmente la biblioteca propia). */
export function buildIdf(corpus: GameMeta[]): Map<number, number> {
  const df = new Map<number, number>();
  for (const g of corpus) for (const [t] of strongTags(g.tags)) df.set(t, (df.get(t) ?? 0) + 1);
  const n = corpus.length;
  const idf = new Map<number, number>();
  for (const [t, d] of df) idf.set(t, Math.log((n + 1) / (d + 1)) + 1);
  return idf;
}

/** Vector normalizado: peso relativo dentro del juego × IDF. */
export function toVector(game: GameMeta, idf: Map<number, number>): Vector {
  const entries = strongTags(game.tags);
  const max = Math.max(1, ...entries.map(([, w]) => w));
  const v: Vector = new Map();
  // Tags desconocidos para el corpus pesan como los más raros.
  const maxIdf = Math.max(1, ...idf.values());
  for (const [t, w] of entries) v.set(t, (w / max) * (idf.get(t) ?? maxIdf));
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
