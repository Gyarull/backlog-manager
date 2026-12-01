import { useEffect, useState } from 'react';
import { send } from '@/lib/messages';
import { accountItem } from '@/lib/storage';
import { useI18n } from '@/components/i18n';
import { errorMessage } from '@/components/errorMessage';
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
  const i = useI18n();
  const { t, rich } = i;
  const [account, setAccount] = useState<{ steamid: string } | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);

  useEffect(() => { accountItem.getValue().then(setAccount); }, []);

  const logout = async () => {
    // Permiso opcional: se pide solo al usarlo (tiene que ser dentro del click).
    if (!(await browser.permissions.request({ permissions: ['cookies'] }))) {
      setConfirm(null);
      onStatus(t('account.noCookiePermission'));
      return;
    }
    const r = await send({ type: 'logout' });
    setConfirm(null);
    onStatus(r.ok ? t('account.loggedOut') : t('common.error', { error: errorMessage(i, r.error) }));
  };

  const unlink = async () => {
    const r = await send({ type: 'unlink' });
    setConfirm(null);
    setAccount(null);
    onStatus(r.ok ? t('account.unlinked') : t('common.error', { error: errorMessage(i, r.error) }));
    onChanged();
  };

  return (
    <section className="panel">
      <h2>{t('account.title')}</h2>
      <div className="cols">
        <div>
          <h3>{t('account.steamAccount')}</h3>
          <p className="muted">
            {account
              ? <>{t('account.linked')} <a href={`https://steamcommunity.com/profiles/${account.steamid}`} target="_blank">{account.steamid}</a></>
              : t('account.noneLinked')}
          </p>
          {confirm === 'logout' ? (
            <div className="confirm">
              {rich('account.logoutConfirm')}
              <button className="danger small" onClick={logout}>{t('account.logoutShort')}</button>
              <button className="ghost small" onClick={() => setConfirm(null)}>{t('common.cancel')}</button>
            </div>
          ) : confirm === 'unlink' ? (
            <div className="confirm">
              {t('account.unlinkConfirm')}
              <button className="danger small" onClick={unlink}>{t('account.unlinkShort')}</button>
              <button className="ghost small" onClick={() => setConfirm(null)}>{t('common.cancel')}</button>
            </div>
          ) : (
            <div className="actions">
              <button className="ghost small" onClick={() => setConfirm('logout')}>{t('account.logout')}</button>
              <button className="ghost small" onClick={() => setConfirm('unlink')} disabled={!account}>{t('account.unlink')}</button>
            </div>
          )}
          <p className="muted small-text">{t('account.switchHint')}</p>
        </div>
        <BackupSection canExport={canExport} onExport={onExport} onImport={onImport} onStatus={onStatus} onChanged={onChanged} />
      </div>
    </section>
  );
}
