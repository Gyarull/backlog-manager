import { useEffect, useState } from 'react';
import { checkForUpdate, compareVersions, lastUpdateCheck, type UpdateInfo } from '@/lib/updates';
import { DISTRIBUTION, META } from '@/lib/meta';
import { ago } from './BackupSection';
import { HowToUpdate, ReleaseNotes } from './ReleaseNotes';

const AUTO_UPDATE_TEXT = {
  firefox: ' Firefox instala las versiones nuevas solo.',
  'chrome-web-store': ' El navegador instala las versiones nuevas solo, desde la Chrome Web Store.',
  manual: ' En este navegador las versiones nuevas se instalan a mano.',
}[DISTRIBUTION];

type Result =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'up-to-date' }
  | { kind: 'available'; info: UpdateInfo }
  | { kind: 'error'; message: string };

export function UpdatesPanel() {
  const current = browser.runtime.getManifest().version;
  const [last, setLast] = useState<{ checkedAt: number; latest: UpdateInfo | null } | null>(null);
  const [result, setResult] = useState<Result>({ kind: 'idle' });

  useEffect(() => { lastUpdateCheck().then(setLast); }, []);

  const check = async () => {
    setResult({ kind: 'checking' });
    try {
      const info = await checkForUpdate(current, Date.now(), true);
      setLast(await lastUpdateCheck());
      setResult(info ? { kind: 'available', info } : { kind: 'up-to-date' });
    } catch (e) {
      setResult({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  };

  const known = last?.latest && compareVersions(last.latest.version, current) > 0 ? last.latest : null;
  const info = result.kind === 'available' ? result.info : result.kind === 'idle' ? known : null;
  // Notas de la versión instalada (si la última publicada es esta misma).
  const currentNotes = last?.latest && compareVersions(last.latest.version, current) === 0 ? last.latest.notes : undefined;

  return (
    <section className="panel">
      <h2>Actualizaciones</h2>
      <p>
        Tenés la <b>v{current}</b>.{' '}
        <span className="muted">
          {last?.checkedAt ? `Última búsqueda: ${ago(last.checkedAt)}.` : 'Todavía no se buscaron actualizaciones.'}
          {AUTO_UPDATE_TEXT}
        </span>
      </p>

      <div className="actions">
        <button className="small" onClick={check} disabled={result.kind === 'checking'}>
          {result.kind === 'checking' ? 'Buscando…' : 'Buscar actualizaciones'}
        </button>
        <a className="btn ghost small" href={`${META.repo}/blob/main/CHANGELOG.md`} target="_blank">Historial de cambios</a>
      </div>

      {result.kind === 'up-to-date' && <p className="backup-state ok">✓ Tenés la última versión.</p>}
      {result.kind === 'error' && <p className="backup-state warn">⚠ No se pudo buscar: {result.message}</p>}

      {info ? (
        <div className="update-box">
          <h3>🆕 Novedades de la v{info.version}</h3>
          <ReleaseNotes notes={info.notes} />
          <HowToUpdate releaseUrl={info.url} />
        </div>
      ) : currentNotes ? (
        <details className="update-box">
          <summary>Novedades de tu versión (v{current})</summary>
          <ReleaseNotes notes={currentNotes} />
        </details>
      ) : null}
    </section>
  );
}
