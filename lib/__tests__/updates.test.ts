import { describe, expect, it } from 'vitest';
import {
  changelogSection, compareVersions, firefoxUpdatesJson, notesForLanguage, parseLatestRelease, parseNotes,
} from '../versions';

const CHANGELOG = `# Novedades

## [0.1.8] - 2026-11-30

- Novedades **dentro** de la extensión.
- Ver [la guía](https://x).

## [0.1.7] - 2026-11-30

- Estrellas.
`;

describe('notas de cambios', () => {
  it('extrae la sección de una versión del CHANGELOG', () => {
    expect(changelogSection(CHANGELOG, '0.1.8')).toBe('- Novedades **dentro** de la extensión.\n- Ver [la guía](https://x).');
    expect(changelogSection(CHANGELOG, '0.1.7')).toBe('- Estrellas.');
    expect(changelogSection(CHANGELOG, '9.9.9')).toBeNull();
  });

  it('convierte markdown simple en texto plano, sin HTML', () => {
    expect(parseNotes('### Nuevo\n- **Uno** con `código`\n- Ver [link](https://x)\n\n<b>texto</b>')).toEqual([
      { type: 'h', text: 'Nuevo' },
      { type: 'li', text: 'Uno con código' },
      { type: 'li', text: 'Ver link' },
      { type: 'p', text: '<b>texto</b>' }, // se mostrará como texto literal
    ]);
  });

  it('elige el idioma en notas bilingües y cae a inglés', () => {
    const bi = '### English\n- Stars.\n\n### Español\n- Estrellas.';
    expect(notesForLanguage(bi, 'es')).toBe('- Estrellas.');
    expect(notesForLanguage(bi, 'es-AR')).toBe('- Estrellas.');
    expect(notesForLanguage(bi, 'en-US')).toBe('- Stars.');
    expect(notesForLanguage(bi, 'pt-BR')).toBe('- Stars.');
    expect(notesForLanguage('- Nota vieja sin idiomas.', 'es')).toBe('- Nota vieja sin idiomas.');
  });

  it('la Release trae las notas y deja afuera las instrucciones de instalación', () => {
    const r = parseLatestRelease({ tag_name: 'v0.1.8', html_url: 'u', body: '- Uno\n- Dos\n\n---\n\n## Cómo instalar\n- ...' }, 'fb');
    expect(r?.notes).toBe('- Uno\n- Dos');
  });
});

describe('versiones', () => {
  it('compara numéricamente, no como texto', () => {
    expect(compareVersions('0.1.10', '0.1.9')).toBeGreaterThan(0);
    expect(compareVersions('v0.2.0', '0.1.99')).toBeGreaterThan(0);
    expect(compareVersions('0.1.2', '0.1.2')).toBe(0);
    expect(compareVersions('0.1', '0.1.1')).toBeLessThan(0);
  });

  it('lee la última Release de GitHub e ignora borradores y prereleases', () => {
    expect(parseLatestRelease({ tag_name: 'v0.1.3', html_url: 'https://x/r' }, 'fb')).toEqual({ version: '0.1.3', url: 'https://x/r' });
    expect(parseLatestRelease({ tag_name: 'v0.2.0', prerelease: true }, 'fb')).toBeNull();
    expect(parseLatestRelease({ message: 'Not Found' }, 'fb')).toBeNull();
  });

  it('arma el manifiesto de actualizaciones de Firefox', () => {
    const j = firefoxUpdatesJson('backlog-manager@gyarull', '0.1.3', 'https://github.com/Gyarull/backlog-manager');
    expect(j.addons['backlog-manager@gyarull']!.updates[0]).toEqual({
      version: '0.1.3',
      update_link: 'https://github.com/Gyarull/backlog-manager/releases/download/v0.1.3/backlog-manager-firefox.xpi',
    });
  });
});
