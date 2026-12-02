import { useRef, useState } from 'react';
import { useI18n } from '@/components/i18n';
import { NoteIcon } from '@/components/NoteIcon';
import { NOTE_MAX } from '@/lib/types';

/**
 * Nota como ícono: al pasar el mouse (o con foco) se lee completa en un tooltip;
 * click → cuadro flotante para editarla, con contador y botón para borrar.
 * Al salir se guarda; Escape cancela; Ctrl+Enter guarda.
 */
export function NoteCell({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [len, setLen] = useState(value.length);
  const area = useRef<HTMLTextAreaElement>(null);

  const open = () => { setLen(value.length); setEditing(true); };
  const finish = (v: string) => {
    setEditing(false);
    // El límite lo pone maxLength. Una nota vieja más larga no se recorta sola: se conserva hasta que la edites.
    const clean = v.trim();
    if (clean !== value) onSave(clean);
  };
  const clear = () => {
    const a = area.current;
    if (!a) return;
    a.value = '';
    setLen(0);
    a.focus();
  };

  return (
    <div className="note-cell">
      <button className={`note-btn ${value ? 'has-note' : ''}`} onClick={open}
        aria-label={value ? t('notes.edit') : t('notes.add')}>
        <NoteIcon filled={!!value} />
      </button>
      {!editing && (
        <div className={`note-tip ${value ? '' : 'empty'}`} role="tooltip">{value || t('notes.add')}</div>
      )}
      {editing && (
        // Al tocar "Borrar" el foco no sale del cuadro (si saliera, se guardaría y se cerraría).
        <div className="note-pop" onMouseDown={(e) => { if (e.target !== area.current) e.preventDefault(); }}>
          <textarea
            ref={area}
            className="note-edit"
            autoFocus
            defaultValue={value}
            maxLength={Math.max(NOTE_MAX, value.length)}
            rows={Math.min(10, Math.max(3, Math.ceil(value.length / 36)))}
            onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
            onInput={(e) => setLen(e.currentTarget.value.length)}
            onBlur={(e) => finish(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditing(false);
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.blur();
            }}
            placeholder={t('notes.placeholder')}
          />
          <div className="note-bar">
            <span className={`muted ${len > NOTE_MAX ? 'over' : ''}`}>{t('notes.count', { n: len, max: NOTE_MAX })}</span>
            <button type="button" className="ghost small" onClick={clear} disabled={!len}>✕ {t('notes.clear')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
