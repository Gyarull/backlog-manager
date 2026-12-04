import type { ErrorInfo } from './errors';
import type { SimilarResult, SyncResult } from './types';
import type { LinkedAccount, SessionInfo } from './account';

export type Request =
  | { type: 'sync'; switchAccount?: boolean }
  | { type: 'similar'; appid: number }
  | { type: 'openLibrary' }
  | { type: 'unlink' }
  | { type: 'session' }
  | { type: 'reviewText'; appid: number };
export type Response<T> = { ok: true; data: T } | { ok: false; error: ErrorInfo };

export function send(msg: { type: 'sync'; switchAccount?: boolean }): Promise<Response<SyncResult>>;
export function send(msg: { type: 'similar'; appid: number }): Promise<Response<SimilarResult | null>>;
export function send(msg: { type: 'openLibrary' | 'unlink' }): Promise<Response<void>>;
export function send(msg: { type: 'session' }): Promise<Response<{ session: SessionInfo | null; account: LinkedAccount | null }>>;
export function send(msg: { type: 'reviewText'; appid: number }): Promise<Response<string | null>>;
export function send(msg: Request): Promise<Response<unknown>> {
  return browser.runtime.sendMessage(msg);
}
