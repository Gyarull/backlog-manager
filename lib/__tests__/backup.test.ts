import { describe, expect, it } from 'vitest';
import {
  chunkString, CLOUD_NOTE_TRIM, countClassified, decodeSnapshot, encodeSnapshot, mergeRestored, packSnapshot, unpackSnapshot,
} from '../backup';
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

describe('respaldo comprimido', () => {
  const snap = (notas: string[]) => encodeSnapshot(
    Object.fromEntries(notas.map((n, i) => [i + 1, { estado: 'Backlog', roles: [], notas: n, updatedAt: 1 }])),
    DEFAULT_TAXONOMY, {}, undefined, 5,
  );
  // Texto poco comprimible, para poder pasar el límite en el test.
  const noise = (n: number, seed: number) => {
    let x = seed * 2654435761 >>> 0;
    return Array.from({ length: n }, () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return String.fromCharCode(33 + (x >>> 24) % 90); }).join('');
  };

  it('ida y vuelta gzip', async () => {
    const s = snap(['ñandú '.repeat(1000), 'corta']);
    const { text, trimmed } = await packSnapshot(s, 95 * 1024);
    expect(trimmed).toBe(0);
    expect(text!.length).toBeLessThan(JSON.stringify(s).length);
    expect(await unpackSnapshot(text!, 'gz')).toEqual(s);
  });
  it('lee el formato viejo (JSON plano)', async () => {
    const s = snap(['hola']);
    expect(await unpackSnapshot(JSON.stringify(s))).toEqual(s);
  });
  it('si no entra, recorta en la copia las notas más largas', async () => {
    const s = snap([noise(8000, 1), noise(8000, 2), noise(300, 3)]);
    const full = await packSnapshot(s, 1e9);
    // Recorta solo las necesarias: con poco excedente, una; con más, las dos largas. Las cortas no se tocan.
    const one = await packSnapshot(s, full.bytes - 3000);
    expect(one.trimmed).toBe(1);
    expect((await unpackSnapshot(one.text!, 'gz')).t.map((r) => r[3]!.length)).toEqual([CLOUD_NOTE_TRIM, 8000, 300]);
    const two = await packSnapshot(s, full.bytes - 12000);
    expect(two.trimmed).toBe(2);
    expect((await unpackSnapshot(two.text!, 'gz')).t.map((r) => r[3]!.length)).toEqual([CLOUD_NOTE_TRIM, CLOUD_NOTE_TRIM, 300]);
    expect(s.t[0]![3]).toHaveLength(8000); // el original no se toca
  });
  it('si ni recortando entra → null', async () => {
    const { text } = await packSnapshot(snap([noise(8000, 1)]), 10);
    expect(text).toBeNull();
  });
  it('restaurar nunca acorta una nota recortada en la nube', () => {
    const local: Record<number, Tracking> = {
      1: { estado: '', roles: [], notas: 'abc'.repeat(300), updatedAt: 1 },
      2: { estado: '', roles: [], notas: 'vieja', updatedAt: 1 },
    };
    const remote: Record<number, Tracking> = {
      1: { estado: 'Backlog', roles: [], notas: 'abc'.repeat(300).slice(0, 500), updatedAt: 2 },
      2: { estado: '', roles: [], notas: 'nueva', updatedAt: 2 },
      3: { estado: 'Finalizado', roles: [], updatedAt: 2 },
    };
    const m = mergeRestored(local, remote);
    expect(m[1]).toMatchObject({ estado: 'Backlog', notas: 'abc'.repeat(300) });
    expect(m[2]!.notas).toBe('nueva');
    expect(m[3]!.estado).toBe('Finalizado');
  });
});

describe('respaldo: moods propios', () => {
  it('lleva los moods propios y nunca la API key', () => {
    const moods = [{ id: 'custom:a', label: 'Despeje', emoji: '🌿', plus: { 1654: 3 }, minus: {} }];
    const snap = encodeSnapshot(tracking, DEFAULT_TAXONOMY, { apiKey: 'SECRETA', hideVr: true }, undefined, 1, moods);
    expect(JSON.stringify(snap)).not.toContain('SECRETA');
    expect(snap.settings).toEqual({ hideVr: true });
    expect(decodeSnapshot(JSON.parse(JSON.stringify(snap))).moods).toEqual(moods);
  });

  it('respaldos viejos (sin moods) siguen andando y una API key colada no se restaura', () => {
    const old = encodeSnapshot(tracking, DEFAULT_TAXONOMY, {}, undefined, 1);
    expect(old.moods).toBeUndefined();
    const back = decodeSnapshot({ ...old, settings: { apiKey: 'x' } as never });
    expect(back.moods).toBeUndefined();
    expect(back.settings).toEqual({});
  });
});
