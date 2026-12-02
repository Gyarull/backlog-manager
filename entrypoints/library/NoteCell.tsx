import { useState } from 'react';
import { useI18n } from '@/components/i18n';

/** Ícono de nota (hoja con renglones). currentColor: con nota usa el color de acento. */
const NoteIcon = ({ filled }: { filled: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 3h9l4 4v14H6z" fill={filled ? 'currentColor' : 'none'} fillOpacity={filled ? 0.18 : 0} />
    <path d="M15 3v4h4" />
    {filled ? <path d="M9 12h7M9 15.5h7M9 19h4" /> : <path d="M12.5 11v7M9 14.5h7" />}
  </svg>
);

/**
 * Nota como ícono: al pasar el mouse (o con foco) se lee completa en un tooltip;
 * click → cuadro flotante para editarla. Al salir se guarda; Escape cancela; Ctrl+Enter guarda.
 */
export function NoteCell({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);

  const finish = (v: string) => {
    setEditing(false);
    if (v.trim() !== value) onSave(v.trim());
  };

  return (
    <div className="note-cell">
      <button className={`note-btn ${value ? 'has-note' : ''}`} onClick={() => setEditing(true)}
        aria-label={value ? t('notes.edit') : t('notes.add')}>
        <NoteIcon filled={!!value} />
      </button>
      {!editing && (
        <div className={`note-tip ${value ? '' : 'empty'}`} role="tooltip">{value || t('notes.add')}</div>
      )}
      {editing && (
        <div className="note-pop">
          <textarea
            className="note-edit"
            autoFocus
            defaultValue={value}
            rows={Math.min(10, Math.max(3, Math.ceil(value.length / 36)))}
            onFocus={(e) => e.currentTarget.setSelectionRange(value.length, value.length)}
            onBlur={(e) => finish(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditing(false);
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.blur();
            }}
            placeholder={t('notes.placeholder')}
          />
        </div>
      )}
    </div>
  );
}
