import { useEffect, useState } from 'react';
import { checkForUpdate, compareVersions, lastUpdateCheck, type UpdateInfo } from '@/lib/updates';
import { META } from '@/lib/meta';
import { ago } from './BackupSection';

const IS_FIREFOX = import.meta.env.FIREFOX;

type Result =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'up-to-date' }
  | { kind: 'ready' } // Firefox ya descargó la versión nueva
  | { kind: 'available'; info: UpdateInfo; note?: string }
  | { kind: 'error'; message: string };

export function UpdatesPanel() {
  const current = browser.runtime.getManifest().version;
  const [last, setLast] = useState<{ checkedAt: number; latest: UpdateInfo | null } | null>(null);
  const [result, setResult] = useState<Result>({ kind: 'idle' });

  useEffect(() => { lastUpdateCheck().then(setLast); }, []);

  const check = async () => {
    setResult({ kind: 'checking' });
    try {
      const info = await checkForUpdate(current, Date.now(), true);
      setLast(await lastUpdateCheck());
      // En Firefox, además, se le pide al navegador que busque e instale (usa el update_url del manifest).
      if (IS_FIREFOX && browser.runtime.requestUpdateCheck) {
        const r: any = await browser.runtime.requestUpdateCheck();
        const status = Array.isArray(r) ? r[0] : r?.status;
        if (status === 'update_available') return setResult({ kind: 'ready' });
        if (info) {
          return setResult({
            kind: 'available', info,
            note: status === 'throttled' ? 'Firefox limita las búsquedas seguidas: probá de nuevo en unos minutos o instalala a mano.' : undefined,
          });
        }
        return setResult({ kind: 'up-to-date' });
      }
      setResult(info ? { kind: 'available', info } : { kind: 'up-to-date' });
    } catch (e) {
      setResult({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  };

  const latestKnown = last?.latest && compareVersions(last.latest.version, current) > 0 ? last.latest : null;

  return (
    <section className="panel">
      <h2>Actualizaciones</h2>
      <p>
        Tenés la <b>v{current}</b>.{' '}
        <span className="muted">
          {last?.checkedAt ? `Última búsqueda: ${ago(last.checkedAt)}.` : 'Todavía no se buscaron actualizaciones.'}
          {IS_FIREFOX ? ' Firefox se actualiza solo; desde acá podés forzarlo.' : ' En este navegador las versiones nuevas se instalan a mano.'}
        </span>
      </p>

      <div className="actions">
        <button className="small" onClick={check} disabled={result.kind === 'checking'}>
          {result.kind === 'checking' ? 'Buscando…' : 'Buscar actualizaciones'}
        </button>
        <a className="btn ghost small" href={`${META.repo}/releases`} target="_blank">Ver todas las versiones</a>
      </div>

      {result.kind === 'up-to-date' && <p className="backup-state ok">✓ Tenés la última versión.</p>}
      {result.kind === 'error' && <p className="backup-state warn">⚠ No se pudo buscar: {result.message}</p>}
      {result.kind === 'ready' && (
        <div className="confirm">
          ✓ Firefox descargó la versión nueva.
          <button className="small" onClick={() => browser.runtime.reload()}>Reiniciar y actualizar</button>
        </div>
      )}
      {(result.kind === 'available' || (result.kind === 'idle' && latestKnown)) && (() => {
        const info = result.kind === 'available' ? result.info : latestKnown!;
        return (
          <div className="confirm">
            🆕 Hay una versión nueva: <b>v{info.version}</b>.
            <a className="btn small" target="_blank"
              href={IS_FIREFOX ? `${META.repo}/releases/latest/download/backlog-manager-firefox.xpi` : `${META.repo}/blob/main/INSTALAR.md#actualizar-a-una-versión-nueva`}>
              {IS_FIREFOX ? 'Instalar ahora' : 'Cómo actualizar'}
            </a>
            <a className="btn ghost small" href={info.url} target="_blank">Novedades</a>
            {result.kind === 'available' && result.note && <span className="muted">{result.note}</span>}
          </div>
        );
      })()}
    </section>
  );
}
