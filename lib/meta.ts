// Autoría y links del proyecto. Único lugar para cambiarlos.
export const META = {
  name: 'Backlog Manager',
  author: 'Guillermo Yarull',
  github: 'Gyarull',
  repo: 'https://github.com/Gyarull/backlog-manager',
  /** Link de Cafecito. Vacío = no se muestra el botón. */
  cafecito: 'https://cafecito.app/livier',
} as const;

export const LINKS = {
  repo: META.repo,
  featureRequest: `${META.repo}/issues/new?template=feature_request.yml`,
  bugReport: `${META.repo}/issues/new?template=bug_report.yml`,
  discussions: `${META.repo}/discussions`,
  privacy: `${META.repo}/blob/main/PRIVACIDAD.md`, // la interfaz está en español
};

/**
 * Idioma de la interfaz. Hoy la extensión está solo en español; cuando haya traducciones,
 * reemplazar por browser.i18n.getUILanguage() (las notas de versión ya vienen en inglés y español).
 */
export const UI_LANG = 'es';
