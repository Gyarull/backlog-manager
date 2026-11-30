// Autoría y links del proyecto. Único lugar para cambiarlos.
export const META = {
  name: 'Backlog Manager',
  author: 'Guillermo Yarull',
  github: 'Gyarull',
  repo: 'https://github.com/Gyarull/backlog-manager',
  /** Completar con tu link de Cafecito (p.ej. https://cafecito.app/tu-usuario). Vacío = no se muestra. */
  cafecito: '',
} as const;

export const LINKS = {
  repo: META.repo,
  featureRequest: `${META.repo}/issues/new?template=feature_request.yml`,
  bugReport: `${META.repo}/issues/new?template=bug_report.yml`,
  discussions: `${META.repo}/discussions`,
  privacy: `${META.repo}/blob/main/PRIVACY.md`,
};
