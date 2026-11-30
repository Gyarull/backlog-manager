import { useEffect, useState } from 'react';
import { checkForUpdate, dismissUpdate, type UpdateInfo } from '@/lib/updates';
import { META } from '@/lib/meta';

const IS_FIREFOX = import.meta.env.FIREFOX;
const DOWNLOAD = IS_FIREFOX
  ? `${META.repo}/releases/latest/download/backlog-manager-firefox.xpi`
  : `${META.repo}/blob/main/INSTALAR.md#actualizar-a-una-versión-nueva`;

/** Aviso de versión nueva (una consulta por día como máximo a GitHub). */
export function UpdateBanner() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const current = browser.runtime.getManifest().version;

  useEffect(() => { checkForUpdate(current).then(setUpdate).catch(() => {}); }, [current]);
  if (!update) return null;

  return (
    <div className="notice update">
      <span>
        🆕 Hay una versión nueva de Backlog Manager: <b>v{update.version}</b> (tenés la v{current}).
        {IS_FIREFOX ? ' Firefox la instala solo; si querés tenerla ya, descargala.' : ' Descargala y reemplazá la carpeta de la extensión.'}
      </span>
      <a className="btn small" href={DOWNLOAD} target="_blank">{IS_FIREFOX ? 'Instalar ahora' : 'Cómo actualizar'}</a>
      <a className="btn ghost small" href={update.url} target="_blank">Novedades</a>
      <button className="ghost small" onClick={async () => { await dismissUpdate(update.version); setUpdate(null); }}>Más tarde</button>
    </div>
  );
}
