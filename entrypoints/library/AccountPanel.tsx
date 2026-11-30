import { useEffect, useState } from 'react';
import { send } from '@/lib/messages';
import { accountItem } from '@/lib/storage';
import { BackupSection } from './BackupSection';

interface Props {
  canExport: boolean;
  onExport: () => void;
  onImport: (file?: File) => void;
  onStatus: (msg: string) => void;
  onChanged: () => void;
}

type Confirm = null | 'logout' | 'unlink';

export function AccountPanel({ canExport, onExport, onImport, onStatus, onChanged }: Props) {
  const [account, setAccount] = useState<{ steamid: string } | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);

  useEffect(() => { accountItem.getValue().then(setAccount); }, []);

  const logout = async () => {
    // Permiso opcional: se pide solo al usarlo (tiene que ser dentro del click).
    if (!(await browser.permissions.request({ permissions: ['cookies'] }))) {
      setConfirm(null);
      onStatus('Sin el permiso de cookies no puedo cerrar la sesión. Podés cerrarla desde el menú de tu cuenta en Steam.');
      return;
    }
    const r = await send({ type: 'logout' });
    setConfirm(null);
    onStatus(r.ok ? 'Cerraste la sesión de Steam en este navegador. Iniciá sesión con otra cuenta y sincronizá.' : `Error: ${r.error}`);
  };

  const unlink = async () => {
    const r = await send({ type: 'unlink' });
    setConfirm(null);
    setAccount(null);
    onStatus(r.ok ? 'Cuenta desvinculada. Tus estados, roles y notas se conservan.' : `Error: ${r.error}`);
    onChanged();
  };

  return (
    <section className="panel">
      <h2>Cuenta y datos</h2>
      <div className="cols">
        <div>
          <h3>Cuenta de Steam</h3>
          <p className="muted">
            {account
              ? <>Vinculada: <a href={`https://steamcommunity.com/profiles/${account.steamid}`} target="_blank">{account.steamid}</a></>
              : 'Ninguna cuenta vinculada todavía.'}
          </p>
          {confirm === 'logout' ? (
            <div className="confirm">
              Se cierra tu sesión de Steam en <b>todo este navegador</b> (tienda y comunidad). Tus datos de la extensión no se borran.
              <button className="danger small" onClick={logout}>Cerrar sesión</button>
              <button className="ghost small" onClick={() => setConfirm(null)}>Cancelar</button>
            </div>
          ) : confirm === 'unlink' ? (
            <div className="confirm">
              Se borra la biblioteca sincronizada de esta extensión. Estados, roles y notas se conservan.
              <button className="danger small" onClick={unlink}>Desvincular</button>
              <button className="ghost small" onClick={() => setConfirm(null)}>Cancelar</button>
            </div>
          ) : (
            <div className="actions">
              <button className="ghost small" onClick={() => setConfirm('logout')}>Cerrar sesión de Steam</button>
              <button className="ghost small" onClick={() => setConfirm('unlink')} disabled={!account}>Desvincular cuenta</button>
            </div>
          )}
          <p className="muted small-text">Para usar otra cuenta: cerrá sesión, iniciá sesión con la otra en la tienda y sincronizá.</p>
        </div>
        <BackupSection canExport={canExport} onExport={onExport} onImport={onImport} onStatus={onStatus} onChanged={onChanged} />
      </div>
    </section>
  );
}
