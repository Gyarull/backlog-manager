import { useEffect, useRef, useState } from 'react';
import type { Notify } from './Notifications';
import { send } from '@/lib/messages';
import { accountItem } from '@/lib/storage';
import { accountState, profileUrl, STEAM_LOGIN_URL, type LinkedAccount, type SessionInfo } from '@/lib/account';
import { useI18n } from '@/components/i18n';
import { errorMessage } from '@/components/errorMessage';
import { WipeConfirm } from './WipeData';

interface Props {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onOpenConfig: () => void;
  lastSync: number;
  busy: boolean;
  onSync: (switchAccount?: boolean) => Promise<void>;
  onStatus: Notify;
  onChanged: () => void;
  /** Para ofrecer "Exportar antes" al borrar todo (solo si hay algo para exportar). */
  onExport?: () => void;
}

/**
 * Botón de la cuenta (avatar) en el encabezado y su panel flotante: sesión de Steam, vinculación y sincronización.
 * Un solo componente para pedir la sesión una sola vez.
 */
export function AccountMenu({ open, onToggle, onClose, onOpenConfig, lastSync, busy, onSync, onStatus, onChanged, onExport }: Props) {
  const i = useI18n();
  const { t, rich, locale } = i;
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [account, setAccount] = useState<LinkedAccount | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  // "Desvincular y borrar todo": la misma confirmación que ⚙ › Borrar mis datos.
  const [confirmWipe, setConfirmWipe] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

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

  // Se cierra con Escape o tocando fuera del botón y del panel.
  useEffect(() => {
    if (!open) { setConfirmUnlink(false); setConfirmWipe(false); return; }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const outside = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) onClose(); };
    document.addEventListener('keydown', esc);
    document.addEventListener('mousedown', outside);
    return () => { document.removeEventListener('keydown', esc); document.removeEventListener('mousedown', outside); };
  }, [open, onClose]);

  const unlink = async () => {
    const r = await send({ type: 'unlink' });
    setConfirmUnlink(false);
    onStatus(r.ok ? t('account.unlinked') : t('common.error', { error: errorMessage(i, r.error) }), { error: !r.ok });
    onChanged();
    await refresh();
  };

  const sync = async (switchAccount = false) => { await onSync(switchAccount); await refresh(); };

  const state = accountState(session, account);
  const nameOf = (x: { steamid: string; name?: string }) => x.name || x.steamid;
  const date = (ms: number) => new Date(ms).toLocaleDateString(locale);
  const shown = account ?? session; // la cuenta vinculada manda; si no hay, la de la sesión

  const who = (x: { steamid: string; name?: string; avatar?: string }) => (
    <a className="steam-user" href={profileUrl(x.steamid)} target="_blank" rel="noreferrer">
      {x.avatar ? <img src={x.avatar} alt="" width={32} height={32} /> : null}
      <strong>{nameOf(x)}</strong>
    </a>
  );
  const loginButton = (
    <a className="btn small" href={STEAM_LOGIN_URL} target="_blank" rel="noreferrer">{t('account.login')}</a>
  );
  const unlinkButton = <button className="ghost small" onClick={() => setConfirmUnlink(true)}>{t('account.unlink')}</button>;
  const syncLabel = (label: string) => (busy ? t('sync.syncing') : label);

  let body: React.ReactNode = null;
  let actions: React.ReactNode = null;
  switch (state.kind) {
    case 'none':
      body = <><p>{t('account.noSession')}</p><p className="muted">{t('account.loginHelp')}</p></>;
      actions = loginButton;
      break;
    case 'session':
      body = <>{who(state.session)}<p className="muted">{t('account.notLinkedYet')}</p></>;
      actions = <button className="small" onClick={() => void sync()} disabled={busy}>{syncLabel(t('account.linkThis'))}</button>;
      break;
    case 'linked':
      body = <>
        {who(state.account)}
        <p className="muted">
          {t('account.linkedSince', { date: date(state.account.linkedAt) })}{' '}
          {lastSync ? t('account.lastSync', { when: new Date(lastSync).toLocaleString(locale) }) : t('account.neverSynced')}
        </p>
      </>;
      actions = <>
        <button className="small" onClick={() => void sync()} disabled={busy}>{syncLabel(t('panel.sync'))}</button>
        {unlinkButton}
      </>;
      break;
    case 'other':
      body = <>
        {who(state.account)}
        <p className="muted">{rich('account.otherSession', { name: nameOf(state.session) })}</p>
      </>;
      actions = <>
        <button className="small" onClick={() => void sync(true)} disabled={busy}>
          {syncLabel(t('account.useOther', { name: nameOf(state.session) }))}
        </button>
        {unlinkButton}
      </>;
      break;
    case 'linkedNoSession':
      body = <>{who(state.account)}<p className="muted">{t('account.linkedNoSession')}</p></>;
      actions = <>{loginButton}{unlinkButton}</>;
      break;
  }
  const noSession = state.kind === 'none' || state.kind === 'linkedNoSession';

  const help = lastSync
    ? t('account.buttonHelp', { when: new Date(lastSync).toLocaleString(locale) })
    : t('account.title');

  return (
    <div className="account-menu" ref={wrap}>
      <button className={`account-btn ${busy ? 'busy' : ''} ${open ? 'on' : ''}`} onClick={onToggle}
        title={help} aria-label={t('account.title')} aria-expanded={open}>
        {shown?.avatar ? <img src={shown.avatar} alt="" /> : <span className="glyph" aria-hidden="true">👤</span>}
        {loaded && !account && <span className="dot" aria-hidden="true" />}
      </button>
      {open && (
        <div className="popover account" role="dialog" aria-label={t('account.title')}>
          <h3>{t('account.title')}</h3>
          {loaded && body}
          {confirmWipe ? (
            <WipeConfirm onCancel={() => setConfirmWipe(false)} onExport={onExport} />
          ) : confirmUnlink ? (
            <div className="confirm">
              {t('account.unlinkConfirm')}
              <button className="danger small" onClick={unlink}>{t('account.unlinkShort')}</button>
              <button className="ghost small danger-text" onClick={() => { setConfirmUnlink(false); setConfirmWipe(true); }}>
                {t('account.unlinkAndWipe')}
              </button>
              <button className="ghost small" onClick={() => setConfirmUnlink(false)}>{t('common.cancel')}</button>
            </div>
          ) : (
            loaded && <div className="actions">{actions}</div>
          )}
          {loaded && noSession && (
            <p className="muted api-hint">
              <button className="link" onClick={() => { onClose(); onOpenConfig(); }}>{t('account.useApiKey')}</button>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
