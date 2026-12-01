// Idiomas de la interfaz. Lógica pura (sin React ni navegador): testeable con vitest.
import { es } from './es';
import { en } from './en';

export type Lang = 'es' | 'en';
/** Lo que elige el usuario en ⚙: automático (idioma del navegador) o uno fijo. */
export type LangSetting = 'auto' | Lang;
export type MessageKey = keyof typeof es;
export type Params = Record<string, string | number>;

export const DICTIONARIES: Record<Lang, Record<MessageKey, string>> = { es, en };
export const LANGS: Lang[] = ['es', 'en'];

/** Idioma efectivo: el elegido, o el del navegador (español si empieza con "es", si no inglés). */
export function resolveLang(setting: LangSetting | undefined, browserLang: string | undefined): Lang {
  if (setting === 'es' || setting === 'en') return setting;
  return (browserLang ?? '').toLowerCase().startsWith('es') ? 'es' : 'en';
}

/** Idioma del navegador, donde sea que corra (página, content script o service worker). */
export function browserLanguage(): string {
  return typeof navigator !== 'undefined' ? navigator.language : 'en';
}

/** Locale para fechas y números: el del navegador si coincide con el idioma, si no uno estándar. */
export function dateLocale(lang: Lang, browserLang = browserLanguage()): string {
  return browserLang.toLowerCase().startsWith(lang) ? browserLang : lang === 'es' ? 'es-AR' : 'en-US';
}

/** Parámetro de idioma de las APIs de Steam (nombres de etiquetas, datos de la tienda). */
export const steamLang = (lang: Lang) => (lang === 'es' ? 'spanish' : 'english');

/** Reemplaza {param} por su valor. Un parámetro faltante queda visible para detectarlo. */
export function format(text: string, params?: Params): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}

export function t(lang: Lang, key: MessageKey, params?: Params): string {
  return format(DICTIONARIES[lang][key] ?? DICTIONARIES.es[key] ?? key, params);
}

/** Claves con plural: `<base>_one` y `<base>_other`; el número llega como {n}. */
type PluralBase = { [K in MessageKey]: K extends `${infer B}_one` ? B : never }[MessageKey];

export function tn(lang: Lang, base: PluralBase, n: number, params?: Params): string {
  const key = `${base}_${n === 1 ? 'one' : 'other'}` as MessageKey;
  return t(lang, key, { n: n.toLocaleString(dateLocale(lang)), ...params });
}

/** Funciones de traducción atadas a un idioma (las usan React y el background). */
export function translator(lang: Lang) {
  return {
    lang,
    locale: dateLocale(lang),
    t: (key: MessageKey, params?: Params) => t(lang, key, params),
    tn: (base: PluralBase, n: number, params?: Params) => tn(lang, base, n, params),
  };
}
export type Translator = ReturnType<typeof translator>;
