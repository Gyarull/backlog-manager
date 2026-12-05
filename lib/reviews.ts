// Reseñas de Steam del usuario: parseo puro del HTML de steamcommunity.com (el segundo plano no tiene DOMParser).
// Solo lectura: la extensión nunca publica una reseña; a lo sumo rellena el formulario de la tienda.
import { NOTE_MAX } from './types';

export interface ReviewRef { appid: number; up: boolean }

/** Una página de /profiles/<id>/recommended/?p=N → appid y pulgar de cada reseña. */
export function parseReviewList(html: string): ReviewRef[] {
  const out: ReviewRef[] = [];
  const seen = new Set<number>();
  for (const box of html.split('class="review_box"').slice(1)) {
    const m = box.match(/recommended\/(\d+)\/?"[^>]*>\s*<img[^>]*icon_thumbs(Up|Down)/);
    if (!m) continue;
    const appid = Number(m[1]);
    if (seen.has(appid)) continue;
    seen.add(appid);
    out.push({ appid, up: m[2] === 'Up' });
  }
  return out;
}

/**
 * Página de una reseña (/recommended/<appid>/) → texto completo. Prefiere el texto original que Steam deja en el
 * editor oculto (conserva el formato [b]…[/b] que escribió el usuario); si no está, convierte el HTML mostrado.
 * null si la página no tiene reseña.
 */
export function parseReviewText(html: string): string | null {
  const raw = html.match(/<textarea[^>]*id="ReviewEditTextArea"[^>]*>([\s\S]*?)<\/textarea>/)?.[1];
  if (raw !== undefined && raw.trim()) return clip(decodeEntities(raw).replace(/\r\n?/g, '\n').trim());
  const shown = html.match(/<div id="ReviewText">([\s\S]*?)<\/div>\s*<div id="ReviewEdit"/)?.[1]
    ?? html.match(/<div id="ReviewText">([\s\S]*?)<\/div>/)?.[1];
  if (shown === undefined) return null;
  const text = htmlToText(shown);
  return text ? clip(text) : null;
}

/** Fragmento HTML de Steam → texto: <br> a salto de línea, sin etiquetas, entidades decodificadas. */
export function htmlToText(fragment: string): string {
  return decodeEntities(
    fragment
      .replace(/[\t\r\n]+/g, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|div|li|blockquote|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  ).replace(/\n{3,}/g, '\n\n').trim();
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+|#39);/gi, (m, e: string) => {
    const named = NAMED[e.toLowerCase()];
    if (named) return named;
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return m;
  });
}

const clip = (s: string) => (s.length > NOTE_MAX ? s.slice(0, NOTE_MAX) : s);

/** Reseñas conocidas, por appid. */
export interface ReviewsCache { fetchedAt: number; steamid: string; byApp: Record<number, { up: boolean }> }

/** Cada cuánto se vuelve a leer la lista de reseñas en la sincronización. */
export const REVIEWS_TTL = 6 * 3600 * 1000;

export function reviewsStale(cache: ReviewsCache | null, steamid: string, now = Date.now()): boolean {
  return !cache || cache.steamid !== steamid || now - cache.fetchedAt > REVIEWS_TTL;
}

export const reviewUrl = (steamid: string, appid: number) => `https://steamcommunity.com/profiles/${steamid}/recommended/${appid}/`;
/** Página de la tienda con la marca para que el content script rellene el formulario de reseña con la nota. */
export const reviewFormUrl = (appid: number) => `https://store.steampowered.com/app/${appid}/#bm-review`;

/** Pausa entre pedidos al importar todas: Steam frena los pedidos seguidos (devuelve otra página). */
export const IMPORT_DELAY_MS = 2500;
/** Si una reseña vuelve vacía (probable freno de Steam), se espera esto y se reintenta una vez. */
export const IMPORT_RETRY_MS = 12000;

/**
 * Qué reseñas importar a la vez: solo juegos de tu biblioteca con reseña y la nota vacía.
 * Los que ya tienen nota se saltean (para esos queda importar de a una, desde la nota).
 */
export function reviewsToImport(
  byApp: Record<number, { up: boolean }>,
  tracking: Record<number, { notas?: string }>,
  library: Record<number, unknown>,
): { todo: number[]; skipped: number[] } {
  const todo: number[] = [];
  const skipped: number[] = [];
  for (const id of Object.keys(byApp).map(Number)) {
    if (!library[id]) continue;
    (tracking[id]?.notas?.trim() ? skipped : todo).push(id);
  }
  return { todo, skipped };
}
