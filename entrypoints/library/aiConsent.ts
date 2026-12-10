import { AI_DATA_COLLECTION } from '@/lib/pollinations';

/** Firefox: ya aceptó el envío de datos del chat (data_collection), para no volver a preguntar. */
const CONSENT_KEY = 'bm:aiConsent';

/**
 * Firefox pide consentimiento para enviar datos (data_collection_permissions). Hay que llamarlo durante un click,
 * sin esperas antes. En Chrome no hay nada que pedir; si Firefox no conoce ese permiso (versiones viejas), tampoco.
 */
export function requestAiConsent(): Promise<boolean> {
  if (!import.meta.env.FIREFOX || localStorage.getItem(CONSENT_KEY)) return Promise.resolve(true);
  return browser.permissions.request({ data_collection: AI_DATA_COLLECTION } as Parameters<typeof browser.permissions.request>[0])
    .then((ok) => { if (ok) localStorage.setItem(CONSENT_KEY, '1'); return ok; })
    .catch(() => true);
}
