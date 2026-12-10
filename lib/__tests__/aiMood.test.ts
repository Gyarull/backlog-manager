import { describe, expect, it } from 'vitest';
import batch from '../../fixtures/steam/GetItems-batch50.json';
import tagList from '../../fixtures/steam/IStoreService-GetTagList.json';
import historia from '../../fixtures/pollinations/chat-historia.json';
import freeLimit from '../../fixtures/pollinations/error-402-free-limit.json';
import { AI_LIMITS, buildAiRequest, buildVocabulary, foundSummary, parseAiResponse, type ChatTurn } from '../aiMood';
import { AppError } from '../errors';
import { AI_COOLDOWN_S, aiErrorCode, askAi, retryAfterSeconds } from '../pollinations';
import { candidates } from '../mood';
import { parseItems, parseTagNames } from '../steam';
import type { GameMeta, LibraryEntry } from '../types';

const games: Record<number, GameMeta> = Object.fromEntries(parseItems(batch).map((g) => [g.appid, g]));
const library: Record<number, LibraryEntry> = Object.fromEntries(
  Object.keys(games).map((id) => [+id, { appid: +id, minutes: 0, lastPlayed: 0, origin: 'propio' as const }]),
);
const tagNames = parseTagNames(tagList);
const vocab = buildVocabulary(library, games, tagNames);
const RELAJANTE = 1654, CASUAL = 597, IMPLACABLE = 4026, SOULSLIKE = 29482, BUENA_TRAMA = 1742, TERROR = 1667;
const reply = (content: string) => ({ choices: [{ message: { role: 'assistant', content } }] });
const code = (f: () => unknown) => { try { f(); } catch (e) { return (e as AppError).code; } return null; };

describe('chat con IA: vocabulario', () => {
  it('usa los tags de la biblioteca, ordenados por frecuencia y con nombre', () => {
    expect(vocab.length).toBeGreaterThan(20);
    expect(vocab.every((t) => t.name && tagNames[t.id] === t.name)).toBe(true);
    const freq = (id: number) => Object.values(games).filter((g) => g.tags[id]).length;
    expect(freq(vocab[0]!.id)).toBeGreaterThanOrEqual(freq(vocab[vocab.length - 1]!.id));
    expect(buildVocabulary(library, games, tagNames, 5)).toHaveLength(5);
  });

  it('no cuenta juegos de "otro" origen', () => {
    const only = Object.fromEntries(Object.entries(library).slice(0, 1).map(([id, e]) => [id, { ...e, origin: 'otro' as const }]));
    expect(buildVocabulary(only, games, tagNames)).toEqual([]);
  });
});

describe('chat con IA: pedido', () => {
  it('manda instrucciones con el vocabulario y la charla, en modo JSON', () => {
    const history: ChatTurn[] = [{ role: 'user', text: 'algo tranqui' }, { role: 'model', text: '{}' }, { role: 'user', text: 'más corto' }];
    const body = buildAiRequest(history, vocab, 'es', 'openai');
    expect(body.model).toBe('openai');
    expect(body.response_format).toEqual({ type: 'json_object' });
    expect(body.messages.map((m) => m.role)).toEqual(['system', 'user', 'assistant', 'user']);
    const sys = body.messages[0]!.content;
    expect(sys).toContain(`${vocab[0]!.id}:${vocab[0]!.name}`);
    expect(sys).toContain('Spanish');
    expect(sys).toContain('"plus"');
    expect(sys).toContain('offTopic');
    expect(sys).toMatch(/never talk about anything else/);
    expect(buildAiRequest(history, vocab, 'en', 'openai').messages[0]!.content).toContain('English');
  });

  it('recorta la charla a los últimos turnos', () => {
    const long: ChatTurn[] = Array.from({ length: 40 }, (_, n) => ({ role: n % 2 ? 'model' : 'user', text: `m${n}` }));
    expect(buildAiRequest(long, vocab, 'es', 'openai').messages).toHaveLength(AI_LIMITS.turns * 2 + 1);
  });
});

describe('chat con IA: respuesta', () => {
  it('respuesta real grabada: historia para el finde, sin terror', () => {
    const ai = parseAiResponse(historia, vocab);
    expect(ai.reply).toMatch(/historia/i);
    expect(ai.time).toBe('largo');
    expect(ai.mood.id).toBe('chat');
    expect(ai.mood.plus[BUENA_TRAMA]).toBe(3);
    expect(ai.mood.minus[TERROR]).toBe(3);
  });

  it('descarta tags inventados, repetidos o contradictorios y acota los pesos', () => {
    const content = JSON.stringify({
      reply: 'Va algo tranqui.', title: 'Despeje', emoji: '🌿', time: 'corto',
      plus: [{ tag: RELAJANTE, weight: 3 }, { tag: CASUAL, weight: 2 }, { tag: 999999, weight: 3 }, { tag: RELAJANTE, weight: 1 }],
      minus: [{ tag: IMPLACABLE, weight: 7 }, { tag: SOULSLIKE, weight: 0 }, { tag: CASUAL, weight: 2 }],
    });
    const ai = parseAiResponse(reply(content), vocab);
    expect(ai.mood.plus).toEqual({ [RELAJANTE]: 3, [CASUAL]: 2 });
    expect(ai.mood.minus).toEqual({ [IMPLACABLE]: 3, [SOULSLIKE]: 1 });
    expect(ai.raw).toBe(content);
  });

  it('acepta el JSON envuelto en ```json``` y "any" no fija el tiempo', () => {
    const ai = parseAiResponse(reply('```json\n' + JSON.stringify({ reply: 'ok', title: 't', emoji: '', time: 'any', plus: [], minus: [] }) + '\n```'), vocab);
    expect(ai.time).toBeUndefined();
    expect(ai.emoji).toBe('💬');
  });

  it('fuera de tema: contesta que no y no arma pedido aunque mande tags', () => {
    const content = JSON.stringify({ offTopic: true, reply: 'Solo te ayudo a elegir qué jugar de tu biblioteca.', plus: [{ tag: RELAJANTE, weight: 3 }] });
    const ai = parseAiResponse(reply(content), vocab);
    expect(ai.offTopic).toBe(true);
    expect(ai.mood.plus).toEqual({});
    expect(ai.time).toBeUndefined();
    expect(parseAiResponse(historia, vocab).offTopic).toBe(false);
  });

  it('JSON roto, vacío o sin respuesta → aiBadReply', () => {
    expect(code(() => parseAiResponse(reply('no es json'), vocab))).toBe('aiBadReply');
    expect(code(() => parseAiResponse({}, vocab))).toBe('aiBadReply');
    expect(code(() => parseAiResponse(reply(JSON.stringify({ reply: '', plus: [] })), vocab))).toBe('aiBadReply');
  });

  it('el mood del chat entra al motor de siempre, con su explicación', () => {
    const ai = parseAiResponse(historia, vocab);
    const list = candidates(
      { library, games, tracking: {}, tagNames, pending: new Set(['']), snoozed: {}, blocked: new Set(), liked: new Set(), now: Date.now() },
      { mood: ai.mood, time: ai.time ?? 'sesion' },
    );
    expect(list.length).toBeGreaterThan(0);
    expect(list.slice(0, 5).some((p) => games[p.appid]!.tags[TERROR])).toBe(false);
    expect(list[0]!.reasons[0]).toMatchObject({ kind: 'moodTags', mood: 'chat' });
    const f = foundSummary(list.slice(0, 3));
    expect(f.kind).toBe('top');
    if (f.kind === 'top') {
      const best = [...list.slice(0, 3)].sort((a, b) => b.score - a.score)[0]!;
      expect(f.appid).toBe(best.appid);
      expect(f.tags.length).toBeGreaterThan(0);
      expect(f.others).toHaveLength(2);
      expect(f.extra).toEqual({ kind: 'new' }); // la biblioteca de prueba no tiene horas
    }
    expect(foundSummary([])).toEqual({ kind: 'none' });
  });
});

describe('chat con IA: servicio', () => {
  it('traduce los errores', () => {
    expect(aiErrorCode(402)).toBe('aiWait');
    expect(aiErrorCode(429)).toBe('aiWait');
    expect(aiErrorCode(503)).toBe('aiNetwork');
    expect(aiErrorCode(401)).toBe('aiUnavailable');
    expect(retryAfterSeconds('32', null)).toBe(32);
    expect(retryAfterSeconds(null, freeLimit)).toBe(32);
    expect(retryAfterSeconds(null, {})).toBe(AI_COOLDOWN_S);
  });

  it('askAi: sin red, límite gratuito y respuesta correcta', async () => {
    const offline = (() => Promise.reject(new TypeError('Failed to fetch'))) as unknown as typeof fetch;
    await expect(askAi({}, offline)).rejects.toMatchObject({ code: 'aiNetwork' });
    const slow = ((_: string, init: RequestInit) => new Promise((_r, reject) => init.signal!.addEventListener('abort', () => reject(init.signal!.reason)))) as unknown as typeof fetch;
    await expect(askAi({}, slow, 20)).rejects.toMatchObject({ code: 'aiUnavailable' });
    const limited = (() => Promise.resolve(new Response(JSON.stringify(freeLimit), { status: 402, headers: { 'retry-after': '31' } }))) as unknown as typeof fetch;
    await expect(askAi({}, limited)).rejects.toMatchObject({ code: 'aiWait', params: { s: 31 } });
    const ok = ((url: string, init: RequestInit) => {
      expect(url).toContain('pollinations.ai');
      expect(init.headers).not.toHaveProperty('Authorization'); // sin clave
      return Promise.resolve(new Response(JSON.stringify(historia), { status: 200 }));
    }) as unknown as typeof fetch;
    await expect(askAi({}, ok)).resolves.toEqual(historia);
  });
});
