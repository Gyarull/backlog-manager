// IA del chat: Pollinations.ai, API gratuita sin cuenta ni clave ("Free API Classic", compatible con OpenAI).
// Sin servidor propio: la página de la extensión llama directo (la API permite CORS, no hace falta permiso de sitio).
// Límite del plan gratuito: 1 respuesta cada 45 s por IP (y un tope diario). Si cambia de servicio, cambiar acá.
import { AppError, type ErrorCode } from './errors';

export const AI_ENDPOINT = 'https://text.pollinations.ai/openai';
export const AI_MODEL = 'openai';
export const AI_PRIVACY_URL = 'https://pollinations.ai/privacy';
/** Espera entre respuestas del plan gratuito (segundos). */
export const AI_COOLDOWN_S = 45;
/** Firefox: categoría de datos que declara el envío del chat (data_collection_permissions, opcional). */
export const AI_DATA_COLLECTION = ['searchTerms'];

/** Estado HTTP → código de la extensión. 402/429 = límite gratuito (hay que esperar). */
export function aiErrorCode(status: number): ErrorCode {
  if (status === 402 || status === 429) return 'aiWait';
  if (status >= 500) return 'aiNetwork';
  return 'aiUnavailable';
}

/** Segundos a esperar según Retry-After (o el mensaje del error); si no hay dato, la espera estándar. */
export function retryAfterSeconds(header: string | null, body: unknown): number {
  const h = Number(header);
  if (Number.isFinite(h) && h > 0) return Math.ceil(h);
  const m = /Retry after (\d+)\s*s/i.exec(JSON.stringify(body ?? ''));
  return m ? +m[1]! : AI_COOLDOWN_S;
}

/** Si tarda más que esto, el servicio está saturado: mejor avisar que dejar el chat pensando para siempre. */
export const AI_TIMEOUT_MS = 30_000;

export async function askAi(body: unknown, fetchFn: typeof fetch = fetch, timeoutMs = AI_TIMEOUT_MS): Promise<unknown> {
  let res: Response;
  try {
    res = await fetchFn(AI_ENDPOINT, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new AppError((e as Error)?.name === 'TimeoutError' ? 'aiUnavailable' : 'aiNetwork');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const code = aiErrorCode(res.status);
    throw new AppError(code, code === 'aiWait' ? { s: retryAfterSeconds(res.headers.get('retry-after'), json) } : {});
  }
  return json;
}
