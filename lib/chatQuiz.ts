// "Ayudame a elegir": cuando el asistente no entiende, propone unas preguntas con botones y arma el pedido con las
// respuestas. Lógica pura: devuelve datos (ids), la interfaz pone los textos.
import type { ConceptId, Understood } from './chatBot';
import type { TimeSlot } from './mood';
import type { GameMeta, LibraryEntry } from './types';

export type QuizStep = 'time' | 'company' | 'vibe' | 'theme';
export const QUIZ_STEPS: QuizStep[] = ['time', 'company', 'vibe', 'theme'];

export const QUIZ_TIMES: TimeSlot[] = ['corto', 'sesion', 'largo'];
export const QUIZ_COMPANY = ['solo', 'friends'] as const satisfies readonly ConceptId[];
export const QUIZ_VIBES = ['relax', 'action', 'story', 'think', 'challenge', 'scary', 'funny'] as const satisfies readonly ConceptId[];

export interface QuizAnswers {
  time?: TimeSlot;
  company?: (typeof QUIZ_COMPANY)[number];
  vibe?: (typeof QUIZ_VIBES)[number];
  theme?: { id: number; name: string };
}

/**
 * No se ofrecen como tema: las demasiado generales (Indie, Acción, 2D…) y las que ya pregunta el cuestionario
 * (un jugador, cooperativo, multijugador, PvP).
 */
const GENERIC = new Set([492, 19, 21, 597, 599, 9, 122, 3871, 4191, 1756, 493, 113, 4166, 4305, 1742, 3834, 1664, 1695,
  4182, 1685, 3843, 3841, 3859, 7368, 1775, 3878]);

/**
 * Temas para la última pregunta: las etiquetas que más distinguen a tu biblioteca. Puntaje = juegos que la tienen
 * entre sus 5 principales × log(total / esos juegos): ni las que tienen todos ni las de un solo juego.
 */
export function quizThemes(library: Record<number, LibraryEntry>, games: Record<number, GameMeta>, tagNames: Record<number, string>, n = 8): { id: number; name: string }[] {
  const df = new Map<number, number>();
  let total = 0;
  for (const e of Object.values(library)) {
    const g = games[e.appid];
    if (!g || g.type !== 0) continue;
    total++;
    const top = Object.entries(g.tags).sort((a, b) => b[1] - a[1]).slice(0, 5);
    for (const [t] of top) df.set(+t, (df.get(+t) ?? 0) + 1);
  }
  return [...df]
    .filter(([t, d]) => d >= 2 && !GENERIC.has(t) && tagNames[t])
    .map(([t, d]) => ({ id: t, name: tagNames[t]!, score: d * Math.log((total + 1) / d) }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, n)
    .map(({ id, name }) => ({ id, name }));
}

/** Las respuestas → lo que el asistente entiende (las que quedaron en "me da igual" no agregan nada). */
export function quizUnderstood(a: QuizAnswers): Understood {
  const plus: Understood['plus'] = [];
  if (a.vibe) plus.push({ kind: 'concept', id: a.vibe });
  if (a.company) plus.push({ kind: 'concept', id: a.company });
  if (a.theme) plus.push({ kind: 'tag', id: a.theme.id, name: a.theme.name });
  return { plus, minus: [], ...(a.time ? { time: a.time } : {}) };
}
