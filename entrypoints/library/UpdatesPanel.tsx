import { useEffect, useState } from 'react';
import { checkForUpdate, compareVersions, lastUpdateCheck, type UpdateInfo } from '@/lib/updates';
import { DISTRIBUTION, META } from '@/lib/meta';
import { useI18n } from '@/components/i18n';
import { ago } from './BackupSection';
import { HowToUpdate, ReleaseNotes } from './ReleaseNotes';

const AUTO_UPDATE_KEY = {
  firefox: 'updates.auto.firefox',
  'chrome-web-store': 'updates.auto.store',
  manual: 'updates.auto.manual',
} as const;

type Result =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'up-to-date' }
  | { kind: 'available'; info: UpdateInfo }
  | { kind: 'error'; message: string };

export function UpdatesPanel() {
  const i = useI18n();
  const { t, rich } = i;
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
      <h2>{t('updates.title')}</h2>
      <p>
        {rich('updates.current', { version: current })}{' '}
        <span className="muted">
          {last?.checkedAt ? t('updates.lastCheck', { ago: ago(i, last.checkedAt) }) : t('updates.neverChecked')}
          {' '}{t(AUTO_UPDATE_KEY[DISTRIBUTION])}
        </span>
      </p>

      <div className="actions">
        <button className="small" onClick={check} disabled={result.kind === 'checking'}>
          {result.kind === 'checking' ? t('updates.checking') : t('updates.check')}
        </button>
        <a className="btn ghost small" href={`${META.repo}/blob/main/CHANGELOG.md`} target="_blank">{t('updates.changelog')}</a>
      </div>

      {result.kind === 'up-to-date' && <p className="backup-state ok">✓ {t('updates.upToDate')}</p>}
      {result.kind === 'error' && <p className="backup-state warn">⚠ {t('updates.checkFailed', { error: result.message })}</p>}

      {info ? (
        <div className="update-box">
          <h3>🆕 {t('updates.whatsNew', { version: info.version })}</h3>
          <ReleaseNotes notes={info.notes} />
          <HowToUpdate releaseUrl={info.url} />
        </div>
      ) : currentNotes ? (
        <details className="update-box">
          <summary>{t('updates.yourVersionNotes', { version: current })}</summary>
          <ReleaseNotes notes={currentNotes} />
        </details>
      ) : null}
    </section>
  );
}
