// Recordatorios de estado: lógica pura (sin storage ni textos). El sistema solo sugiere; el usuario decide.
import { estadoKind, hiddenSet } from './taxonomy';
import type { GameMeta, LibraryEntry, Taxonomy, Tracking } from './types';

/** A: lo abriste hace poco y no está en "jugando". */
export const STARTED_DAYS = 7;
/** A: mínimo de minutos en total, para no contar aperturas de un minuto. */
export const STARTED_MIN_MINUTES = 15;
/** B: días sin abrirlo estando en "jugando". */
export const IDLE_DAYS = 30;
/** Máximo de recordatorios que se muestran por día. */
export const DAILY_MAX = 3;

const DAY = 86400_000;

export type ReminderKind = 'started' | 'idle';
export interface Reminder { appid: number; kind: ReminderKind; days: number }

/** Lo que ya respondió el usuario. */
export interface ReminderMemory {
  /** `${appid}:started` -> lastPlayed (s) al responder "No": vuelve a preguntar solo si hay actividad nueva. */
  answered: Record<string, number>;
  /** `${appid}` -> epoch ms hasta cuando no se pregunta "¿lo dejaste?" ("Sigo jugando"). */
  until: Record<string, number>;
  /** Día (YYYY-MM-DD local) y cuántos se mostraron ese día. */
  day: string;
  shown: number;
}
export const EMPTY_MEMORY: ReminderMemory = { answered: {}, until: {}, day: '', shown: 0 };

export const reminderKey = (r: { appid: number; kind: ReminderKind }) => `${r.appid}:${r.kind}`;
export const dayKey = (now: number) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Cuántos quedan por mostrar hoy. */
export const remainingToday = (m: ReminderMemory, now: number) => Math.max(0, DAILY_MAX - (m.day === dayKey(now) ? m.shown : 0));

/** Memoria con un recordatorio más mostrado hoy. */
export const countShown = (m: ReminderMemory, now: number): ReminderMemory => {
  const day = dayKey(now);
  return { ...m, day, shown: (m.day === day ? m.shown : 0) + 1 };
};

export interface ReminderInput {
  library: Record<number, LibraryEntry>;
  tracking: Record<number, Tracking>;
  taxonomy: Taxonomy;
  games: Record<number, GameMeta>;
  /** Estado "jugando" (ver playingEstado); sin él no hay recordatorios. */
  playing: string | null;
  memory: ReminderMemory;
  now: number;
}

/** Recordatorios pendientes, en el orden en que conviene mostrarlos. */
export function pendingReminders({ library, tracking, taxonomy, games, playing, memory, now }: ReminderInput): Reminder[] {
  if (!playing) return [];
  const hidden = hiddenSet(taxonomy);
  const started: Reminder[] = [];
  const idle: Reminder[] = [];
  for (const e of Object.values(library)) {
    if (e.origin === 'otro' || !games[e.appid]?.name) continue;
    const t = tracking[e.appid];
    const estado = t?.estado ?? '';
    const lastMs = e.lastPlayed * 1000;
    if (estado === playing) {
      // Sin abrir nunca: cuenta desde que se marcó como jugando.
      const since = lastMs || t?.updatedAt || 0;
      const days = since ? Math.floor((now - since) / DAY) : 0;
      // "Sigo jugando" lo silencia por otros IDLE_DAYS.
      if (days < IDLE_DAYS || (memory.until[e.appid] ?? 0) > now) continue;
      idle.push({ appid: e.appid, kind: 'idle', days });
    } else {
      if (!lastMs || now - lastMs > STARTED_DAYS * DAY || e.minutes < STARTED_MIN_MINUTES) continue;
      if (hidden.has(estado) || estadoKind(estado) === 'finished') continue;
      if (memory.answered[reminderKey({ appid: e.appid, kind: 'started' })] === e.lastPlayed) continue;
      started.push({ appid: e.appid, kind: 'started', days: Math.max(0, Math.floor((now - lastMs) / DAY)) });
    }
  }
  started.sort((a, b) => a.days - b.days);
  idle.sort((a, b) => b.days - a.days);
  return [...started, ...idle];
}
