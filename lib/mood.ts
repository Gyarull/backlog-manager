// "¿Qué juego hoy?": puntaje por mood + tiempo sobre la biblioteca propia. Lógica pura.
import { buildIdf, cosine, toVector, type Vector } from './similarity';
import { estadoKind } from './taxonomy';
import type { GameMeta, LibraryEntry, Tracking } from './types';

export type TimeSlot = 'corto' | 'sesion' | 'largo';

/** Moods fijos (nombre en el diccionario: mood.<id>), 'chat' (pedido por escrito) y 'custom:<id>' (guardados por el usuario). */
export type MoodId = string;

/** El nombre visible sale del diccionario (mood.<id>), salvo los moods propios, que traen `label`. */
export interface Mood {
  id: MoodId;
  emoji: string;
  label?: string;
  /** tagid -> peso. Vacío = "Sorprendeme". */
  plus: Record<number, number>;
  minus: Record<number, number>;
}

// Tag IDs verificados contra IStoreService/GetTagList (fixture).
/** Mood guardado por el usuario (p.ej. desde el chat): id 'custom:<x>' y nombre propio. */
export type CustomMood = Mood & { label: string };

export const DEFAULT_MOODS: Mood[] = [
  { id: 'relajado', emoji: '🌿',
    plus: { 1654: 3, 97376: 3, 597: 2, 87918: 2, 10235: 2, 1664: 1, 3834: 1, 3810: 1 },
    minus: { 4026: 2, 29482: 2, 1667: 2, 3978: 2, 1734: 1, 1775: 1, 3878: 1 } },
  { id: 'historia', emoji: '📖',
    plus: { 1742: 3, 6426: 2, 6971: 2, 3799: 1, 4166: 1, 122: 1, 1698: 1 },
    minus: { 3878: 2, 128: 1, 1775: 1, 1773: 1 } },
  { id: 'adrenalina', emoji: '⚡',
    plus: { 1734: 3, 19: 2, 1774: 2, 1646: 2, 42804: 2, 1743: 1, 699: 1, 4036: 1 },
    minus: { 1654: 2, 97376: 2, 1741: 1, 3799: 1 } },
  { id: 'desafio', emoji: '💀',
    plus: { 4026: 3, 29482: 3, 3877: 2, 1716: 2, 3959: 1, 1628: 1 },
    minus: { 597: 2, 1654: 1 } },
  { id: 'pensar', emoji: '🧠',
    plus: { 9: 3, 1741: 2, 1708: 2, 1664: 2, 6129: 2, 12472: 2, 4328: 1, 220585: 1, 8945: 1, 1666: 1 },
    minus: { 1734: 2, 1774: 1 } },
  { id: 'amigos', emoji: '🎮',
    plus: { 1685: 3, 3843: 3, 3859: 2, 1775: 1 },
    minus: { 4182: 2 } },
  { id: 'sorpresa', emoji: '🎲', plus: {}, minus: {} },
];

const SHORT_TAGS = [1716, 3959, 42804, 1773, 597, 4234, 1666, 791774];
const LONG_TAGS = [1742, 1695, 122, 4166, 6426, 3810, 12472, 220585];

export const WEIGHTS = { mood: 0.4, afinidad: 0.25, calidad: 0.15, tiempo: 0.1, empujon: 0.1 };

export interface MoodContext {
  library: Record<number, LibraryEntry>;
  games: Record<number, GameMeta>;
  tracking: Record<number, Tracking>;
  tagNames: Record<number, string>;
  /** Estados "por jugar" (incluye ''). */
  pending: Set<string>;
  /** appid -> epoch ms hasta cuando está oculto. */
  snoozed: Record<number, number>;
  /** appids descartados para este mood. */
  blocked: Set<number>;
  /** appids elegidos antes con este mood (suben un poco). */
  liked: Set<number>;
  /** appid -> epoch ms de la última vez que salió en una carta (lo visto hace poco baja un poco). */
  shown?: Record<number, number>;
  now: number;
}

export interface MoodQuery {
  mood: Mood;
  time: TimeSlot;
  rol?: string;
  deckOnly?: boolean;
  includeFamily?: boolean;
  /** "No tengo VR": saltea los juegos que solo se juegan con casco. */
  hideVr?: boolean;
  exclude?: Set<number>;
}

/** Por qué se sugiere un juego. La interfaz arma el texto en su idioma. */
export type Reason =
  | { kind: 'moodTags'; mood: MoodId; tags: string[] }
  | { kind: 'reviews'; percent: number; count: number }
  | { kind: 'likeYourFavorites' }
  | { kind: 'shortSession' }
  | { kind: 'longSession' }
  | { kind: 'inState'; estado: string }
  | { kind: 'neverStarted' };

export interface Pick {
  appid: number;
  name: string;
  score: number;
  reasons: Reason[];
  estado: string;
  minutes: number;
}

/** Peso relativo (0..1) de un tag dentro del juego. */
function rel(game: GameMeta, tagid: number): number {
  const w = game.tags[tagid];
  if (!w) return 0;
  return w / Math.max(1, ...Object.values(game.tags));
}

export function moodMatch(game: GameMeta, mood: Mood): { score: number; hits: number[] } {
  const plus = Object.entries(mood.plus);
  if (!plus.length) return { score: 0.5, hits: [] };
  let pos = 0;
  const hits: [number, number][] = [];
  for (const [t, w] of plus) {
    const r = rel(game, +t);
    if (r) { pos += w * r; hits.push([+t, w * r]); }
  }
  let neg = 0;
  for (const [t, w] of Object.entries(mood.minus)) neg += w * rel(game, +t);
  const score = (1 - Math.exp(-pos / 2.5)) * (1 - 0.8 * Math.min(1, neg / 2));
  return { score, hits: hits.sort((a, b) => b[1] - a[1]).map(([t]) => t) };
}

/** Límite inferior de Wilson (95%): calidad ponderada por cantidad de reseñas. */
export function wilson(percentPositive: number, n: number): number {
  if (!n) return 0.5;
  const p = percentPositive / 100, z = 1.96;
  return (p + (z * z) / (2 * n) - z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / (1 + (z * z) / n);
}

export function timeFit(game: GameMeta, time: TimeSlot): number {
  const short = Math.min(1, SHORT_TAGS.reduce((s, t) => s + rel(game, t), 0));
  const long = Math.min(1, LONG_TAGS.reduce((s, t) => s + rel(game, t), 0));
  if (time === 'corto') return clamp(0.5 + 0.5 * short - 0.4 * long);
  if (time === 'largo') return clamp(0.5 + 0.5 * long - 0.2 * short);
  return 0.7;
}

/** Perfil de gustos: tags de lo jugado, ponderado por log(horas); Abandonado resta. */
export function tasteProfile(ctx: MoodContext, idf: Map<number, number>): Vector {
  const acc: Vector = new Map();
  for (const e of Object.values(ctx.library)) {
    const g = ctx.games[e.appid];
    if (!g || e.origin === 'otro' || e.minutes < 30) continue;
    const sign = estadoKind(ctx.tracking[e.appid]?.estado ?? '') === 'dropped' ? -0.5 : 1;
    const w = Math.log1p(e.minutes / 60) * sign;
    for (const [t, x] of toVector(g, idf)) acc.set(t, (acc.get(t) ?? 0) + x * w);
  }
  for (const [t, x] of acc) if (x <= 0) acc.delete(t);
  const norm = Math.hypot(...acc.values()) || 1;
  for (const [t, x] of acc) acc.set(t, x / norm);
  return acc;
}

function nudge(estado: string, entry: LibraryEntry, now: number): number {
  const kind = estadoKind(estado);
  if (kind === 'inProgress') return 1;
  if (kind === 'paused') return 0.7;
  const idleDays = entry.lastPlayed ? (now / 1000 - entry.lastPlayed) / 86400 : Infinity;
  return entry.minutes === 0 || idleDays > 365 ? 0.45 : 0.3;
}

export function candidates(ctx: MoodContext, q: MoodQuery): Pick[] {
  const corpus = Object.values(ctx.library).map((e) => ctx.games[e.appid]).filter((g): g is GameMeta => !!g);
  const idf = buildIdf(corpus);
  const profile = tasteProfile(ctx, idf);
  const out: Pick[] = [];

  for (const e of Object.values(ctx.library)) {
    const g = ctx.games[e.appid];
    const t = ctx.tracking[e.appid];
    const estado = t?.estado ?? '';
    if (!g || g.type !== 0 || !Object.keys(g.tags).length) continue;
    if (e.origin === 'otro' || (e.origin === 'familia' && q.includeFamily === false)) continue;
    if (!ctx.pending.has(estado)) continue;
    if ((ctx.snoozed[e.appid] ?? 0) > ctx.now || ctx.blocked.has(e.appid) || q.exclude?.has(e.appid)) continue;
    if (q.rol && !(t?.roles ?? []).includes(q.rol)) continue;
    if (q.deckOnly && g.deck < 2) continue;
    if (q.hideVr && g.vrOnly) continue;

    const m = moodMatch(g, q.mood);
    if (Object.keys(q.mood.plus).length && m.score < 0.15) continue; // no encaja con el mood
    const aff = Math.max(0, cosine(profile, toVector(g, idf)));
    const qual = wilson(g.percentPositive, g.reviewCount);
    const fit = timeFit(g, q.time);
    const push = nudge(estado, e, ctx.now);
    let score = WEIGHTS.mood * m.score + WEIGHTS.afinidad * aff + WEIGHTS.calidad * qual + WEIGHTS.tiempo * fit + WEIGHTS.empujon * push;
    if (ctx.liked.has(e.appid)) score += 0.05;
    if (seenRecently(ctx.shown?.[e.appid], ctx.now)) score *= 0.85;

    const reasons: Reason[] = [];
    if (m.hits.length) reasons.push({ kind: 'moodTags', mood: q.mood.id, tags: m.hits.slice(0, 3).map((x) => ctx.tagNames[x] ?? `#${x}`) });
    if (g.reviewCount) reasons.push({ kind: 'reviews', percent: g.percentPositive, count: g.reviewCount });
    if (aff > 0.45) reasons.push({ kind: 'likeYourFavorites' });
    if (fit > 0.75 && q.time !== 'sesion') reasons.push({ kind: q.time === 'corto' ? 'shortSession' : 'longSession' });
    const kind = estadoKind(estado);
    if (kind === 'inProgress' || kind === 'paused') reasons.push({ kind: 'inState', estado });
    else if (!e.minutes) reasons.push({ kind: 'neverStarted' });
    out.push({ appid: e.appid, name: g.name, score: Math.round(score * 100), reasons, estado, minutes: e.minutes });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Sortea `n` del top `k`, con probabilidad ∝ puntaje², sin repetir. */
export function pickVaried(list: Pick[], n = 3, k = 10, rand = Math.random): Pick[] {
  const pool = list.slice(0, Math.max(k, n));
  const out: Pick[] = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((s, p) => s + p.score ** 2, 0);
    let r = rand() * total;
    let i = pool.findIndex((p) => (r -= p.score ** 2) <= 0);
    if (i < 0) i = pool.length - 1;
    out.push(pool.splice(i, 1)[0]!);
  }
  return out;
}

/** Lo que salió en una carta hace menos de esto cuenta como "ya visto". */
export const SEEN_MS = 24 * 3600_000;
/** Lo mostrado se recuerda este tiempo (después se olvida). */
export const SHOWN_KEEP_MS = 3 * 24 * 3600_000;

const seenRecently = (at: number | undefined, now: number) => !!at && now - at < SEEN_MS;

/**
 * "Renovar": como pickVaried, pero sin los juegos que ya salieron hace poco, así rota por todo lo que encaja
 * antes de repetir. Si no alcanzan, completa con los que salieron hace más tiempo.
 */
export function pickFresh(list: Pick[], n: number, shown: Record<number, number>, now: number, k = 12, rand = Math.random): Pick[] {
  const out = pickVaried(list.filter((p) => !seenRecently(shown[p.appid], now)), n, k, rand);
  if (out.length < n) {
    const ids = new Set(out.map((p) => p.appid));
    const older = list.filter((p) => !ids.has(p.appid))
      .sort((a, b) => (shown[a.appid] ?? 0) - (shown[b.appid] ?? 0) || b.score - a.score);
    out.push(...older.slice(0, n - out.length));
  }
  return out;
}

/** Suma lo que acaba de salir y olvida lo viejo. */
export function markShown(shown: Record<number, number>, appids: number[], now: number): Record<number, number> {
  const out: Record<number, number> = {};
  for (const [id, at] of Object.entries(shown)) if (now - at < SHOWN_KEEP_MS) out[+id] = at;
  for (const id of appids) out[id] = now;
  return out;
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** Links: biblioteca del cliente de Steam y tienda. */
/** Lanza el juego si está instalado; si no, Steam ofrece instalarlo. */
export const steamRunUrl = (appid: number) => `steam://run/${appid}`;
export const storeUrl = (appid: number) => `https://store.steampowered.com/app/${appid}`;
