/** Categorías de ⚙, en el orden en que se muestran. Los títulos y palabras clave están en i18n (config.cat.* / config.kw.*). */
export const CONFIG_CATEGORIES = ['general', 'mood', 'library', 'data', 'updates', 'advanced'] as const;
export type ConfigCategory = (typeof CONFIG_CATEGORIES)[number];
