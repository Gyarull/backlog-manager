import { useState } from 'react';
import { wipeAllData } from '@/lib/cloudBackup';
import { confirmWordOk } from '@/lib/configSearch';
import { useI18n } from '@/components/i18n';
import { errorMessage } from '@/components/errorMessage';

/** Borra las preferencias de vista guardadas por la página (filtros, orden…) y vuelve a empezar. */
function restart() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('bm:')) localStorage.removeItem(k);
  } catch { /* sin localStorage */ }
  location.reload();
}

/**
 * Confirmación de "Borrar mis datos". Nunca borra sin escribir la palabra (BORRAR / DELETE) y este clic. Ofrece exportar antes y,
 * marcado por defecto, borrar también el respaldo en la nube (si no, al volver a vincular se ofrecería restaurarlo).
 */
export function WipeConfirm({ onCancel, onExport }: { onCancel: () => void; onExport?: () => void }) {
  const i = useI18n();
  const { t, rich } = i;
  const [cloud, setCloud] = useState(true);
  const [typed, setTyped] = useState('');
  const word = t('wipe.typeWord');
  const ok = confirmWordOk(typed, word);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const wipe = async () => {
    if (!ok) return;
    setBusy(true);
    setError('');
    try { await wipeAllData({ cloud }); restart(); } catch (e) { setError(errorMessage(i, e)); setBusy(false); }
  };
  return (
    <div className="confirm wipe-confirm" role="alertdialog" aria-label={t('wipe.title')}>
      <p>{t('wipe.what')}</p>
      {onExport && <button className="link-btn" onClick={onExport}>{t('wipe.exportFirst')}</button>}
      <label className="check">
        <input type="checkbox" checked={cloud} onChange={() => setCloud((v) => !v)} />
        {t('wipe.cloud')}
      </label>
      <p className="muted small-text">{t(cloud ? 'wipe.cloudOnHelp' : 'wipe.cloudOffHelp')}</p>
      <label className="wipe-word">
        <span>{rich('wipe.typeHelp', { word })}</span>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} aria-label={word}
          onKeyDown={(e) => { if (e.key === 'Enter') void wipe(); }} />
      </label>
      {error && <p className="error">{error}</p>}
      <div className="actions">
        <button className="danger small" onClick={wipe} disabled={busy || !ok}>{t('wipe.confirm')}</button>
        <button className="ghost small" onClick={onCancel} disabled={busy}>{t('common.cancel')}</button>
      </div>
    </div>
  );
}

/** Al final de ⚙ → Avanzado, bajo "Zona peligrosa": "Borrar mis datos" para empezar de cero. */
export function WipeSection({ onExport, canExport }: { onExport: () => void; canExport: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <section className="panel danger-zone">
      <p className="danger-label">⚠ {t('wipe.danger')}</p>
      <h2>{t('wipe.title')}</h2>
      <p className="muted small-text">{t('wipe.help')}</p>
      {open
        ? <WipeConfirm onCancel={() => setOpen(false)} onExport={canExport ? onExport : undefined} />
        : <button className="ghost small danger-text" onClick={() => setOpen(true)}>{t('wipe.open')}</button>}
    </section>
  );
}
