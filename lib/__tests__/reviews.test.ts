import { describe, expect, it } from 'vitest';
import { decodeEntities, htmlToText, parseReviewList, parseReviewText, reviewsStale, reviewsToImport, REVIEWS_TTL } from '../reviews';
import { NOTE_MAX } from '../types';
import listHtml from '../../fixtures/steam/recommended-list.html?raw';
import appHtml from '../../fixtures/steam/recommended-app.html?raw';

const fixtures: Record<string, string> = { 'recommended-list.html': listHtml, 'recommended-app.html': appHtml };
const fixture = (f: string) => fixtures[f]!;

describe('lista de reseñas', () => {
  it('saca appid y pulgar de cada caja', () => {
    expect(parseReviewList(fixture('recommended-list.html'))).toEqual([
      { appid: 1478500, up: true },
      { appid: 620, up: false },
      { appid: 413150, up: true },
    ]);
  });
  it('página sin reseñas → vacío', () => {
    expect(parseReviewList('<div class="workshopBrowsePagingInfo">Mostrando 0 de 0</div>')).toEqual([]);
  });
});

describe('texto de una reseña', () => {
  it('prefiere el texto original del editor oculto (con formato de Steam)', () => {
    expect(parseReviewText(fixture('recommended-app.html'))).toBe('Primera línea\n[b]negrita[/b] & "comillas" <3\n\nFinal.');
  });
  it('si no está el editor, convierte el HTML mostrado', () => {
    const html = fixture('recommended-app.html').replace(/<div id="ReviewEdit"[\s\S]*?<\/textarea>/, '<div id="ReviewEdit">');
    expect(parseReviewText(html)).toBe('Primera línea\n[b]no[/b] se ve: negrita & "comillas"\n\nFinal.');
  });
  it('sin reseña → null', () => {
    expect(parseReviewText('<html><body>Error</body></html>')).toBeNull();
  });
  it('recorta al largo máximo de una nota', () => {
    const long = 'a'.repeat(NOTE_MAX + 50);
    expect(parseReviewText(`<textarea id="ReviewEditTextArea">${long}</textarea>`)).toHaveLength(NOTE_MAX);
  });
});

describe('helpers', () => {
  it('htmlToText', () => {
    expect(htmlToText('\n\t\tHola<br/>mundo <span class="bb_spoiler"><span>sorpresa</span></span>\t')).toBe('Hola\nmundo sorpresa');
  });
  it('decodeEntities', () => {
    expect(decodeEntities('&lt;a&gt; &#39;x&#39; &#x263A; &nbsp;&raro;')).toBe("<a> 'x' ☺  &raro;");
  });
  it('reviewsStale: vencido, otra cuenta o sin datos', () => {
    const c = { fetchedAt: 1000, steamid: 'a', byApp: {} };
    expect(reviewsStale(null, 'a', 2000)).toBe(true);
    expect(reviewsStale(c, 'b', 2000)).toBe(true);
    expect(reviewsStale(c, 'a', 2000)).toBe(false);
    expect(reviewsStale(c, 'a', 1001 + REVIEWS_TTL)).toBe(true);
  });
});

describe('importar todas las reseñas', () => {
  it('solo las de tu biblioteca con la nota vacía; las que tienen nota se saltean', () => {
    const byApp = { 1: { up: true }, 2: { up: false }, 3: { up: true }, 4: { up: true } };
    const tracking = { 2: { notas: 'mi nota' }, 3: { notas: '   ' } };
    const library = { 1: {}, 2: {}, 3: {} }; // 4 ya no está en la biblioteca
    expect(reviewsToImport(byApp, tracking, library)).toEqual({ todo: [1, 3], skipped: [2] });
  });
});
