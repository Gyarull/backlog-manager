import { useEffect, useState } from 'react';
import { send } from '@/lib/messages';
import type { ErrorInfo } from '@/lib/errors';
import type { SimilarResult } from '@/lib/types';
import { useI18n } from './i18n';
import { errorMessage } from './errorMessage';

const openLibrary = () => void send({ type: 'openLibrary' });

/** Más de 60% ya es muy parecido: la mayoría de los pares comparten solo algunas etiquetas. */
const level = (score: number) => (score >= 60 ? 'high' : score >= 40 ? 'mid' : 'low');

export function SimilarPanel({ appid }: { appid: number }) {
  const i = useI18n();
  const { t, tn } = i;
  const [state, setState] = useState<{ loading: boolean; data?: SimilarResult | null; error?: ErrorInfo }>({ loading: true });

  useEffect(() => {
    send({ type: 'similar', appid }).then(
      (r) => setState(r.ok ? { loading: false, data: r.data } : { loading: false, error: r.error }),
      (e) => setState({ loading: false, error: { message: String(e) } }),
    );
  }, [appid]);

  const hours = (min: number) => (min < 60 ? t('panel.minutes', { n: min }) : t('panel.hours', { n: Math.round(min / 6) / 10 }));
  const scoreHelp = t('panel.scoreHelp');

  let body;
  if (state.loading) body = <p className="muted">{t('panel.loading')}</p>;
  else if (state.error) body = <p className="muted">{t('panel.error', { error: errorMessage(i, state.error) })}</p>;
  else if (!state.data) body = (
    <p className="muted">{t('panel.notSynced')} <button onClick={openLibrary}>{t('panel.openApp')}</button></p>
  );
  else {
    const { target, similar, pendientes, sinClasificar } = state.data;
    body = (
      <>
        {target.owned && (
          <p className={`owned ${target.origin === 'familia' ? 'family' : ''}`}>
            {target.origin === 'familia' ? t('panel.ownedFamily') : t('panel.owned')}
            <span className="owned-meta">
              {' '}{target.minutes ? t('panel.played', { time: hours(target.minutes) }) : t('panel.notStarted')}
              {target.estado ? ` · ${target.estado}` : ''}
            </span>
          </p>
        )}
        {!similar.length ? <p className="muted">{t('panel.noSimilar')}</p> : (
          <ul>
            {similar.map((g) => (
              <li key={g.appid}>
                <a href={`https://store.steampowered.com/app/${g.appid}`}>{g.name}</a>
                {g.origin === 'familia' && (
                  <span className="tag-family" title={t('panel.familyTagHelp')}>{t('panel.familyTag')}</span>
                )}
                <span className={`score ${level(g.score)}`} title={scoreHelp}>{t('panel.similarScore', { n: g.score })}</span>
                <div className="meta">
                  {t('panel.played', { time: hours(g.minutes) })} · {g.estado || t('common.unclassified')}
                  {g.roles.length ? ` · ${g.roles.join(', ')}` : ''}
                  {g.sharedTags.length > 0 && <> · {t('panel.inCommon', { tags: g.sharedTags.join(', ') })}</>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="muted">
          {sinClasificar > 0
            ? tn('panel.pendingAndUnclassified', pendientes, { unclassified: sinClasificar })
            : tn('panel.pending', pendientes)}
        </p>
      </>
    );
  }

  return (
    <section className="bm-panel">
      <header>
        <strong>{t('panel.title')}</strong> <span className="muted">{t('panel.subtitle')}</span>
        <span className="help" title={scoreHelp}>?</span>
        <button className="link" onClick={openLibrary} title={t('panel.openAppHelp')}>Backlog Manager</button>
      </header>
      {body}
    </section>
  );
}
