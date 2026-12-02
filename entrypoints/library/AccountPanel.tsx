import { useEffect, useState } from 'react';
import { send } from '@/lib/messages';
import { accountItem } from '@/lib/storage';
import { accountState, profileUrl, STEAM_LOGIN_URL, type LinkedAccount, type SessionInfo } from '@/lib/account';
import { useI18n } from '@/components/i18n';
import { errorMessage } from '@/components/errorMessage';
import { BackupSection } from './BackupSection';

interface Props {
  canExport: boolean;
  lastSync: number;
  busy: boolean;
  onSync: (switchAccount?: boolean) => Promise<void>;
  onExport: () => void;
  onImport: (file?: File) => void;
  onStatus: (msg: string) => void;
  onChanged: () => void;
}

type Confirm = null | 'logout' | 'unlink';

export function AccountPanel({ canExport, lastSync, busy, onSync, onExport, onImport, onStatus, onChanged }: Props) {
  const i = useI18n();
  const { t, rich, locale } = i;
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [account, setAccount] = useState<LinkedAccount | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);

  const refresh = async () => {
    const r = await send({ type: 'session' }).catch(() => null);
    if (r?.ok) { setSession(r.data.session); setAccount(r.data.account); }
    setLoaded(true);
  };

  useEffect(() => {
    void refresh();
    // Al volver de iniciar sesión en otra pestaña, el estado se actualiza solo.
    const onVisible = () => { if (document.visibilityState === 'visible') void refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    const unwatch = accountItem.watch(() => void refresh());
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      unwatch();
    };
  }, []);

  const logout = async () => {
    const r = await send({ type: 'logout' });
    setConfirm(null);
    onStatus(r.ok ? t('account.loggedOut') : t('common.error', { error: errorMessage(i, r.error) }));
    await refresh();
  };

  const unlink = async () => {
    const r = await send({ type: 'unlink' });
    setConfirm(null);
    onStatus(r.ok ? t('account.unlinked') : t('common.error', { error: errorMessage(i, r.error) }));
    onChanged();
    await refresh();
  };

  const sync = async (switchAccount = false) => { await onSync(switchAccount); await refresh(); };

  const state = accountState(session, account);
  const nameOf = (x: { steamid: string; name?: string }) => x.name || x.steamid;
  const date = (ms: number) => new Date(ms).toLocaleDateString(locale);

  const who = (x: { steamid: string; name?: string; avatar?: string }) => (
    <a className="steam-user" href={profileUrl(x.steamid)} target="_blank" rel="noreferrer">
      {x.avatar ? <img src={x.avatar} alt="" width={32} height={32} /> : null}
      <strong>{nameOf(x)}</strong>
    </a>
  );
  const loginButton = (
    <a className="btn small" href={STEAM_LOGIN_URL} target="_blank" rel="noreferrer">{t('account.login')}</a>
  );
  const logoutButton = <button className="ghost small" onClick={() => setConfirm('logout')}>{t('account.logout')}</button>;
  const unlinkButton = <button className="ghost small" onClick={() => setConfirm('unlink')}>{t('account.unlink')}</button>;

  let body: React.ReactNode = null;
  let actions: React.ReactNode = null;
  switch (state.kind) {
    case 'none':
      body = <><p>{t('account.noSession')}</p><p className="muted small-text">{t('account.loginHelp')}</p></>;
      actions = loginButton;
      break;
    case 'session':
      body = <>{who(state.session)}<p className="muted">{t('account.notLinkedYet')}</p></>;
      actions = <>
        <button className="small" onClick={() => void sync()} disabled={busy}>{busy ? t('sync.syncing') : t('account.linkThis')}</button>
        {logoutButton}
      </>;
      break;
    case 'linked':
      body = <>
        {who(state.account)}
        <p className="muted small-text">
          {t('account.linkedSince', { date: date(state.account.linkedAt) })}{' '}
          {lastSync ? t('account.lastSync', { when: new Date(lastSync).toLocaleString(locale) }) : t('account.neverSynced')}
        </p>
      </>;
      actions = <>
        <button className="small" onClick={() => void sync()} disabled={busy}>{busy ? t('sync.syncing') : t('panel.sync')}</button>
        {unlinkButton}
        {logoutButton}
      </>;
      break;
    case 'other':
      body = <>
        {who(state.account)}
        <p className="muted">{rich('account.otherSession', { name: nameOf(state.session) })}</p>
      </>;
      actions = <>
        <button className="small" onClick={() => void sync(true)} disabled={busy}>
          {busy ? t('sync.syncing') : t('account.useOther', { name: nameOf(state.session) })}
        </button>
        {unlinkButton}
        {logoutButton}
      </>;
      break;
    case 'linkedNoSession':
      body = <>{who(state.account)}<p className="muted">{t('account.linkedNoSession')}</p></>;
      actions = <>{loginButton}{unlinkButton}</>;
      break;
  }

  return (
    <section className="panel">
      <h2>{t('account.title')}</h2>
      <div className="cols">
        <div className="account">
          <h3>{t('account.steamAccount')}</h3>
          {loaded && body}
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
            loaded && <div className="actions">{actions}</div>
          )}
        </div>
        <BackupSection canExport={canExport} onExport={onExport} onImport={onImport} onStatus={onStatus} onChanged={onChanged} />
      </div>
    </section>
  );
}
