import { useRef, useState } from 'react';
import { useI18n } from '@/components/i18n';
import { NoteIcon } from '@/components/NoteIcon';
import { errorMessage } from '@/components/errorMessage';
import { send } from '@/lib/messages';
import { reviewFormUrl, reviewUrl } from '@/lib/reviews';
import { NOTE_MAX } from '@/lib/types';

/** Con notas largas el cuadro de edición se agranda. */
const WIDE_FROM = 300;

/**
 * Nota como ícono: al pasar el mouse (o con foco) se lee en un tooltip;
 * click → cuadro flotante para editarla, con contador y botón para borrar.
 * Al salir se guarda; Escape cancela; Ctrl+Enter guarda.
 *
 * Reseñas de Steam: si el juego tiene reseña, se puede importar a la nota (queda en el cuadro sin guardar: Esc la
 * deshace). Si es un juego propio sin reseña, "Pasar a reseña" abre la tienda con el formulario relleno; el usuario
 * elige 👍/👎 y publica. La extensión nunca publica.
 */
export function NoteCell({ appid, value, onSave, review, canReview, steamid }: {
  appid: number;
  value: string;
  onSave: (v: string) => void;
  /** Reseña del usuario en Steam, si tiene. */
  review?: { up: boolean };
  /** Juego propio: Steam solo deja reseñar lo que es tuyo (no lo de la familia). */
  canReview: boolean;
  steamid?: string;
}) {
  const i = useI18n();
  const { t } = i;
  const [editing, setEditing] = useState(false);
  const [len, setLen] = useState(value.length);
  const [breaks, setBreaks] = useState(0);
  const [msg, setMsg] = useState('');
  const [importing, setImporting] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const thumb = review?.up ? '👍' : '👎';

  const measure = (text: string) => { setLen(text.length); setBreaks(text.match(/\n/g)?.length ?? 0); };
  const open = () => { measure(value); setMsg(''); setEditing(true); };
  const finish = (v: string) => {
    setEditing(false);
    // El límite lo pone maxLength. Una nota vieja más larga no se recorta sola: se conserva hasta que la edites.
    const clean = v.trim();
    if (clean !== value) onSave(clean);
  };
  const setText = (text: string) => {
    const a = area.current;
    if (!a) return;
    a.value = text;
    measure(text);
    a.focus();
    a.setSelectionRange(0, 0);
    a.scrollTop = 0;
  };
  const clear = () => setText('');

  const importReview = async () => {
    setImporting(true);
    setMsg(t('notes.review.importing'));
    try {
      const r = await send({ type: 'reviewText', appid });
      if (!r.ok) setMsg(t('notes.review.importError', { error: errorMessage(i, r.error) }));
      else if (r.data === null) setMsg(t('notes.review.notFound'));
      else { setText(r.data); setMsg(t('notes.review.imported')); }
    } catch (e) {
      setMsg(t('notes.review.importError', { error: errorMessage(i, e) }));
    }
    setImporting(false);
  };

  const toReview = () => {
    // Se guarda primero: la página de la tienda lee la nota del almacenamiento (el texto no viaja en la URL).
    finish(area.current?.value ?? value);
    window.open(reviewFormUrl(appid), '_blank', 'noopener');
  };

  const hint = !review ? (canReview && value ? t('notes.review.none') : '')
    : value ? t('notes.review.also', { thumb }) : t('notes.review.has', { thumb });
  const wide = len > WIDE_FROM;

  return (
    <div className="note-cell">
      <button className={`note-btn ${value ? 'has-note' : ''} ${review ? 'has-review' : ''}`} onClick={open}
        aria-label={value ? t('notes.edit') : t('notes.add')}>
        <NoteIcon filled={!!value} />
        {review && <span className="review-dot" aria-hidden="true" />}
      </button>
      {!editing && (
        <div className={`note-tip ${value ? '' : 'empty'}`} role="tooltip">
          {value ? <div className="note-tip-text">{value}</div> : !review && t('notes.add')}
          {hint && <div className={`note-tip-hint ${value ? '' : 'solo'}`}>{hint}</div>}
        </div>
      )}
      {editing && (
        // Al tocar un botón el foco no sale del cuadro (si saliera, se guardaría y se cerraría).
        <div className={`note-pop ${wide ? 'wide' : ''}`} onMouseDown={(e) => { if (e.target !== area.current) e.preventDefault(); }}>
          {(review || canReview) && (
            <div className="note-review">
              {review && (
                <button type="button" className="ghost small" onClick={importReview} disabled={importing}>
                  ⤓ {t(len ? 'notes.review.replace' : 'notes.review.import')}
                </button>
              )}
              {!review && canReview && (
                <button type="button" className="ghost small" onClick={toReview} disabled={!len} title={t('notes.review.publishHelp')}>
                  ⤴ {t('notes.review.publish')}
                </button>
              )}
              {review && steamid && (
                <a className="small" href={reviewUrl(steamid, appid)} target="_blank" rel="noreferrer">
                  {t('notes.review.view', { thumb })}
                </a>
              )}
            </div>
          )}
          <textarea
            ref={area}
            className="note-edit"
            autoFocus
            defaultValue={value}
            maxLength={Math.max(NOTE_MAX, value.length)}
            rows={Math.min(16, Math.max(3, Math.ceil(len / (wide ? 52 : 36)) + breaks))}
            onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
            onInput={(e) => measure(e.currentTarget.value)}
            onBlur={(e) => finish(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditing(false);
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.blur();
            }}
            placeholder={t('notes.placeholder')}
          />
          {msg && <div className="note-msg muted" role="status">{msg}</div>}
          <div className="note-bar">
            <span className={`muted ${len > NOTE_MAX ? 'over' : ''}`}>{t('notes.count', { n: len, max: NOTE_MAX })}</span>
            <button type="button" className="ghost small" onClick={clear} disabled={!len}>✕ {t('notes.clear')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
