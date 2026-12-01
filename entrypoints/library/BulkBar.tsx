import type { BulkOp } from '@/lib/bulk';
import type { Taxonomy } from '@/lib/types';
import { useI18n } from '@/components/i18n';

interface Props {
  count: number;
  totalFiltered: number;
  taxonomy: Taxonomy;
  onSelectAllFiltered: () => void;
  onClear: () => void;
  onApply: (op: BulkOp) => void;
}

/** Barra de acciones para los juegos seleccionados. Cada desplegable aplica al elegir y vuelve a su estado inicial. */
export function BulkBar({ count, totalFiltered, taxonomy, onSelectAllFiltered, onClear, onApply }: Props) {
  const { t, tn } = useI18n();
  const pick = (type: BulkOp['type']) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    e.target.selectedIndex = 0;
    if (value !== '__') onApply({ type, value } as BulkOp);
  };
  return (
    <div className="bulk-bar">
      <b>{tn('bulk.selected', count)}</b>
      {count < totalFiltered && (
        <button className="link-btn" onClick={onSelectAllFiltered}>{t('bulk.selectAllFiltered', { n: totalFiltered })}</button>
      )}
      <span className="spacer" />
      <select defaultValue="__" onChange={pick('estado')} aria-label={t('bulk.changeStatus')}>
        <option value="__" disabled>{t('bulk.changeStatus')}…</option>
        {taxonomy.estados.map((e) => <option key={e.name} value={e.name}>{e.name}</option>)}
        <option value="">{t('common.unclassified')}</option>
      </select>
      <select defaultValue="__" onChange={pick('addRol')} aria-label={t('bulk.addRole')}>
        <option value="__" disabled>{t('bulk.addRole')}…</option>
        {taxonomy.roles.map((r) => <option key={r.name} value={r.name} title={r.desc}>{r.name}</option>)}
      </select>
      <select defaultValue="__" onChange={pick('removeRol')} aria-label={t('bulk.removeRole')}>
        <option value="__" disabled>{t('bulk.removeRole')}…</option>
        {taxonomy.roles.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
      </select>
      <button className="ghost small" onClick={onClear}>{t('bulk.clear')}</button>
    </div>
  );
}
