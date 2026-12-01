import { describe, expect, it } from 'vitest';
import { es } from '../i18n/es';
import { en } from '../i18n/en';
import { dateLocale, format, resolveLang, t, tn } from '../i18n';
import { estadoKind, inProgressName } from '../taxonomy';
import { DEFAULT_TAXONOMY, DEFAULT_TAXONOMY_EN } from '../types';

const params = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const tags = (s: string) => [...s.matchAll(/<(\w+)>/g)].map((m) => m[1]).sort();

describe('diccionarios', () => {
  it('inglés y español tienen las mismas claves', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
  });

  it('cada texto usa los mismos {parámetros} y etiquetas en los dos idiomas', () => {
    for (const k of Object.keys(es) as (keyof typeof es)[]) {
      expect(params(en[k]), k).toEqual(params(es[k]));
      expect(tags(en[k]), k).toEqual(tags(es[k]));
    }
  });

  it('ningún texto queda vacío', () => {
    for (const [k, v] of [...Object.entries(es), ...Object.entries(en)]) expect(v.trim(), k).not.toBe('');
  });
});

describe('idioma', () => {
  it('elige según el navegador si está en automático', () => {
    expect(resolveLang('auto', 'es-AR')).toBe('es');
    expect(resolveLang(undefined, 'es')).toBe('es');
    expect(resolveLang('auto', 'en-US')).toBe('en');
    expect(resolveLang('auto', 'pt-BR')).toBe('en');
    expect(resolveLang('es', 'en-US')).toBe('es');
    expect(resolveLang('en', 'es-AR')).toBe('en');
  });

  it('traduce con parámetros y plurales', () => {
    expect(t('en', 'panel.similarScore', { n: 58 })).toBe('58% similar');
    expect(tn('es', 'common.games', 1)).toBe('1 juego');
    expect(tn('en', 'common.games', 3)).toBe('3 games');
    expect(format('hola {x} {y}', { x: 1 })).toBe('hola 1 {y}');
  });

  it('fechas con el locale del navegador si coincide con el idioma', () => {
    expect(dateLocale('es', 'es-MX')).toBe('es-MX');
    expect(dateLocale('en', 'es-MX')).toBe('en-US');
  });
});

describe('estados especiales en ambos idiomas', () => {
  it('reconoce "en curso", "pausado" y "abandonado" en español e inglés', () => {
    expect(estadoKind('En curso')).toBe('inProgress');
    expect(estadoKind('In progress')).toBe('inProgress');
    expect(estadoKind('Paused')).toBe('paused');
    expect(estadoKind('Abandonado')).toBe('dropped');
    expect(estadoKind('Backlog')).toBeNull();
    expect(inProgressName(DEFAULT_TAXONOMY)).toBe('En curso');
    expect(inProgressName(DEFAULT_TAXONOMY_EN)).toBe('In progress');
  });
});
