import { useEffect, useState } from 'react';
import { settingsItem } from '@/lib/storage';
import type { Settings } from '@/lib/types';
import { useI18n } from '@/components/i18n';

/** Opciones de "¿Qué juego hoy?": el minijuego de cartas y el asistente se pueden apagar. */
export function MoodOptionsPanel() {
  const { t } = useI18n();
  const [cardGame, setCardGame] = useState(true);
  const [chatBot, setChatBot] = useState(true);
  useEffect(() => {
    const apply = (s: Settings | null) => { setCardGame(s?.cardGame !== false); setChatBot(s?.chatBot !== false); };
    settingsItem.getValue().then(apply);
    return settingsItem.watch(apply);
  }, []);
  const toggle = async (key: 'cardGame' | 'chatBot', value: boolean) => {
    const s = await settingsItem.getValue();
    await settingsItem.setValue({ ...s, [key]: value });
  };
  return (
    <section className="panel">
      <h2>{t('moodOpts.title')}</h2>
      <label className="check">
        <input type="checkbox" checked={cardGame} onChange={() => toggle('cardGame', !cardGame)} />
        {t('moodOpts.cardGame')}
      </label>
      <p className="muted small-text">{t('moodOpts.cardGameHelp')}</p>
      <label className="check">
        <input type="checkbox" checked={chatBot} onChange={() => toggle('chatBot', !chatBot)} />
        {t('moodOpts.chatBot')}
      </label>
      <p className="muted small-text">{t('moodOpts.chatBotHelp')}</p>
    </section>
  );
}
