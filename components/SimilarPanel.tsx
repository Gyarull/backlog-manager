import { useEffect, useState } from 'react';
import { send } from '@/lib/messages';
import type { ErrorInfo } from '@/lib/errors';
import type { SimilarResult } from '@/lib/types';
import { STEAM_LOGIN_URL } from '@/lib/account';
import { useI18n } from './i18n';
import { NoteIcon } from './NoteIcon';
import { errorMessage } from './errorMessage';

const openLibrary = () => void send({ type: 'openLibrary' });

/** Más de 60% ya es muy parecido: la mayoría de los pares comparten solo algunas etiquetas. */
const level = (score: number) => (score >= 60 ? 'high' : score >= 40 ? 'mid' : 'low');

export function SimilarPanel({ appid }: { appid: number }) {
  const i = useI18n();
  const { t, tn } = i;
  const [state, setState] = useState<{ loading: boolean; data?: SimilarResult | null; error?: ErrorInfo }>({ loading: true });
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<ErrorInfo | null>(null);

  const load = () =>
    send({ type: 'similar', appid }).then(
      (r) => setState(r.ok ? { loading: false, data: r.data } : { loading: false, error: r.error }),
      (e) => setState({ loading: false, error: { message: String(e) } }),
    );
  useEffect(() => { void load(); }, [appid]);

  // Sincronizar desde la tienda: hace falta donde no se puede abrir la página de la extensión
  // (p.ej. el navegador del cliente de Steam). Usa la sesión de Steam de esta misma ventana.
  const syncNow = async (switchAccount = false) => {
    setSyncing(true);
    setSyncError(null);
    try {
      const r = await send({ type: 'sync', switchAccount });
      if (r.ok) await load();
      else setSyncError(r.error);
    } catch (e) {
      setSyncError({ message: String(e) });
    } finally {
      setSyncing(false);
    }
  };
  const syncButton = (
    <button onClick={() => void syncNow()} disabled={syncing} title={t('panel.syncHelp')}>
      {syncing ? t('sync.syncing') : t('panel.sync')}
    </button>
  );

  const hours = (min: number) => (min < 60 ? t('panel.minutes', { n: min }) : t('panel.hours', { n: Math.round(min / 6) / 10 }));
  const scoreHelp = t('panel.scoreHelp');

  let body;
  if (state.loading) body = <p className="muted">{t('panel.loading')}</p>;
  else if (state.error) body = (
    <p className="muted">{t('panel.error', { error: errorMessage(i, state.error) })} {syncButton}</p>
  );
  else if (!state.data) body = (
    <p className="muted">
      {t('panel.notSynced')} {syncButton} <button onClick={openLibrary}>{t('panel.openApp')}</button>
    </p>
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
                <div className="main">
                  <a href={`https://store.steampowered.com/app/${g.appid}`}>{g.name}</a>
                  {g.origin === 'familia' && (
                    <span className="tag-family" title={t('panel.familyTagHelp')}>{t('panel.familyTag')}</span>
                  )}
                  <div className="meta">
                    {t('panel.played', { time: hours(g.minutes) })} · {g.estado || t('common.unclassified')}
                    {g.roles.length ? ` · ${g.roles.join(', ')}` : ''}
                    {g.sharedTags.length > 0 && <> · {t('panel.inCommon', { tags: g.sharedTags.join(', ') })}</>}
                  </div>
                </div>
                {/* Derecha: el parecido (automático) y, debajo, lo tuyo (puntaje y nota), siempre por separado. */}
                <div className="side">
                  <span className={`score ${level(g.score)}`} title={scoreHelp}>{t('panel.similarScore', { n: g.score })}</span>
                  {(g.personalScore || g.notas) && (
                    <div className="mine">
                      {g.personalScore ? <span className="my-score" title={t('panel.myScore', { n: g.personalScore })}>★ {g.personalScore}</span> : null}
                      {g.notas ? (
                        <span className="note" tabIndex={0} aria-label={t('panel.noteHelp')}>
                          <NoteIcon filled size={14} />
                          <span className="note-tip" role="tooltip">{g.notas}</span>
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="muted">
          {sinClasificar > 0
            ? tn('panel.pendingAndUnclassified', pendientes, { unclassified: sinClasificar })
            : tn('panel.pending', pendientes)}
          {' '}{syncButton}
        </p>
        {!!state.data.hiddenAdult && <p className="muted">{tn('panel.hiddenAdult', state.data.hiddenAdult)}</p>}
      </>
    );
  }

  // Error de la última sincronización: no tapa lo que ya se muestra.
  const syncNotice = syncError && (
    syncError.code === 'otherAccount' ? (
      <p className="muted">
        {t('panel.otherAccount')}{' '}
        <button onClick={() => void syncNow(true)} disabled={syncing}>{syncing ? t('sync.syncing') : t('sync.useThisAccount')}</button>
      </p>
    ) : syncError.code === 'noSession' ? (
      <p className="muted">
        {t('account.noSession')}{' '}
        <a href={STEAM_LOGIN_URL}>{t('account.login')}</a>
      </p>
    ) : <p className="muted">{errorMessage(i, syncError)}</p>
  );

  return (
    <section className="bm-panel">
      <header>
        <strong>{t('panel.title')}</strong> <span className="muted">{t('panel.subtitle')}</span>
        <span className="help" title={scoreHelp}>?</span>
        <button className="link" onClick={openLibrary} title={t('panel.openAppHelp')}>Backlog Manager</button>
      </header>
      {body}
      {syncNotice}
    </section>
  );
}
