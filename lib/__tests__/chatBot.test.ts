import { describe, expect, it } from 'vitest';
import batch from '../../fixtures/steam/GetItems-batch50.json';
import tagList from '../../fixtures/steam/IStoreService-GetTagList.json';
import { CONCEPTS, foundSummary, interpret, normalize, type BotResult, type ChatRequest, type Term } from '../chatBot';
import { candidates } from '../mood';
import { parseItems, parseTagNames } from '../steam';
import type { GameMeta, LibraryEntry } from '../types';

const games: Record<number, GameMeta> = Object.fromEntries(parseItems(batch).map((g) => [g.appid, g]));
const library: Record<number, LibraryEntry> = Object.fromEntries(
  Object.keys(games).map((id) => [+id, { appid: +id, minutes: 0, lastPlayed: 0, origin: 'propio' as const }]),
);
const tagNames = parseTagNames(tagList);
const ctx = { library, games, tagNames };
const TERROR = 1667, RELAJANTE = 1654, DISPAROS = 1774;

const ask = (text: string, prev: ChatRequest | null = null) => interpret(text, prev, ctx);
const req = (r: BotResult) => { if (r.kind !== 'request') throw new Error(`esperaba un pedido, vino ${r.kind}`); return r.request; };
const ids = (terms: Term[]) => terms.map((t) => (t.kind === 'concept' ? t.id : t.name));

describe('asistente sin IA: diccionario', () => {
  it('todas las etiquetas de los conceptos existen en Steam', () => {
    const known = new Set(Object.keys(tagNames).map(Number));
    for (const c of CONCEPTS) for (const t of [...Object.keys(c.plus), ...Object.keys(c.minus ?? {})]) expect(known.has(+t), `${c.id}: ${t}`).toBe(true);
  });

  it('normaliza acentos, mayúsculas y apóstrofos; las comas cortan', () => {
    expect(normalize('¡Algo TRANQUI, sin Acción!')).toBe('| algo tranqui | sin accion |');
    expect(normalize("Don't Starve")).toBe('dont starve');
  });
});

describe('asistente sin IA: pedidos', () => {
  it('tiempo y ánimo', () => {
    const r = req(ask('Tengo 30 minutos y quiero despejarme'));
    expect(ids(r.understood.plus)).toEqual(['relax']);
    expect(r.time).toBe('corto');
    expect(r.mood.plus[RELAJANTE]).toBe(3);
  });

  it('negaciones: "nada de", "sin", "no quiero", "don\'t"', () => {
    const r = req(ask('Algo con buena historia para el finde, nada de terror'));
    expect(ids(r.understood.plus)).toContain('story');
    expect(ids(r.understood.minus)).toEqual(['scary']);
    expect(r.time).toBe('largo');
    expect(r.mood.minus[TERROR]).toBe(3);
    expect(r.mood.plus[TERROR]).toBeUndefined();
    expect(ids(req(ask('no quiero nada de disparos, algo para pensar')).understood.minus)).toEqual(['shooter']);
    expect(ids(req(ask("I don't want horror")).understood.minus)).toEqual(['scary']);
  });

  it('inglés y mezclas', () => {
    const r = req(ask('something chill with friends, 2 hours'));
    expect(ids(r.understood.plus)).toEqual(['relax', 'friends']);
    expect(r.time).toBe('sesion');
  });

  it('frases que no son lo que parecen', () => {
    expect(ids(req(ask('quiero romper cosas sin pensar mucho')).understood.plus)).toEqual(['action', 'casual']);
    expect(req(ask('solo tengo media hora')).understood.plus).toEqual([]); // "solo" = "únicamente"
    expect(req(ask('algo de terror pero no muy largo')).time).toBe('corto');
    expect(ask('gracias!').kind).toBe('thanks'); // no es "gracioso"
  });

  it('etiquetas nombradas tal cual (y en singular)', () => {
    expect(ids(req(ask('metroidvania')).understood.plus)).toEqual(['Metroidvania']);
    expect(ids(req(ask('algo oscuro')).understood.plus)).toEqual(['Oscuros']);
  });

  it('"parecido a X": usa las etiquetas del juego y no lo repite', () => {
    const r = req(ask('algo parecido a Stardew Valley'));
    const stardew = Object.values(games).find((g) => g.name === 'Stardew Valley')!;
    expect(r.understood.similarTo?.appid).toBe(stardew.appid);
    expect(r.exclude).toEqual([stardew.appid]);
    expect(Object.keys(r.mood.plus).length).toBeGreaterThan(2);
    // Un nombre de una palabra corta solo cuenta con "como/tipo/parecido".
    expect(req(ask('quiero algo como portal')).understood.similarTo?.name).toBe('Portal');
    expect(ask('portal').kind).toBe('unknown');
  });

  it('las palabras del nombre del juego no cuentan como pedido', () => {
    const r = req(ask("something like Don't Starve"));
    expect(r.understood.plus).toEqual([]);
    expect(r.understood.minus).toEqual([]);
  });
});

describe('asistente sin IA: charla', () => {
  it('refinar suma al pedido; un pedido nuevo lo reemplaza', () => {
    const a = req(ask('algo tranqui de un rato'));
    const b = ask('y sin terror', a);
    expect(b.kind === 'request' && b.refined).toBe(true);
    expect(ids(req(b).understood.plus)).toEqual(['relax']);
    expect(ids(req(b).understood.minus)).toEqual(['scary']);
    const c = ask('algo de disparos', req(b));
    expect(c.kind === 'request' && c.refined).toBe(false);
    expect(ids(req(c).understood.plus)).toEqual(['shooter']);
    expect(req(c).mood.plus[DISPAROS]).toBe(3);
  });

  it('"más corto" / "más largo" mueven el tiempo un paso', () => {
    const a = req(ask('algo de historia para el finde'));
    expect(req(ask('más corto', a)).time).toBe('sesion');
    expect(req(ask('más largo', req(ask('más corto', a)))).time).toBe('largo');
  });

  it('pedidos que se pisan: "con amigos" saca a "solo"', () => {
    const a = req(ask('juegos para jugar solo, de rol'));
    const b = req(ask('con amigos', a));
    expect(ids(b.understood.plus)).toEqual(['rpg', 'friends']);
  });

  it('otra / sorprendeme / saludos / no entendí', () => {
    const a = req(ask('algo tranqui'));
    expect(ask('otra', a).kind).toBe('again');
    expect(ask('dame otras', a).kind).toBe('again');
    expect(ask('sorprendeme').kind).toBe('surprise');
    expect(ask('me aburro').kind).toBe('surprise');
    expect(ask('hola').kind).toBe('hello');
    expect(ask('chau').kind).toBe('bye');
    expect(ask('¿cuál es la capital de Francia?').kind).toBe('unknown');
    expect(ask('').kind).toBe('unknown');
  });
});

describe('asistente sin IA: cartas', () => {
  it('el pedido entra al motor de siempre y cuenta qué salió', () => {
    const r = req(ask('algo con historia, nada de terror'));
    const list = candidates(
      { library, games, tracking: {}, tagNames, pending: new Set(['']), snoozed: {}, blocked: new Set(), liked: new Set(), now: Date.now() },
      { mood: r.mood, time: r.time ?? 'sesion', exclude: new Set(r.exclude) },
    );
    expect(list.length).toBeGreaterThan(0);
    expect(list.slice(0, 5).some((p) => games[p.appid]!.tags[TERROR])).toBe(false);
    expect(list[0]!.reasons[0]).toMatchObject({ kind: 'moodTags', mood: 'chat' });
    const f = foundSummary(list.slice(0, 4));
    expect(f.kind).toBe('top');
    if (f.kind === 'top') {
      expect(f.others).toHaveLength(3);
      expect(f.extra).toEqual({ kind: 'new' }); // la biblioteca de prueba no tiene horas
    }
    expect(foundSummary([])).toEqual({ kind: 'none' });
  });
});

describe('asistente sin IA: textos de la interfaz', () => {
  it('entiende sus propios botones y ejemplos en los dos idiomas', async () => {
    const { DICTIONARIES } = await import('../i18n');
    for (const d of Object.values(DICTIONARIES)) {
      const prev = req(ask('algo de historia para el finde'));
      expect(ask(d['bot.q.again'], prev).kind).toBe('again');
      expect(req(ask(d['bot.q.shorter'], prev)).time).toBe('sesion');
      expect(req(ask(d['bot.q.longer'], req(ask('algo corto'))))).toMatchObject({ time: 'sesion' });
      expect(ids(req(ask(d['bot.q.friends'], prev)).understood.plus)).toContain('friends');
      expect(ids(req(ask(d['bot.q.noScary'], prev)).understood.minus)).toContain('scary');
      expect(ask(d['bot.example4']).kind).toBe('surprise');
      expect(ask(d['bot.example5']).kind).toBe('quiz');
      for (const k of ['bot.example1', 'bot.example2', 'bot.example3'] as const) expect(ask(d[k]).kind, d[k]).toBe('request');
    }
  });

  it('cada concepto tiene su nombre en los dos idiomas', async () => {
    const { DICTIONARIES } = await import('../i18n');
    for (const d of Object.values(DICTIONARIES)) for (const c of CONCEPTS) {
      expect(d[`bot.c.${c.id}` as keyof typeof d]).toBeTruthy();
      expect(d[`bot.n.${c.id}` as keyof typeof d]).toBeTruthy();
    }
  });
});

describe('asistente sin IA: vocabulario nuevo', () => {
  it('"filler" es algo para picar, de un rato', () => {
    const r = req(ask('quiero un juego filler'));
    expect(ids(r.understood.plus)).toEqual(['filler']);
    expect(r.time).toBe('corto');
    expect(r.mood.plus[4234]).toBe(3); // Cortos
    expect(req(ask('algo filler para 2 horas')).time).toBe('sesion'); // el tiempo dicho gana
  });

  it('aviones, guerra, piratas, gestión', () => {
    expect(req(ask('quiero un juego de aviones')).mood.plus[15045]).toBe(3); // Vuelo
    expect(ids(req(ask('aviones de guerra')).understood.plus)).toEqual(['flight', 'war']);
    expect(ids(req(ask('algo de piratas')).understood.plus)).toEqual(['pirates']);
    expect(ids(req(ask('a tycoon game')).understood.plus)).toEqual(['management']);
    expect(ids(req(ask('something with planes, no zombies')).understood.minus)).toEqual(['zombies']);
  });

  it('una palabra con la misma raíz que una etiqueta de tu biblioteca', () => {
    const r = req(ask('algo medieval'));
    expect(r.understood.plus.some((x) => x.kind === 'concept' ? x.id === 'fantasy' : /medieval/i.test(x.name))).toBe(true);
  });

  it('cuando no entiende, dice qué palabras no conoce', () => {
    expect(ask('quiero un juego zarasa')).toEqual({ kind: 'unknown', words: ['zarasa'] });
    expect(ask('quiero algo')).toEqual({ kind: 'unknown', words: [] });
  });

  it('"renovar" y "ayudame a elegir"', () => {
    expect(ask('renovar').kind).toBe('again');
    expect(ask('refresh').kind).toBe('again');
    expect(ask('ayudame a elegir').kind).toBe('quiz');
    expect(ask('help me choose').kind).toBe('quiz');
  });
});
