import { describe, expect, it } from 'vitest';
import {
  EMPTY_MEMORY, markSeen, pendingReminders, unseenReminders, type ReminderInput, type ReminderMemory,
} from '../reminders';
import { playingEstado } from '../taxonomy';
import type { GameMeta, LibraryEntry, Origin, Taxonomy, Tracking } from '../types';

const NOW = new Date(2026, 11, 3, 12).getTime();
const DAY = 86400_000;
const sec = (msAgo: number) => Math.floor((NOW - msAgo) / 1000);

const taxonomy: Taxonomy = {
  estados: [
    { name: 'Backlog', pendiente: true },
    { name: 'Jugando ahora', pendiente: true },
    { name: 'Terminado', pendiente: false },
    { name: 'Lista negra', pendiente: false, oculto: true },
  ],
  roles: [],
};

function input(games: Array<{ appid: number; estado?: string; minutes?: number; daysAgo?: number; origin?: Origin; updatedDaysAgo?: number; acquiredDaysAgo?: number; firstSeenDaysAgo?: number }>,
  memory: ReminderMemory = EMPTY_MEMORY): ReminderInput {
  const library: Record<number, LibraryEntry> = {};
  const tracking: Record<number, Tracking> = {};
  const meta: Record<number, GameMeta> = {};
  for (const g of games) {
    library[g.appid] = { appid: g.appid, origin: g.origin ?? 'propio', minutes: g.minutes ?? 0, lastPlayed: g.daysAgo === undefined ? 0 : sec(g.daysAgo * DAY),
      ...(g.acquiredDaysAgo !== undefined ? { acquired: sec(g.acquiredDaysAgo * DAY) } : {}),
      ...(g.firstSeenDaysAgo !== undefined ? { firstSeen: NOW - g.firstSeenDaysAgo * DAY } : {}) };
    if (g.estado) tracking[g.appid] = { estado: g.estado, roles: [], updatedAt: NOW - (g.updatedDaysAgo ?? 0) * DAY };
    meta[g.appid] = { appid: g.appid, name: `Juego ${g.appid}` } as GameMeta;
  }
  return { library, tracking, taxonomy, games: meta, playing: playingEstado(taxonomy), memory, now: NOW };
}

describe('playingEstado', () => {
  it('detecta "Jugando ahora" y respeta la elección manual si existe', () => {
    expect(playingEstado(taxonomy)).toBe('Jugando ahora');
    expect(playingEstado(taxonomy, 'Backlog')).toBe('Backlog');
    expect(playingEstado(taxonomy, 'Ya no existe')).toBe('Jugando ahora');
  });
});

describe('pendingReminders', () => {
  it('A: abierto hace poco, con minutos, fuera de "jugando"', () => {
    const r = pendingReminders(input([
      { appid: 1, estado: 'Backlog', minutes: 60, daysAgo: 2 },
      { appid: 2, minutes: 30, daysAgo: 0 }, // sin clasificar
      { appid: 3, estado: 'Backlog', minutes: 5, daysAgo: 1 }, // muy poco
      { appid: 4, estado: 'Backlog', minutes: 300, daysAgo: 20 }, // hace mucho
      { appid: 5, estado: 'Terminado', minutes: 300, daysAgo: 1 }, // terminado
      { appid: 6, estado: 'Lista negra', minutes: 300, daysAgo: 1 }, // oculto
      { appid: 7, minutes: 300, daysAgo: 1, origin: 'otro' },
    ]));
    expect(r).toEqual([{ appid: 2, kind: 'started', days: 0 }, { appid: 1, kind: 'started', days: 2 }]);
  });

  it('nuevo: sin estado y llegado hace poco; alcanza con 1 minuto y va primero', () => {
    const r = pendingReminders(input([
      { appid: 1, estado: 'Backlog', minutes: 60, daysAgo: 0 },
      { appid: 2, minutes: 3, daysAgo: 1, acquiredDaysAgo: 3 }, // nuevo (fecha de Steam)
      { appid: 3, minutes: 3, daysAgo: 1, firstSeenDaysAgo: 2 }, // nuevo (primera sincronización en que apareció)
      { appid: 4, minutes: 30, daysAgo: 0, acquiredDaysAgo: 700 }, // comprado hace mucho, abierto hoy: mensaje común
      { appid: 5, minutes: 3, daysAgo: 0, acquiredDaysAgo: 700 }, // viejo con pocos minutos: nada
      { appid: 6, minutes: 3, daysAgo: 0 }, // sin fecha y pocos minutos: nada
      { appid: 7, estado: 'Backlog', minutes: 30, daysAgo: 2, acquiredDaysAgo: 2 }, // con estado: no es "nuevo"
      { appid: 8, minutes: 0, daysAgo: 0, acquiredDaysAgo: 1 }, // 0 minutos: nada
      { appid: 9, minutes: 3, daysAgo: 0, acquiredDaysAgo: 1, origin: 'familia' }, // de la familia: no es una compra tuya
    ]));
    expect(r).toEqual([
      { appid: 2, kind: 'started', days: 1, isNew: true },
      { appid: 3, kind: 'started', days: 1, isNew: true },
      { appid: 1, kind: 'started', days: 0 },
      { appid: 4, kind: 'started', days: 0 },
      { appid: 7, kind: 'started', days: 2 },
    ]);
    expect(r.find((x) => x.appid === 4)!.isNew).toBeUndefined();
  });

  it('B: en "jugando" sin abrirlo hace 30 días o más; si nunca lo abrió, desde que se marcó', () => {
    const r = pendingReminders(input([
      { appid: 1, estado: 'Jugando ahora', minutes: 600, daysAgo: 40 },
      { appid: 2, estado: 'Jugando ahora', minutes: 600, daysAgo: 10 },
      { appid: 3, estado: 'Jugando ahora', updatedDaysAgo: 60 },
      { appid: 4, estado: 'Jugando ahora', updatedDaysAgo: 3 },
    ]));
    expect(r).toEqual([{ appid: 3, kind: 'idle', days: 60 }, { appid: 1, kind: 'idle', days: 40 }]);
  });

  it('primero los A, después los B', () => {
    const r = pendingReminders(input([
      { appid: 1, estado: 'Jugando ahora', minutes: 600, daysAgo: 40 },
      { appid: 2, estado: 'Backlog', minutes: 60, daysAgo: 1 },
    ]));
    expect(r.map((x) => x.kind)).toEqual(['started', 'idle']);
  });

  it('"No" silencia hasta que haya actividad nueva; "Sigo jugando" hasta la fecha guardada', () => {
    const games = [
      { appid: 1, estado: 'Backlog', minutes: 60, daysAgo: 2 },
      { appid: 2, estado: 'Jugando ahora', minutes: 600, daysAgo: 40 },
    ];
    const base = input(games);
    const memory: ReminderMemory = {
      ...EMPTY_MEMORY, answered: { '1:started': base.library[1]!.lastPlayed }, until: { 2: NOW + 30 * DAY },
    };
    expect(pendingReminders({ ...base, memory })).toEqual([]);
    // Lo volvió a abrir: cambia lastPlayed y vuelve a preguntar.
    const again = input([{ appid: 1, estado: 'Backlog', minutes: 90, daysAgo: 0 }], memory);
    expect(pendingReminders(again).map((x) => x.appid)).toEqual([1]);
  });

  it('sin estado "jugando" no hay recordatorios', () => {
    expect(pendingReminders({ ...input([{ appid: 1, minutes: 60, daysAgo: 1 }]), playing: null })).toEqual([]);
  });
});

describe('vistas en la pila de notificaciones', () => {
  it('una sugerencia vista deja de contar como sin leer hasta que haya actividad nueva', () => {
    const base = input([
      { appid: 1, estado: 'Backlog', minutes: 60, daysAgo: 2 },
      { appid: 2, estado: 'Backlog', minutes: 60, daysAgo: 3 },
    ]);
    const list = pendingReminders(base);
    expect(unseenReminders(list, EMPTY_MEMORY, base.library).map((r) => r.appid)).toEqual([1, 2]);
    const seen = markSeen(EMPTY_MEMORY, list, base.library);
    expect(unseenReminders(list, seen, base.library)).toEqual([]);
    // Lo volvió a abrir: vuelve a contar como sin leer (y sigue pendiente).
    const again = input([{ appid: 1, estado: 'Backlog', minutes: 90, daysAgo: 0 }, { appid: 2, estado: 'Backlog', minutes: 60, daysAgo: 3 }], seen);
    expect(unseenReminders(pendingReminders(again), seen, again.library).map((r) => r.appid)).toEqual([1]);
  });

  it('memorias de versiones anteriores (sin seen ni tope diario) siguen funcionando', () => {
    const old = { answered: {}, until: {}, day: '2026-12-01', shown: 3 } as unknown as ReminderMemory;
    const base = input([{ appid: 1, estado: 'Backlog', minutes: 60, daysAgo: 2 }], old);
    const list = pendingReminders(base);
    expect(list.map((r) => r.appid)).toEqual([1]);
    expect(unseenReminders(list, old, base.library)).toHaveLength(1);
  });
});
