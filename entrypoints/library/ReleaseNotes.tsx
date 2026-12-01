import type { ReactElement } from 'react';
import { DISTRIBUTION } from '@/lib/meta';
import { notesForLanguage, parseNotes } from '@/lib/versions';
import { useI18n } from '@/components/i18n';

/** Notas de una versión en el idioma de la interfaz, como texto (nunca HTML). */
export function ReleaseNotes({ notes }: { notes?: string }) {
  const { t, lang } = useI18n();
  if (!notes) return <p className="muted">{t('updates.noNotes')}</p>;
  const blocks = parseNotes(notesForLanguage(notes, lang));
  const out: ReactElement[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) out.push(<ul key={`ul${out.length}`}>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>);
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
  const { rich } = useI18n();
  const releaseLink = (c: React.ReactNode) => <a href={releaseUrl} target="_blank">{c}</a>;
  const key = DISTRIBUTION === 'chrome-web-store' ? 'updates.how.store'
    : DISTRIBUTION === 'firefox' ? 'updates.how.firefox'
    : 'updates.how.manual';
  return <p className="muted small-text">{rich(key, undefined, { release: releaseLink })}</p>;
}
