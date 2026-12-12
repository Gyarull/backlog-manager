import { describe, expect, it } from 'vitest';
import { confirmWordOk, matchCategory } from '../configSearch';
import { CONFIG_CATEGORIES } from '../configCategories';
import { es as esDict } from '../i18n/es';
import { en as enDict } from '../i18n/en';

const es: Record<string, string> = esDict;
const en: Record<string, string> = enDict;

const texts = (dict: Record<string, string>, id: string) => [dict[`config.cat.${id}`]!, dict[`config.kw.${id}`]!];
const found = (dict: Record<string, string>, q: string) => CONFIG_CATEGORIES.filter((id) => matchCategory(q, texts(dict, id)));

describe('configSearch', () => {
  it('búsqueda vacía muestra todo', () => {
    expect(found(es, '  ')).toEqual([...CONFIG_CATEGORIES]);
  });

  it('cada categoría tiene título y palabras clave en los dos idiomas', () => {
    for (const id of CONFIG_CATEGORIES) {
      for (const dict of [es, en]) {
        expect(dict[`config.cat.${id}`], id).toBeTruthy();
        expect(dict[`config.kw.${id}`], id).toBeTruthy();
      }
    }
  });

  it('encuentra por palabra clave, sin acentos ni mayúsculas', () => {
    expect(found(es, 'excel')).toEqual(['data']);
    expect(found(es, 'VR')).toEqual(['general']);
    expect(found(es, 'borrar')).toEqual(['advanced']);
    expect(found(es, 'api')).toEqual(['advanced']);
    expect(found(es, 'idióma')).toEqual(['general']);
    expect(found(es, 'reseñas')).toContain('library');
    expect(found(es, 'asist')).toEqual(['mood']);
    expect(found(en, 'excel')).toEqual(['data']);
    expect(found(en, 'delete')).toEqual(['advanced']);
    expect(found(en, 'language')).toEqual(['general']);
    expect(found(es, 'zzzz')).toEqual([]);
  });

  it('todas las palabras tienen que estar', () => {
    expect(matchCategory('respaldo nube', ['Tus datos', 'respaldo nube exportar'])).toBe(true);
    expect(matchCategory('respaldo idioma', ['Tus datos', 'respaldo nube exportar'])).toBe(false);
  });

  it('palabra de confirmación del borrado', () => {
    expect(confirmWordOk('borrar', es['wipe.typeWord']!)).toBe(true);
    expect(confirmWordOk('  BORRAR ', es['wipe.typeWord']!)).toBe(true);
    expect(confirmWordOk('borra', es['wipe.typeWord']!)).toBe(false);
    expect(confirmWordOk('', es['wipe.typeWord']!)).toBe(false);
    expect(confirmWordOk('delete', en['wipe.typeWord']!)).toBe(true);
  });
});
