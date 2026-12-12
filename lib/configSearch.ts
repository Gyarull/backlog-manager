/** Buscador de la configuración y confirmación escrita del borrado. Sin textos: compara lo que le pasa la interfaz. */
import { normalize } from './chatBot';

const words = (s: string) => normalize(s).replace(/\|/g, ' ').split(' ').filter(Boolean);

/**
 * ¿La categoría coincide con lo buscado? Cada palabra buscada tiene que aparecer (como comienzo de palabra)
 * en alguno de los textos de la categoría: título, resumen, palabras clave. Sin acentos ni mayúsculas.
 * Búsqueda vacía: coincide todo.
 */
export function matchCategory(query: string, texts: string[]): boolean {
  const q = words(query);
  if (!q.length) return true;
  const pool = texts.flatMap(words);
  return q.every((w) => pool.some((p) => p.startsWith(w)));
}

/** "Borrar todo" se habilita solo si se escribió la palabra (sin importar mayúsculas, acentos ni espacios). */
export const confirmWordOk = (typed: string, word: string) => !!word && normalize(typed) === normalize(word);
