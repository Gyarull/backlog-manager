import { useEffect, useState } from 'react';
import { send } from '@/lib/messages';
import type { SimilarResult } from '@/lib/types';

const horas = (min: number) => (min < 60 ? `${min} min` : `${Math.round(min / 6) / 10} h`);
const openLibrary = () => void send({ type: 'openLibrary' });

const SCORE_HELP =
  'Qué tanto se parece a este juego, según las etiquetas que la comunidad de Steam les puso a ambos ' +
  '(géneros, mecánicas, estilo). Las etiquetas muy comunes, como "Indie", pesan menos. ' +
  '100% sería un juego con las mismas etiquetas y en la misma proporción.';
/** Más de 60% ya es muy parecido: la mayoría de los pares comparten solo algunas etiquetas. */
const level = (score: number) => (score >= 60 ? 'high' : score >= 40 ? 'mid' : 'low');

export function SimilarPanel({ appid }: { appid: number }) {
  const [state, setState] = useState<{ loading: boolean; data?: SimilarResult | null; error?: string }>({ loading: true });

  useEffect(() => {
    send({ type: 'similar', appid }).then(
      (r) => setState(r.ok ? { loading: false, data: r.data } : { loading: false, error: r.error }),
      (e) => setState({ loading: false, error: String(e) }),
    );
  }, [appid]);

  let body;
  if (state.loading) body = <p className="muted">Buscando en tu biblioteca…</p>;
  else if (state.error) body = <p className="muted">No pude consultar tu biblioteca: {state.error}</p>;
  else if (!state.data) body = (
    <p className="muted">Todavía no sincronizaste tu biblioteca. <button onClick={openLibrary}>Abrir Backlog Manager</button></p>
  );
  else {
    const { target, similar, pendientes, sinClasificar } = state.data;
    body = (
      <>
        {target.owned && (
          <p className={`owned ${target.origin === 'familia' ? 'family' : ''}`}>
            {target.origin === 'familia'
              ? <>👪 Está en la biblioteca de tu grupo familiar: ya lo podés jugar sin comprarlo.</>
              : <>✓ Ya tenés este juego.</>}
            <span className="owned-meta">
              {' '}{target.minutes ? `${horas(target.minutes)} jugadas` : 'Sin empezar'}{target.estado ? ` · ${target.estado}` : ''}
            </span>
          </p>
        )}
        {!similar.length ? <p className="muted">No encontré nada parecido en tu biblioteca.</p> : (
          <ul>
            {similar.map((g) => (
              <li key={g.appid}>
                <a href={`https://store.steampowered.com/app/${g.appid}`}>{g.name}</a>
                {g.origin === 'familia' && (
                  <span className="tag-family" title="Lo podés jugar porque está en la biblioteca de tu grupo familiar">Familia</span>
                )}
                <span className={`score ${level(g.score)}`} title={SCORE_HELP}>{g.score}% parecido</span>
                <div className="meta">
                  {horas(g.minutes)} jugadas · {g.estado || 'Sin clasificar'}{g.roles.length ? ` · ${g.roles.join(', ')}` : ''}
                  {g.sharedTags.length > 0 && <> · en común: {g.sharedTags.join(', ')}</>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="muted">
          Tenés {pendientes} {pendientes === 1 ? 'juego pendiente' : 'juegos pendientes'}
          {sinClasificar > 0 && <> y {sinClasificar} sin clasificar</>}. La decisión es tuya.
        </p>
      </>
    );
  }

  return (
    <section className="bm-panel">
      <header>
        <strong>¿Lo necesitás?</strong> <span className="muted">Parecidos que ya tenés</span>
        <span className="help" title={SCORE_HELP}>?</span>
        <button className="link" onClick={openLibrary} title="Abrir tu backlog en una pestaña nueva">Backlog Manager</button>
      </header>
      {body}
    </section>
  );
}
