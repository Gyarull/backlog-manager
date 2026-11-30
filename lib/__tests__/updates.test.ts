import { describe, expect, it } from 'vitest';
import { compareVersions, firefoxUpdatesJson, parseLatestRelease } from '../versions';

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
