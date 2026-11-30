import { useEffect, useState } from 'react';

/**
 * useState que recuerda el último valor entre aperturas (localStorage de la página de la extensión).
 * Si el almacenamiento no está disponible, funciona como un useState común.
 */
export function usePersistentState<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(`bm:${key}`);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(`bm:${key}`, JSON.stringify(value)); } catch { /* sin persistencia */ }
  }, [key, value]);
  return [value, setValue];
}
