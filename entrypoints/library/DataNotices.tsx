import { useEffect, useState } from 'react';
import { countClassified } from '@/lib/backup';
import { readRemoteMeta, restoreBackup } from '@/lib/cloudBackup';
import { noticeSeenItem, restoreDismissedItem, trackingItem } from '@/lib/storage';
import { useI18n } from '@/components/i18n';
import { ago } from './BackupSection';

interface Props {
  onRestored: (msg: string) => void;
  onOpenConfig: () => void;
}

/**
 * Avisos sobre los datos: ofrecer restaurar si la extensión está vacía y hay un respaldo,
 * y explicar una vez cómo se guardan los datos.
 */
export function DataNotices({ onRestored, onOpenConfig }: Props) {
  const i = useI18n();
  const { t, tn, rich } = i;
  const [remote, setRemote] = useState<{ at: number; count: number } | null>(null);
  const [showNotice, setShowNotice] = useState(false);

  useEffect(() => {
    (async () => {
      const [tracking, dismissed, seen] = await Promise.all([
        trackingItem.getValue(), restoreDismissedItem.getValue(), noticeSeenItem.getValue(),
      ]);
      const meta = await readRemoteMeta().catch(() => null);
      if (countClassified(tracking) === 0 && meta && meta.count > 0 && meta.at !== dismissed) setRemote(meta);
      setShowNotice(!seen);
    })();
  }, []);

  if (remote) {
    return (
      <div className="notice restore">
        <span>🔄 {rich('notices.remoteFound', { ago: ago(i, remote.at), games: tn('common.games', remote.count) })}</span>
        <button className="small" onClick={async () => {
          const n = await restoreBackup();
          setRemote(null);
          onRestored(tn('notices.restored', n));
        }}>{t('notices.restore')}</button>
        <button className="ghost small" onClick={async () => { await restoreDismissedItem.setValue(remote.at); setRemote(null); }}>
          {t('notices.startFresh')}
        </button>
      </div>
    );
  }

  if (showNotice) {
    return (
      <div className="notice">
        <span>📦 {rich('notices.howDataIsStored')}</span>
        <button className="ghost small" onClick={() => { onOpenConfig(); }}>{t('notices.seeOptions')}</button>
        <button className="small" onClick={async () => { await noticeSeenItem.setValue(true); setShowNotice(false); }}>{t('notices.gotIt')}</button>
      </div>
    );
  }
  return null;
}
