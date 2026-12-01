import { LINKS, META } from '@/lib/meta';
import { useI18n } from '@/components/i18n';

const authorLink = (c: React.ReactNode) => <a href={`https://github.com/${META.github}`} target="_blank">{c}</a>;

export function AboutPanel() {
  const { t, rich, lang } = useI18n();
  const version = browser.runtime.getManifest().version;
  return (
    <section className="panel">
      <h2>{t('about.title')}</h2>
      <p>
        <b>{META.name}</b> v{version} · {rich('about.createdBy', { author: META.author }, { author: authorLink })}{' '}
        {t('about.license')}
      </p>
      <div className="actions">
        <a className="btn ghost small" href={LINKS.featureRequest} target="_blank">💡 {t('about.suggest')}</a>
        <a className="btn ghost small" href={LINKS.bugReport} target="_blank">🐞 {t('about.bug')}</a>
        <a className="btn ghost small" href={LINKS.repo} target="_blank">{t('about.code')}</a>
        {META.cafecito && <a className="btn small" href={META.cafecito} target="_blank">☕ {t('about.cafecito')}</a>}
      </div>
      <p className="muted small-text">
        {t('about.privacyNote')} · <a href={LINKS.privacy[lang]} target="_blank">{t('about.privacy')}</a>
      </p>
    </section>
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
