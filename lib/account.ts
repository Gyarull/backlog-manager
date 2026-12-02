// Cuenta vinculada y sesión de Steam del navegador: qué estado mostrar en ⚙ → Cuenta y datos.
// Lógica pura (testeable con vitest).

/** Cuenta de Steam vinculada a esta biblioteca (se guarda en storage). */
export interface LinkedAccount {
  steamid: string;
  linkedAt: number;
  name?: string;
  avatar?: string;
}

/** Sesión de Steam abierta en este navegador (sin el token: no sale del background). */
export interface SessionInfo {
  steamid: string;
  name?: string;
  avatar?: string;
}

export type AccountState =
  | { kind: 'none' } // sin sesión y sin cuenta vinculada
  | { kind: 'session'; session: SessionInfo } // sesión iniciada, todavía sin vincular
  | { kind: 'linked'; account: LinkedAccount; session: SessionInfo } // vinculada y con sesión de esa cuenta
  | { kind: 'other'; account: LinkedAccount; session: SessionInfo } // vinculada, pero la sesión es de otra cuenta
  | { kind: 'linkedNoSession'; account: LinkedAccount }; // vinculada, sin sesión en el navegador

export function accountState(session: SessionInfo | null, account: LinkedAccount | null): AccountState {
  if (!account) return session ? { kind: 'session', session } : { kind: 'none' };
  if (!session) return { kind: 'linkedNoSession', account };
  return session.steamid === account.steamid ? { kind: 'linked', account, session } : { kind: 'other', account, session };
}

export const profileUrl = (steamid: string) => `https://steamcommunity.com/profiles/${steamid}`;
export const STEAM_LOGIN_URL = 'https://store.steampowered.com/login/';
