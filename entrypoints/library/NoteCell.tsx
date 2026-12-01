import { useState } from 'react';
import { useI18n } from '@/components/i18n';

/**
 * Nota en una línea (con la nota completa como tooltip).
 * Click → se expande a un cuadro de texto; al salir se guarda y vuelve a comprimirse.
 * Escape cancela; Ctrl+Enter guarda.
 */
export function NoteCell({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <div className={`note-view ${value ? '' : 'empty'}`} title={value || undefined} tabIndex={0}
        onClick={() => setEditing(true)} onKeyDown={(e) => e.key === 'Enter' && setEditing(true)}>
        {value || t('notes.add')}
      </div>
    );
  }

  const finish = (v: string) => {
    setEditing(false);
    if (v.trim() !== value) onSave(v.trim());
  };
  return (
    <textarea
      className="note-edit"
      autoFocus
      defaultValue={value}
      rows={Math.min(8, Math.max(2, Math.ceil(value.length / 40)))}
      onFocus={(e) => e.currentTarget.setSelectionRange(value.length, value.length)}
      onBlur={(e) => finish(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setEditing(false);
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.blur();
      }}
      placeholder={t('notes.placeholder')}
    />
  );
}
