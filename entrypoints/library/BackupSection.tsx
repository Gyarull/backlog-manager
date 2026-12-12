import { useEffect, useState } from 'react';
import type { Notify } from './Notifications';
import { readRemoteMeta, restoreBackup, SYNC_LIMIT_BYTES, writeBackup } from '@/lib/cloudBackup';
import { backupStatusItem, settingsItem, type BackupStatus } from '@/lib/storage';
import type { Translator } from '@/lib/i18n';
import { useI18n } from '@/components/i18n';
import { errorMessage } from '@/components/errorMessage';

interface Props {
  canExport: boolean;
  onExport: () => void;
  onExportXlsx: () => void;
  onImport: (file?: File) => void;
  onStatus: Notify;
  onChanged: () => void;
}

/** "hace 5 min", "hace 3 h"… en el idioma de la interfaz. */
export const ago = (i: Pick<Translator, 't' | 'tn'>, at: number) => {
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return i.t('time.justNow');
  if (m < 60) return i.t('time.minutesAgo', { n: m });
  const h = Math.round(m / 60);
  return h < 48 ? i.t('time.hoursAgo', { n: h }) : i.tn('time.daysAgo', Math.round(h / 24));
};
const kb = (b: number) => `${Math.max(1, Math.round(b / 1024))} KB`;

export function BackupSection({ canExport, onExport, onExportXlsx, onImport, onStatus, onChanged }: Props) {
  const i = useI18n();
  const { t, tn, rich } = i;
  const [status, setStatus] = useState<BackupStatus | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [remote, setRemote] = useState<{ at: number; count: number } | null>(null);

  useEffect(() => {
    backupStatusItem.getValue().then(setStatus);
    settingsItem.getValue().then((s) => setEnabled(s.cloudBackup !== false));
    readRemoteMeta().then(setRemote).catch(() => setRemote(null));
    return backupStatusItem.watch(setStatus);
  }, []);

  const toggle = async () => {
    const s = await settingsItem.getValue();
    await settingsItem.setValue({ ...s, cloudBackup: !enabled });
    setEnabled(!enabled);
  };

  const describe = (s: BackupStatus): string => {
    switch (s.error) {
      case 'excede-limite': return t('backup.tooBig', { size: kb(s.bytes), limit: kb(SYNC_LIMIT_BYTES) });
      case 'pendiente-restaurar': return t('backup.pendingRestore');
      case 'desactivado': return t('backup.disabled');
      default: return s.error ?? t('backup.unknownError');
    }
  };

  const backupNow = async () => {
    const s = await writeBackup();
    setRemote(await readRemoteMeta().catch(() => null));
    onStatus(s.ok ? t('backup.saved') : t('backup.failed', { reason: describe(s) }), { error: !s.ok });
  };

  const restore = async () => {
    try {
      onStatus(tn('backup.restored', await restoreBackup()));
      onChanged();
    } catch (e) {
      onStatus(t('backup.restoreError', { error: errorMessage(i, e) }), { error: true });
    }
  };

  return (
    <div>
      <h2>{t('backup.title')}</h2>
      <p className="muted">{rich('backup.explain')}</p>

      <label className="check">
        <input type="checkbox" checked={enabled} onChange={toggle} />
        {t('backup.auto')}
      </label>
      {enabled && status && (
        <p className={`backup-state ${status.ok ? 'ok' : 'warn'}`}>
          {status.ok
            ? <>✓ {t('backup.state', { ago: ago(i, status.at), games: tn('common.games', status.count), size: kb(status.bytes), limit: kb(SYNC_LIMIT_BYTES) })}
              {!!status.trimmed && <><br />ⓘ {t('backup.trimmed', { n: status.trimmed })}</>}</>
            : <>⚠ {describe(status)}</>}
        </p>
      )}

      <div className="actions">
        {enabled && <button className="ghost small" onClick={backupNow}>{t('backup.now')}</button>}
        {remote && remote.count > 0 && (
          <button className="ghost small" onClick={restore}
            title={t('backup.remoteHelp', { ago: ago(i, remote.at), games: tn('common.games', remote.count) })}>
            {t('backup.restore')}
          </button>
        )}
        <button className="ghost small" onClick={onExport} disabled={!canExport} title={t('backup.exportHelp')}>⭳ {t('backup.export')}</button>
        <button className="ghost small" onClick={onExportXlsx} disabled={!canExport} title={t('export.backupHelp')}>⭳ {t('export.backupButton')}</button>
        <label className="ghost btn small" title={t('backup.importHelp')}>
          ⭱ {t('backup.import')}
          <input type="file" accept="application/json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
        </label>
      </div>
    </div>
  );
}
