import { useEffect, useState } from 'react';
import { checkForUpdate, dismissUpdate, type UpdateInfo } from '@/lib/updates';
import { useI18n } from '@/components/i18n';
import { HowToUpdate, ReleaseNotes } from './ReleaseNotes';

/** Aviso de versión nueva (una consulta por día como máximo a GitHub). */
export function UpdateBanner() {
  const { t, rich } = useI18n();
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [open, setOpen] = useState(false);
  const current = browser.runtime.getManifest().version;

  useEffect(() => { checkForUpdate(current).then(setUpdate).catch(() => {}); }, [current]);
  if (!update) return null;

  return (
    <div className="notice update column">
      <div className="row">
        <span>🆕 {rich('updates.banner', { version: update.version, current })}</span>
        <button className="small" onClick={() => setOpen((o) => !o)}>{open ? t('updates.hideNotes') : t('updates.showNotes')}</button>
        <button className="ghost small" onClick={async () => { await dismissUpdate(update.version); setUpdate(null); }}>{t('updates.later')}</button>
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
