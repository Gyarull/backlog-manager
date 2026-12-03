import { useEffect, useState } from 'react';
import { settingsItem } from '@/lib/storage';
import { useI18n } from '@/components/i18n';

/** Opciones de "¿Qué juego hoy?": el minijuego de cartas se puede apagar si cansa. */
export function MoodOptionsPanel() {
  const { t } = useI18n();
  const [cardGame, setCardGame] = useState(true);
  useEffect(() => {
    settingsItem.getValue().then((s) => setCardGame(s.cardGame !== false));
    return settingsItem.watch((s) => setCardGame(s?.cardGame !== false));
  }, []);
  const toggle = async () => {
    const s = await settingsItem.getValue();
    await settingsItem.setValue({ ...s, cardGame: !cardGame });
  };
  return (
    <section className="panel">
      <h2>{t('moodOpts.title')}</h2>
      <label className="check">
        <input type="checkbox" checked={cardGame} onChange={toggle} />
        {t('moodOpts.cardGame')}
      </label>
      <p className="muted small-text">{t('moodOpts.cardGameHelp')}</p>
    </section>
  );
}
