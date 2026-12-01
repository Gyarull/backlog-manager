import { useState } from 'react';
import { addEntry, type Kind, names, removeEntry, renameEntry, setRolDesc, togglePendiente, usage } from '@/lib/taxonomy';
import { taxonomyItem, trackingItem } from '@/lib/storage';
import type { Taxonomy, Tracking } from '@/lib/types';
import { useI18n } from '@/components/i18n';
import { errorMessage } from '@/components/errorMessage';

interface Props {
  taxonomy: Taxonomy;
  tracking: Record<number, Tracking>;
  onChange: () => void;
}

export function TaxonomyPanel({ taxonomy, tracking, onChange }: Props) {
  const i = useI18n();
  const { t, tn, rich } = i;
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<void>) => {
    try { setError(''); await fn(); onChange(); } catch (e) { setError(errorMessage(i, e)); }
  };
  const add = (k: Kind, name: string) => run(async () => taxonomyItem.setValue(addEntry(taxonomy, k, name)));
  const rename = (k: Kind, from: string, to: string) => to.trim() !== from && run(async () => {
    const [nt, tr] = renameEntry(taxonomy, tracking, k, from, to);
    await taxonomyItem.setValue(nt);
    await trackingItem.setValue(tr);
  });
  // Confirmación en línea (evita borrar por un misclick).
  const [pending, setPending] = useState<{ k: Kind; name: string; moveTo: string } | null>(null);
  const confirmRemove = () => pending && run(async () => {
    const [nt, tr] = removeEntry(taxonomy, tracking, pending.k, pending.name, pending.moveTo);
    await taxonomyItem.setValue(nt);
    await trackingItem.setValue(tr);
    setPending(null);
  });

  const row = (k: Kind, name: string, extra?: React.ReactNode, below?: React.ReactNode) => {
    const n = usage(tracking, k, name);
    const others = names(taxonomy, k).filter((x) => x !== name);
    if (pending?.k === k && pending.name === name) {
      return (
        <li key={name} className="confirm">
          <span>{rich('taxonomy.removeConfirm', { name })}</span>
          {n > 0 && (
            <label className="check">
              {tn('taxonomy.moveGamesTo', n)}
              <select value={pending.moveTo} onChange={(e) => setPending({ ...pending, moveTo: e.target.value })}>
                <option value="">{k === 'estado' ? t('taxonomy.noStatus') : t('taxonomy.justRemove')}</option>
                {others.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
          )}
          <button className="danger small" onClick={confirmRemove}>{t('taxonomy.remove')}</button>
          <button className="ghost small" onClick={() => setPending(null)}>{t('common.cancel')}</button>
        </li>
      );
    }
    return (
      <li key={name}>
        <input defaultValue={name} onBlur={(e) => rename(k, name, e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        {extra}
        <span className="muted">{tn('common.games', n)}</span>
        <button className="ghost small" onClick={() => setPending({ k, name, moveTo: '' })} title={t('taxonomy.remove')}>✕</button>
        {below}
      </li>
    );
  };

  return (
    <section className="panel">
      <h2>{t('taxonomy.title')}</h2>
      <p className="muted">{rich('taxonomy.explain')}</p>
      {error && <p className="error">{error}</p>}
      <div className="cols">
        <div>
          <h3>{t('taxonomy.statuses')}</h3>
          <ul className="taxo">
            {taxonomy.estados.map((e) => row('estado', e.name, (
              <label className="check" title={t('taxonomy.toPlayHelp')}>
                <input type="checkbox" checked={e.pendiente} onChange={() => run(async () => taxonomyItem.setValue(togglePendiente(taxonomy, e.name)))} />
                {t('taxonomy.toPlay')}
              </label>
            )))}
          </ul>
          <AddForm placeholder={t('taxonomy.newStatus')} onAdd={(n) => add('estado', n)} />
        </div>
        <div>
          <h3>{t('taxonomy.roles')}</h3>
          <ul className="taxo">
            {taxonomy.roles.map((r) => row('rol', r.name, undefined, (
              <input
                className="desc"
                key={`${r.name}-desc`}
                defaultValue={r.desc}
                placeholder={t('taxonomy.descPlaceholder')}
                onBlur={(e) => e.target.value.trim() !== r.desc && run(async () => taxonomyItem.setValue(setRolDesc(taxonomy, r.name, e.target.value)))}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            )))}
          </ul>
          <AddForm placeholder={t('taxonomy.newRole')} onAdd={(n) => add('rol', n)} />
        </div>
      </div>
    </section>
  );
}

function AddForm({ placeholder, onAdd }: { placeholder: string; onAdd: (name: string) => void }) {
  const { t } = useI18n();
  const [v, setV] = useState('');
  return (
    <form className="add" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onAdd(v); setV(''); } }}>
      <input value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} />
      <button type="submit" className="small">{t('common.add')}</button>
    </form>
  );
}
