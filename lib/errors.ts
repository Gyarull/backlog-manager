// Errores con código: la lógica no arma textos; la interfaz los traduce con t('error.<código>').
import type { Params } from './i18n';

export type ErrorCode =
  | 'noSession'
  | 'otherAccount'
  | 'noGames'
  | 'invalidProfile'
  | 'profileNotFound'
  | 'invalidBackup'
  | 'noRemoteBackup'
  | 'emptyName'
  | 'duplicateName'
  | 'moveToSame'
  | 'aiNoPermission'
  | 'aiWait'
  | 'aiUnavailable'
  | 'aiNetwork'
  | 'aiBadReply';

export class AppError extends Error {
  constructor(public code: ErrorCode, public params: Params = {}) {
    super(code);
    this.name = 'AppError';
  }
}

/** Forma serializable que viaja por mensajes entre el background y las páginas. */
export interface ErrorInfo { message: string; code?: ErrorCode; params?: Params }

export function toErrorInfo(e: unknown): ErrorInfo {
  if (e instanceof AppError) return { message: e.message, code: e.code, params: e.params };
  return { message: e instanceof Error ? e.message : String(e) };
}
