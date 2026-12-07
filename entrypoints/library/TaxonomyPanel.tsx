import { useState } from 'react';
import {
  addEntry, type Kind, names, removeEntry, renameEntry, setRolDesc, setUnclassified, toggleOculto, togglePendiente, unclassified, usage,
} from '@/lib/taxonomy';
import { Tip } from '@/components/Tip';
import { mutateTracking, settingsItem, taxonomyItem } from '@/lib/storage';
import type { Taxonomy, Tracking } from '@/lib/types';
import { useI18n } from '@/components/i18n';
import { errorMessage } from '@/components/errorMessage';

interface Props {
  taxonomy: Taxonomy;
  tracking: Record<number, Tracking>;
  /** Juegos sin estado (incluye los que nunca se tocaron, que no están en `tracking`). */
  unclassifiedCount: number;
  onChange: () => void;
}

export function TaxonomyPanel({ taxonomy, tracking, unclassifiedCount, onChange }: Props) {
  const i = useI18n();
  const { t, tn, rich } = i;
  const uncl = unclassified(taxonomy);
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<void>) => {
    try { setError(''); await fn(); onChange(); } catch (e) { setError(errorMessage(i, e)); }
  };
  const add = (k: Kind, name: string) => run(async () => taxonomyItem.setValue(addEntry(taxonomy, k, name)));
  // Se calcula sobre lo guardado en ese momento (no sobre la copia de la pantalla), así no se pisa una nota recién importada.
  const rename = (k: Kind, from: string, to: string) => to.trim() !== from && run(async () => {
    const tax = await taxonomyItem.getValue();
    let nt = tax;
    await mutateTracking((tr) => { const [a, b] = renameEntry(tax, tr, k, from, to); nt = a; return b; });
    await taxonomyItem.setValue(nt);
    // Si era el estado "jugando" elegido en ⚙, la elección sigue al nuevo nombre.
    const s = await settingsItem.getValue();
    if (k === 'estado' && s.playingEstado === from) await settingsItem.setValue({ ...s, playingEstado: to.trim().replace(/\s+/g, ' ') });
  });
  // Confirmación en línea (evita borrar por un misclick).
  const [pending, setPending] = useState<{ k: Kind; name: string; moveTo: string } | null>(null);
  const confirmRemove = () => pending && run(async () => {
    const tax = await taxonomyItem.getValue();
    let nt = tax;
    await mutateTracking((tr) => { const [a, b] = removeEntry(tax, tr, pending.k, pending.name, pending.moveTo); nt = a; return b; });
    await taxonomyItem.setValue(nt);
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
    <section className="panel taxo-panel">
      <p className="muted">{rich('taxonomy.explain')}</p>
      {error && <p className="error">{error}</p>}
      <div className="cols">
        <div>
          <h3>{t('taxonomy.statuses')}</h3>
          <ul className="taxo">
            {taxonomy.estados.map((e) => row('estado', e.name, (
              <EstadoToggles
                recommend={e.pendiente && !e.oculto}
                hidden={!!e.oculto}
                onRecommend={() => run(async () => taxonomyItem.setValue(togglePendiente(taxonomy, e.name)))}
                onHide={() => run(async () => taxonomyItem.setValue(toggleOculto(taxonomy, e.name)))}
              />
            )))}
            {/* Sin clasificar: fila fija, sin renombrar ni borrar. */}
            <li className="fixed">
              <span className="fixed-name">{t('common.unclassified')}</span>
              <EstadoToggles
                recommend={uncl.pendiente && !uncl.oculto}
                hidden={uncl.oculto}
                onRecommend={() => run(async () => taxonomyItem.setValue(setUnclassified(taxonomy, { pendiente: !uncl.pendiente })))}
                onHide={() => run(async () => taxonomyItem.setValue(setUnclassified(taxonomy, { oculto: !uncl.oculto })))}
              />
              <span className="muted">{tn('common.games', unclassifiedCount)}</span>
            </li>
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

/** "Recomendar" y "Ocultar" de un estado, cada uno con un cartel que explica qué pasa al tocarlo. */
function EstadoToggles({ recommend, hidden, onRecommend, onHide }: {
  recommend: boolean; hidden: boolean; onRecommend: () => void; onHide: () => void;
}) {
  const { t } = useI18n();
  const recTip = hidden ? t('taxonomy.hiddenForcesNoRec') : t(recommend ? 'taxonomy.recommendOnHelp' : 'taxonomy.recommendOffHelp');
  return (
    <>
      <Tip text={recTip}>
        <label className={`check ${hidden ? 'disabled' : ''}`}>
          <input type="checkbox" checked={recommend} disabled={hidden} onChange={onRecommend} />
          {t('taxonomy.recommend')}
        </label>
      </Tip>
      <Tip text={t(hidden ? 'taxonomy.hideOnHelp' : 'taxonomy.hideOffHelp')}>
        <label className="check">
          <input type="checkbox" checked={hidden} onChange={onHide} />
          {t('taxonomy.hide')}
        </label>
      </Tip>
    </>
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
