import { useState } from 'react';
import { addEntry, type Kind, names, removeEntry, renameEntry, setRolDesc, togglePendiente, usage } from '@/lib/taxonomy';
import { taxonomyItem, trackingItem } from '@/lib/storage';
import type { Taxonomy, Tracking } from '@/lib/types';

interface Props {
  taxonomy: Taxonomy;
  tracking: Record<number, Tracking>;
  onChange: () => void;
}

export function TaxonomyPanel({ taxonomy, tracking, onChange }: Props) {
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<void>) => {
    try { setError(''); await fn(); onChange(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };
  const add = (k: Kind, name: string) => run(async () => taxonomyItem.setValue(addEntry(taxonomy, k, name)));
  const rename = (k: Kind, from: string, to: string) => to.trim() !== from && run(async () => {
    const [t, tr] = renameEntry(taxonomy, tracking, k, from, to);
    await taxonomyItem.setValue(t);
    await trackingItem.setValue(tr);
  });
  // Confirmación en línea (evita borrar por un misclick).
  const [pending, setPending] = useState<{ k: Kind; name: string; moveTo: string } | null>(null);
  const confirmRemove = () => pending && run(async () => {
    const [t, tr] = removeEntry(taxonomy, tracking, pending.k, pending.name, pending.moveTo);
    await taxonomyItem.setValue(t);
    await trackingItem.setValue(tr);
    setPending(null);
  });

  const row = (k: Kind, name: string, extra?: React.ReactNode, below?: React.ReactNode) => {
    const n = usage(tracking, k, name);
    const others = names(taxonomy, k).filter((x) => x !== name);
    if (pending?.k === k && pending.name === name) {
      return (
        <li key={name} className="confirm">
          <span>¿Eliminar <b>{name}</b>?</span>
          {n > 0 && (
            <label className="check">
              Mover sus {n} juegos a
              <select value={pending.moveTo} onChange={(e) => setPending({ ...pending, moveTo: e.target.value })}>
                <option value="">{k === 'estado' ? 'Sin estado' : 'Solo quitarlo'}</option>
                {others.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
          )}
          <button className="danger small" onClick={confirmRemove}>Eliminar</button>
          <button className="ghost small" onClick={() => setPending(null)}>Cancelar</button>
        </li>
      );
    }
    return (
      <li key={name}>
        <input defaultValue={name} onBlur={(e) => rename(k, name, e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        {extra}
        <span className="muted">{n} juegos</span>
        <button className="ghost small" onClick={() => setPending({ k, name, moveTo: '' })} title="Eliminar">✕</button>
        {below}
      </li>
    );
  };

  return (
    <section className="panel">
      <h2>Estados y roles</h2>
      <p className="muted">
        Renombrar actualiza todos los juegos que lo usan. <b>Por jugar</b> marca los estados que todavía cuentan como
        pendientes: de ahí salen las sugerencias de "¿Qué juego hoy?" y el "Tenés N pendientes" del panel de la tienda.
      </p>
      {error && <p className="error">{error}</p>}
      <div className="cols">
        <div>
          <h3>Estados</h3>
          <ul className="taxo">
            {taxonomy.estados.map((e) => row('estado', e.name, (
              <label className="check" title="Cuenta como 'por jugar': entra en las sugerencias por mood y en el contador de pendientes del panel de la tienda.">
                <input type="checkbox" checked={e.pendiente} onChange={() => run(async () => taxonomyItem.setValue(togglePendiente(taxonomy, e.name)))} />
                por jugar
              </label>
            )))}
          </ul>
          <AddForm placeholder="Nuevo estado…" onAdd={(n) => add('estado', n)} />
        </div>
        <div>
          <h3>Roles</h3>
          <ul className="taxo">
            {taxonomy.roles.map((r) => row('rol', r.name, undefined, (
              <input
                className="desc"
                key={`${r.name}-desc`}
                defaultValue={r.desc}
                placeholder="Descripción corta (se muestra al pasar el mouse)"
                onBlur={(e) => e.target.value.trim() !== r.desc && run(async () => taxonomyItem.setValue(setRolDesc(taxonomy, r.name, e.target.value)))}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            )))}
          </ul>
          <AddForm placeholder="Nuevo rol…" onAdd={(n) => add('rol', n)} />
        </div>
      </div>
    </section>
  );
}

function AddForm({ placeholder, onAdd }: { placeholder: string; onAdd: (name: string) => void }) {
  const [v, setV] = useState('');
  return (
    <form className="add" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onAdd(v); setV(''); } }}>
      <input value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} />
      <button type="submit" className="small">Agregar</button>
    </form>
  );
}
