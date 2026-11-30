import { useEffect, useState } from 'react';
import { countClassified } from '@/lib/backup';
import { readRemoteMeta, restoreBackup } from '@/lib/cloudBackup';
import { noticeSeenItem, restoreDismissedItem, trackingItem } from '@/lib/storage';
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
        <span>
          🔄 Encontré un respaldo en tu cuenta del navegador de <b>{ago(remote.at)}</b> con <b>{remote.count} juegos</b> clasificados.
        </span>
        <button className="small" onClick={async () => {
          const n = await restoreBackup();
          setRemote(null);
          onRestored(`Restaurados ${n} juegos con sus estados, roles y notas.`);
        }}>Restaurar</button>
        <button className="ghost small" onClick={async () => { await restoreDismissedItem.setValue(remote.at); setRemote(null); }}>
          Empezar de cero
        </button>
      </div>
    );
  }

  if (showNotice) {
    return (
      <div className="notice">
        <span>
          📦 <b>Tus estados, roles y notas se guardan en este navegador.</b> Se respaldan solos en tu cuenta del navegador si
          tenés la sincronización activada; si no, <b>desinstalar la extensión los borra</b>. Exportá un backup de vez en cuando.
        </span>
        <button className="ghost small" onClick={() => { onOpenConfig(); }}>Ver opciones</button>
        <button className="small" onClick={async () => { await noticeSeenItem.setValue(true); setShowNotice(false); }}>Entendido</button>
      </div>
    );
  }
  return null;
}
