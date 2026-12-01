import { settingsItem } from '@/lib/storage';
import type { LangSetting } from '@/lib/i18n';
import { useI18n } from '@/components/i18n';

/** Idioma de la interfaz. Los nombres de idioma van siempre en su propio idioma. */
export function LanguagePanel() {
  const { t, setting } = useI18n();
  const choose = async (language: LangSetting) => {
    const s = await settingsItem.getValue();
    await settingsItem.setValue({ ...s, language });
  };
  return (
    <section className="panel">
      <h2>{t('language.title')}</h2>
      <div className="form">
        <label>
          {t('language.label')}
          <select value={setting} onChange={(e) => choose(e.target.value as LangSetting)}>
            <option value="auto">{t('language.auto')}</option>
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
        </label>
      </div>
      <p className="muted small-text">{t('language.note')}</p>
    </section>
  );
}
