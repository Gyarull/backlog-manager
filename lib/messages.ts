import type { ErrorInfo } from './errors';
import type { SimilarResult, SyncResult } from './types';

export type Request =
  | { type: 'sync'; switchAccount?: boolean }
  | { type: 'similar'; appid: number }
  | { type: 'openLibrary' }
  | { type: 'logout' }
  | { type: 'unlink' };
export type Response<T> = { ok: true; data: T } | { ok: false; error: ErrorInfo };

export function send(msg: { type: 'sync'; switchAccount?: boolean }): Promise<Response<SyncResult>>;
export function send(msg: { type: 'similar'; appid: number }): Promise<Response<SimilarResult | null>>;
export function send(msg: { type: 'openLibrary' | 'unlink' }): Promise<Response<void>>;
export function send(msg: { type: 'logout' }): Promise<Response<number>>;
export function send(msg: Request): Promise<Response<unknown>> {
  return browser.runtime.sendMessage(msg);
}
