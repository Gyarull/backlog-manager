import { useEffect, useState } from 'react';
import { readRemoteMeta, restoreBackup, SYNC_LIMIT_BYTES, writeBackup } from '@/lib/cloudBackup';
import { backupStatusItem, settingsItem, type BackupStatus } from '@/lib/storage';

interface Props {
  canExport: boolean;
  onExport: () => void;
  onImport: (file?: File) => void;
  onStatus: (msg: string) => void;
  onChanged: () => void;
}

export const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'recién';
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  return h < 48 ? `hace ${h} h` : `hace ${Math.round(h / 24)} días`;
};
const kb = (b: number) => `${Math.max(1, Math.round(b / 1024))} KB`;

export function BackupSection({ canExport, onExport, onImport, onStatus, onChanged }: Props) {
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

  const backupNow = async () => {
    const s = await writeBackup();
    setRemote(await readRemoteMeta().catch(() => null));
    onStatus(s.ok ? 'Respaldo guardado en tu cuenta del navegador.' : `No se pudo respaldar: ${describe(s)}`);
  };

  const restore = async () => {
    try {
      onStatus(`Restaurados ${await restoreBackup()} juegos desde tu cuenta del navegador.`);
      onChanged();
    } catch (e) {
      onStatus(`Error al restaurar: ${e instanceof Error ? e.message : e}`);
    }
  };

  return (
    <div>
      <h3>Tus datos y el respaldo</h3>
      <p className="muted">
        Tus estados, roles y notas se guardan <b>en este navegador</b>. Además se respaldan en tu
        <b> cuenta del navegador</b> (Firefox Sync, Google o Microsoft) <b>si tenés activada la sincronización de
        complementos/extensiones</b>. Sin eso, <b>desinstalar la extensión los borra</b>: exportá un backup de vez en cuando.
        La biblioteca y las horas no hace falta respaldarlas: se vuelven a traer de Steam.
      </p>

      <label className="check">
        <input type="checkbox" checked={enabled} onChange={toggle} />
        Respaldar automáticamente en mi cuenta del navegador
      </label>
      {enabled && status && (
        <p className={`backup-state ${status.ok ? 'ok' : 'warn'}`}>
          {status.ok
            ? <>✓ Respaldado {ago(status.at)} · {status.count} juegos · {kb(status.bytes)} de {kb(SYNC_LIMIT_BYTES)}</>
            : <>⚠ {describe(status)}</>}
        </p>
      )}

      <div className="actions">
        {enabled && <button className="ghost small" onClick={backupNow}>Respaldar ahora</button>}
        {remote && remote.count > 0 && (
          <button className="ghost small" onClick={restore} title={`Respaldo ${ago(remote.at)} con ${remote.count} juegos`}>
            Restaurar desde mi cuenta
          </button>
        )}
        <button className="ghost small" onClick={onExport} disabled={!canExport} title="Descargar backup (.json)">⭳ Exportar</button>
        <label className="ghost btn small" title="Restaurar un backup (.json)">
          ⭱ Importar
          <input type="file" accept="application/json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
        </label>
      </div>
    </div>
  );
}

function describe(s: BackupStatus): string {
  switch (s.error) {
    case 'excede-limite': return `tus datos (${kb(s.bytes)}) superan el límite del navegador (${kb(SYNC_LIMIT_BYTES)}), probablemente por notas largas. Usá Exportar.`;
    case 'pendiente-restaurar': return 'hay un respaldo en tu cuenta y la extensión está vacía: restauralo antes de seguir.';
    case 'desactivado': return 'respaldo desactivado.';
    default: return s.error ?? 'error desconocido.';
  }
}
