import { useEffect, useState } from 'react';
import { checkForUpdate, dismissUpdate, type UpdateInfo } from '@/lib/updates';
import { HowToUpdate, ReleaseNotes } from './ReleaseNotes';

/** Aviso de versión nueva (una consulta por día como máximo a GitHub). */
export function UpdateBanner() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [open, setOpen] = useState(false);
  const current = browser.runtime.getManifest().version;

  useEffect(() => { checkForUpdate(current).then(setUpdate).catch(() => {}); }, [current]);
  if (!update) return null;

  return (
    <div className="notice update column">
      <div className="row">
        <span>🆕 Hay una versión nueva de Backlog Manager: <b>v{update.version}</b> (tenés la v{current}).</span>
        <button className="small" onClick={() => setOpen((o) => !o)}>{open ? 'Ocultar novedades' : 'Ver novedades'}</button>
        <button className="ghost small" onClick={async () => { await dismissUpdate(update.version); setUpdate(null); }}>Más tarde</button>
      </div>
      {open && (
        <>
          <ReleaseNotes notes={update.notes} />
          <HowToUpdate releaseUrl={update.url} />
        </>
      )}
    </div>
  );
}
