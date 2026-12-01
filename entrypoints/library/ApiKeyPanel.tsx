import { useEffect, useState } from 'react';
import { settingsItem } from '@/lib/storage';
import { useI18n } from '@/components/i18n';

export function ApiKeyPanel({ onSaved }: { onSaved: (msg: string) => void }) {
  const { t, rich } = useI18n();
  const [key, setKey] = useState('');
  const [profile, setProfile] = useState('');

  useEffect(() => {
    settingsItem.getValue().then((s) => { setKey(s.apiKey ?? ''); setProfile(s.profile ?? ''); });
  }, []);

  const save = async () => {
    const s = await settingsItem.getValue();
    await settingsItem.setValue({ ...s, apiKey: key.trim() || undefined, profile: profile.trim() || undefined });
    onSaved(key.trim() ? t('apiKey.saved') : t('apiKey.cleared'));
  };

  const apiKeyLink = (c: React.ReactNode) => <a href="https://steamcommunity.com/dev/apikey" target="_blank">{c}</a>;

  return (
    <section className="panel">
      <h2>{t('apiKey.title')}</h2>
      <p>{rich('apiKey.intro')}</p>
      <h3>{t('apiKey.howTo')}</h3>
      <ol>
        <li>{rich('apiKey.step1', undefined, { link: apiKeyLink })}</li>
        <li>{rich('apiKey.step2')}</li>
        <li>{t('apiKey.step3')}</li>
        <li>{t('apiKey.step4')}</li>
        <li>{rich('apiKey.step5')}</li>
      </ol>
      <p className="muted">{t('apiKey.privacy')}</p>
      <div className="form">
        <label>{t('apiKey.key')}<input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={t('apiKey.keyPlaceholder')} /></label>
        <label>{t('apiKey.profile')}<input value={profile} onChange={(e) => setProfile(e.target.value)} placeholder={t('apiKey.profilePlaceholder')} /></label>
        <button onClick={save}>{t('common.save')}</button>
      </div>
    </section>
  );
}
