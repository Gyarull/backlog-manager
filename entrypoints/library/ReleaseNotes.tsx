import type { ReactElement } from 'react';
import { DISTRIBUTION, UI_LANG } from '@/lib/meta';
import { notesForLanguage, parseNotes } from '@/lib/versions';

/** Notas de una versión en el idioma de la interfaz, como texto (nunca HTML). */
export function ReleaseNotes({ notes }: { notes?: string }) {
  if (!notes) return <p className="muted">Esta versión no tiene notas.</p>;
  const blocks = parseNotes(notesForLanguage(notes, UI_LANG));
  const out: ReactElement[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) out.push(<ul key={`ul${out.length}`}>{items.map((t, i) => <li key={i}>{t}</li>)}</ul>);
    items = [];
  };
  for (const b of blocks) {
    if (b.type === 'li') { items.push(b.text); continue; }
    flush();
    out.push(b.type === 'h' ? <h4 key={out.length}>{b.text}</h4> : <p key={out.length}>{b.text}</p>);
  }
  flush();
  return <div className="release-notes">{out}</div>;
}

/** Cómo actualizar, según cómo se instaló. En Firefox no se puede instalar desde la extensión (lo bloquea el navegador). */
export function HowToUpdate({ releaseUrl }: { releaseUrl: string }) {
  if (DISTRIBUTION === 'chrome-web-store') {
    return (
      <p className="muted small-text">
        El navegador la instala solo desde la Chrome Web Store. Cada versión pasa por la revisión de Google, así que
        puede tardar unos días en llegar.
      </p>
    );
  }
  if (DISTRIBUTION === 'firefox') {
    return (
      <p className="muted small-text">
        Firefox la instala solo en las próximas horas. Para hacerlo ya: abrí <code>about:addons</code> → ⚙ →
        <b> Buscar actualizaciones</b>. También podés descargarla desde <a href={releaseUrl} target="_blank">la página de la versión</a>
        {' '}(tocá <code>backlog-manager-firefox.xpi</code> y aceptá).
      </p>
    );
  }
  return (
    <p className="muted small-text">
      Descargá <code>backlog-manager-chrome.zip</code> desde <a href={releaseUrl} target="_blank">la página de la versión</a>,
      reemplazá el contenido de la carpeta de la extensión y tocá ↻ Recargar en la página de extensiones.
    </p>
  );
}
