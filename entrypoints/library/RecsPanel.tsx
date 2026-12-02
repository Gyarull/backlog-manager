import { useEffect, useState } from 'react';
import { settingsItem } from '@/lib/storage';
import { useI18n } from '@/components/i18n';

/** Opciones del panel de parecidos que aparece en la tienda. */
export function RecsPanel() {
  const { t } = useI18n();
  const [hideAdult, setHideAdult] = useState(true);
  useEffect(() => {
    settingsItem.getValue().then((s) => setHideAdult(s.hideAdult !== false));
    return settingsItem.watch((s) => setHideAdult(s?.hideAdult !== false));
  }, []);
  const toggle = async () => {
    const s = await settingsItem.getValue();
    await settingsItem.setValue({ ...s, hideAdult: !hideAdult });
  };
  return (
    <section className="panel">
      <h2>{t('recs.title')}</h2>
      <label className="check">
        <input type="checkbox" checked={hideAdult} onChange={toggle} />
        {t('recs.hideAdult')}
      </label>
      <p className="muted small-text">{t('recs.hideAdultHelp')}</p>
    </section>
  );
}
