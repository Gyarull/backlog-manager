// Navegador del cliente de Steam (instala extensiones de la Chrome Web Store): ahí la extensión no puede abrir pestañas.
// Para abrir la biblioteca se manda la página actual al navegador predeterminado con una marca en la URL;
// si la extensión está instalada ahí, el content script de la tienda la ve y abre la biblioteca.

/** Parámetro de la URL que pide abrir la biblioteca al llegar. */
export const OPEN_PARAM = 'backlog-manager';
const OPEN_VALUE = 'open';

/** El navegador del cliente de Steam se identifica como "Valve Steam Client" (antes "Valve Client"). */
export const isSteamClient = (userAgent: string) => /Valve (Steam )?Client/i.test(userAgent);

/** steam:// que abre `pageUrl` (con la marca) en el navegador predeterminado del sistema. */
export function externalOpenUrl(pageUrl: string): string {
  const u = new URL(pageUrl);
  u.searchParams.set(OPEN_PARAM, OPEN_VALUE);
  u.hash = '';
  return `steam://openurl_external/${u.href}`;
}

/** ¿La URL trae la marca? Devuelve la URL sin ella (para limpiar la barra de direcciones) o null. */
export function takeOpenRequest(pageUrl: string): string | null {
  const u = new URL(pageUrl);
  if (u.searchParams.get(OPEN_PARAM) !== OPEN_VALUE) return null;
  u.searchParams.delete(OPEN_PARAM);
  return u.href;
}
