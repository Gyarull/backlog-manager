import type { BulkOp } from '@/lib/bulk';
import type { Taxonomy } from '@/lib/types';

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
  const pick = (type: BulkOp['type']) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    e.target.selectedIndex = 0;
    if (value !== '__') onApply({ type, value } as BulkOp);
  };
  return (
    <div className="bulk-bar">
      <b>{count} {count === 1 ? 'seleccionado' : 'seleccionados'}</b>
      {count < totalFiltered && (
        <button className="link-btn" onClick={onSelectAllFiltered}>Seleccionar los {totalFiltered} filtrados</button>
      )}
      <span className="spacer" />
      <select defaultValue="__" onChange={pick('estado')} aria-label="Cambiar estado">
        <option value="__" disabled>Cambiar estado…</option>
        {taxonomy.estados.map((e) => <option key={e.name} value={e.name}>{e.name}</option>)}
        <option value="">Sin clasificar</option>
      </select>
      <select defaultValue="__" onChange={pick('addRol')} aria-label="Agregar rol">
        <option value="__" disabled>Agregar rol…</option>
        {taxonomy.roles.map((r) => <option key={r.name} value={r.name} title={r.desc}>{r.name}</option>)}
      </select>
      <select defaultValue="__" onChange={pick('removeRol')} aria-label="Quitar rol">
        <option value="__" disabled>Quitar rol…</option>
        {taxonomy.roles.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
      </select>
      <button className="ghost small" onClick={onClear}>Deseleccionar</button>
    </div>
  );
}
