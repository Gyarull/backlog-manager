import { LINKS, META } from '@/lib/meta';

export function AboutPanel() {
  const version = browser.runtime.getManifest().version;
  return (
    <section className="panel">
      <h2>Acerca de</h2>
      <p>
        <b>{META.name}</b> v{version} · creado por <a href={`https://github.com/${META.github}`} target="_blank">{META.author}</a>.
        Gratis y de código abierto (licencia MIT).
      </p>
      <div className="actions">
        <a className="btn ghost small" href={LINKS.featureRequest} target="_blank">💡 Sugerir una función</a>
        <a className="btn ghost small" href={LINKS.bugReport} target="_blank">🐞 Reportar un error</a>
        <a className="btn ghost small" href={LINKS.repo} target="_blank">Código en GitHub</a>
        {META.cafecito && <a className="btn small" href={META.cafecito} target="_blank">☕ Invitame un cafecito</a>}
      </div>
      <p className="muted small-text">
        No afiliado con Valve ni Steam. Tus datos quedan solo en este navegador · <a href={LINKS.privacy} target="_blank">Privacidad</a>
      </p>
    </section>
  );
}

/** Pie discreto con la autoría, visible en toda la biblioteca. */
export function Footer() {
  return (
    <footer className="footer muted">
      {META.name} · hecho por <a href={`https://github.com/${META.github}`} target="_blank">{META.author}</a>
      {' · '}<a href={LINKS.featureRequest} target="_blank">Sugerir una función</a>
      {META.cafecito && <>{' · '}<a href={META.cafecito} target="_blank">☕ Cafecito</a></>}
      {' · '}No afiliado con Valve
    </footer>
  );
}
