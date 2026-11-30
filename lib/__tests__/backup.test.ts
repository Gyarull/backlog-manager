import { describe, expect, it } from 'vitest';
import { chunkString, countClassified, decodeSnapshot, encodeSnapshot } from '../backup';
import { DEFAULT_TAXONOMY, type Tracking } from '../types';

const tracking: Record<number, Tracking> = {
  10: { estado: 'Backlog', roles: ['Filler', 'Con Amigos'], notas: 'con "comillas" y ñandú', updatedAt: 1 },
  20: { estado: 'Finalizado', roles: [], updatedAt: 1 },
  30: { estado: '', roles: ['Filler'], personalScore: 8, updatedAt: 1 },
  40: { estado: '', roles: [], updatedAt: 1 }, // sin datos: no se respalda
};

describe('respaldo compacto', () => {
  it('ida y vuelta conserva estados, roles, notas y puntaje', () => {
    const snap = encodeSnapshot(tracking, DEFAULT_TAXONOMY, { apiKey: 'SECRETA', profile: 'gaben' }, '7656', 99);
    expect(snap.t).toHaveLength(3);
    const back = decodeSnapshot(JSON.parse(JSON.stringify(snap)));
    expect(back.tracking[10]).toMatchObject({ estado: 'Backlog', roles: ['Filler', 'Con Amigos'], notas: 'con "comillas" y ñandú' });
    expect(back.tracking[20]).toMatchObject({ estado: 'Finalizado', roles: [] });
    expect(back.tracking[30]).toMatchObject({ estado: '', roles: ['Filler'], personalScore: 8 });
    expect(back.tracking[40]).toBeUndefined();
    expect(back.taxonomy).toEqual(DEFAULT_TAXONOMY);
  });

  it('nunca incluye la API key', () => {
    const snap = encodeSnapshot(tracking, DEFAULT_TAXONOMY, { apiKey: 'SECRETA', profile: 'gaben' }, undefined, 1);
    expect(JSON.stringify(snap)).not.toContain('SECRETA');
    expect(snap.settings).toEqual({ profile: 'gaben' });
  });

  it('es compacto: 2000 juegos clasificados entran en el límite de 100 KB', () => {
    const many: Record<number, Tracking> = {};
    for (let i = 0; i < 2000; i++) many[100000 + i] = { estado: 'Backlog', roles: ['Filler'], updatedAt: 0 };
    const size = new TextEncoder().encode(JSON.stringify(encodeSnapshot(many, DEFAULT_TAXONOMY, {}, undefined, 0))).length;
    expect(size).toBeLessThan(60_000);
  });

  it('countClassified ignora juegos sin datos', () => {
    expect(countClassified(tracking)).toBe(3);
  });

  it('rechaza respaldos inválidos', () => {
    expect(() => decodeSnapshot({} as any)).toThrow();
  });
});

describe('chunkString', () => {
  const key = (i: number) => `bm_${i}`;
  it('cada trozo entra en el límite por ítem y se reconstruye igual', () => {
    const text = JSON.stringify({ notas: 'ñ"\\'.repeat(9000) });
    const parts = chunkString(text, key, 8000);
    expect(parts.length).toBeGreaterThan(1);
    for (const [i, p] of parts.entries()) {
      expect(new TextEncoder().encode(key(i) + JSON.stringify(p)).length).toBeLessThanOrEqual(8000);
    }
    expect(parts.join('')).toBe(text);
  });
});
