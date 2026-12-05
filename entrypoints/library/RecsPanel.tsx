import { useEffect, useState } from 'react';
import { settingsItem } from '@/lib/storage';
import type { Settings } from '@/lib/types';
import { useI18n } from '@/components/i18n';

/** Qué juegos no se recomiendan: +18 (activado por defecto) y los que requieren casco VR (desactivado por defecto). */
export function RecsPanel() {
  const { t } = useI18n();
  const [hideAdult, setHideAdult] = useState(true);
  const [hideVr, setHideVr] = useState(false);
  useEffect(() => {
    const apply = (s: Settings | null) => { setHideAdult(s?.hideAdult !== false); setHideVr(s?.hideVr === true); };
    settingsItem.getValue().then(apply);
    return settingsItem.watch(apply);
  }, []);
  const set = async (patch: Partial<Settings>) => {
    const s = await settingsItem.getValue();
    await settingsItem.setValue({ ...s, ...patch });
  };
  return (
    <section className="panel">
      <h2>{t('recs.title')}</h2>
      <label className="check">
        <input type="checkbox" checked={hideAdult} onChange={() => set({ hideAdult: !hideAdult })} />
        {t('recs.hideAdult')}
      </label>
      <p className="muted small-text">{t('recs.hideAdultHelp')}</p>
      <label className="check">
        <input type="checkbox" checked={hideVr} onChange={() => set({ hideVr: !hideVr })} />
        {t('recs.hideVr')}
      </label>
      <p className="muted small-text">{t('recs.hideVrHelp')}</p>
    </section>
  );
}
