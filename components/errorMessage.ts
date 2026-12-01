import type { ErrorInfo } from '@/lib/errors';
import type { MessageKey } from '@/lib/i18n';
import type { I18n } from './i18n';

/** Mensaje de un error en el idioma de la interfaz: traducido si tiene código, si no el texto original. */
export function errorMessage(i: Pick<I18n, 't'>, e: ErrorInfo | unknown): string {
  const info = (typeof e === 'object' && e && 'message' in e ? e : { message: String(e) }) as ErrorInfo;
  if ('code' in info && info.code) return i.t(`error.${info.code}` as MessageKey, info.params);
  return info.message;
}
