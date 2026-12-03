import { useEffect, useState } from 'react';
import { DAILY_MAX, IDLE_DAYS, STARTED_DAYS } from '@/lib/reminders';
import { settingsItem } from '@/lib/storage';
import { inProgressName, playingEstado } from '@/lib/taxonomy';
import type { Settings, Taxonomy } from '@/lib/types';
import { useI18n } from '@/components/i18n';

/** Opciones de los recordatorios de estado: activarlos y elegir qué estado significa "jugando". */
export function RemindersPanel({ taxonomy }: { taxonomy: Taxonomy }) {
  const { t } = useI18n();
  const [s, setS] = useState<Settings>({});
  useEffect(() => {
    settingsItem.getValue().then(setS);
    return settingsItem.watch((v) => setS(v ?? {}));
  }, []);
  const save = async (patch: Partial<Settings>) => {
    const cur = await settingsItem.getValue();
    await settingsItem.setValue({ ...cur, ...patch });
  };
  const enabled = s.reminders !== false;
  const detected = inProgressName(taxonomy);
  const playing = playingEstado(taxonomy, s.playingEstado);
  // Valor del select: '' = automático (lo detectado por nombre).
  const value = s.playingEstado && playing === s.playingEstado ? s.playingEstado : '';

  return (
    <section className="panel">
      <h2>{t('reminders.title')}</h2>
      <label className="check">
        <input type="checkbox" checked={enabled} onChange={() => save({ reminders: !enabled })} />
        {t('reminders.enable')}
      </label>
      <p className="muted small-text">{t('reminders.help', { started: STARTED_DAYS, idle: IDLE_DAYS, max: DAILY_MAX })}</p>
      <label className="check reminders-playing">
        {t('reminders.playingLabel')}
        <select value={value} onChange={(e) => save({ playingEstado: e.target.value || undefined })} disabled={!enabled}>
          <option value="">{detected ? t('reminders.auto', { estado: detected }) : t('reminders.pick')}</option>
          {taxonomy.estados.map((e) => <option key={e.name} value={e.name}>{e.name}</option>)}
        </select>
      </label>
      {enabled && !playing && <p className="error small-text">{t('reminders.noPlaying')}</p>}
    </section>
  );
}
