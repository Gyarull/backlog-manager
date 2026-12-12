import { LINKS, META } from '@/lib/meta';
import { useI18n } from '@/components/i18n';

const authorLink = (c: React.ReactNode) => <a href={`https://github.com/${META.github}`} target="_blank">{c}</a>;

/** "Acerca de": franja fija al pie de ⚙, fuera de las categorías, siempre a la vista. */
export function AboutStrip() {
  const { t, rich, lang } = useI18n();
  const version = browser.runtime.getManifest().version;
  return (
    <div className="about-strip" aria-label={t('about.title')}>
      <p>
        <b>{META.name}</b> v{version} · {rich('about.createdBy', { author: META.author }, { author: authorLink })}{' '}
        {t('about.license')}
      </p>
      <p className="about-links">
        <a href={LINKS.featureRequest} target="_blank">💡 {t('about.suggest')}</a>
        <a href={LINKS.bugReport} target="_blank">🐞 {t('about.bug')}</a>
        <a href={LINKS.repo} target="_blank">{t('about.code')}</a>
        {META.cafecito && <a href={META.cafecito} target="_blank">☕ {t('about.cafecito')}</a>}
        <a href={LINKS.privacy[lang]} target="_blank" title={t('about.privacyNote')}>{t('about.privacy')}</a>
      </p>
    </div>
  );
}

/** Pie discreto con la autoría, visible en toda la biblioteca. */
export function Footer() {
  const { t, rich } = useI18n();
  return (
    <footer className="footer muted">
      {META.name} · {rich('footer.madeBy', { author: META.author }, { author: authorLink })}
      {' · '}<a href={LINKS.featureRequest} target="_blank">{t('about.suggest')}</a>
      {META.cafecito && <>{' · '}<a href={META.cafecito} target="_blank">☕ Cafecito</a></>}
      {' · '}{t('footer.notAffiliated')}
    </footer>
  );
}
