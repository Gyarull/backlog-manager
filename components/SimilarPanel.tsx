import { useEffect, useState } from 'react';
import { send } from '@/lib/messages';
import type { SimilarResult } from '@/lib/types';

const horas = (min: number) => (min < 60 ? `${min} min` : `${Math.round(min / 6) / 10} h`);
const openLibrary = () => void send({ type: 'openLibrary' });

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
        {target.owned && <p className="owned">Ya tenés este juego.</p>}
        {!similar.length ? <p className="muted">No encontré nada parecido en tu biblioteca.</p> : (
          <ul>
            {similar.map((g) => (
              <li key={g.appid}>
                <a href={`https://store.steampowered.com/app/${g.appid}`}>{g.name}</a>
                <span className="score">{g.score}%</span>
                <div className="meta">
                  {horas(g.minutes)} jugadas · {g.estado || 'Sin clasificar'}{g.roles.length ? ` · ${g.roles.join(', ')}` : ''}{g.origin === 'familia' ? ' · Familia' : ''}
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
        <button className="link" onClick={openLibrary} title="Abrir tu backlog en una pestaña nueva">Backlog Manager</button>
      </header>
      {body}
    </section>
  );
}
