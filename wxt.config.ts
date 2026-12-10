import { defineConfig } from 'wxt';

const CHROME_PUBLIC_KEY =
  'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEApLh4VidzTAaJ4SasuzK41LUOlSS0xi9yq0bvC5vMEZQWsjnx0yRzP3TjxUf1GqoBOT2SfQWBYwbdLEkcXbg8+W0n7kQ3EXpDvHipDq+7S7oATNzF47mb5dgOTM015Z12c+roQ3QzF+vTc+upYDzjJbhDu+wBCoeVIovUdQ75aH+cgpyr/+AcFdwCd1mwCD1znRv2JXqrIF5JV6zXqcO0hauz3HdviE4LxptLsFf+HJlrtqeNZTBZLfaXTub64hSQ6bh1BFAkgHYVyRBuuH3ToKaLKqL7ZFe0CrFzhI+YlT+nOu0qm3dHCl3c6aoi75pz4YU6wWu+MSGjKyB9CDx68wIDAQAB';

/**
 * Paquete para la Chrome Web Store: lo arma `npm run zip:cws` (scripts/zip-cws.mjs), que define esta variable.
 * Se compila como producción normal; la variable también llega al código (import.meta.env.WXT_DISTRIBUTION).
 */
// `process` sin tipos de Node: este archivo solo corre en Node, al compilar.
const FOR_CWS = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.WXT_DISTRIBUTION === 'chrome-web-store';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  // Nombres sin versión: los links de descarga del README apuntan siempre a la última Release.
  // El paquete de la Chrome Web Store (`npm run zip:cws`) sale aparte: .output/backlog-manager-chrome-cws.zip.
  ...(FOR_CWS && { outDirTemplate: '{{browser}}-mv{{manifestVersion}}-cws' }),
  zip: {
    artifactTemplate: FOR_CWS ? '{{name}}-{{browser}}-cws.zip' : '{{name}}-{{browser}}.zip',
    sourcesTemplate: '{{name}}-sources.zip',
  },
  manifest: ({ browser }) => ({
    // Nombre y descripción traducidos (public/_locales): la Chrome Web Store muestra la ficha en el idioma de cada usuario.
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    author: 'Guillermo Yarull',
    homepage_url: 'https://github.com/Gyarull/backlog-manager',
    // alarms: el respaldo se agenda con una alarma porque en Chrome el segundo plano se apaga solo.
    // cookies: leer el token de la sesión de Steam (steamLoginSecure). Solo lectura.
    permissions: ['storage', 'alarms', 'cookies'],
    host_permissions: [
      'https://*.steampowered.com/*',
      'https://*.steamcommunity.com/*',
      'https://steamcommunity.com/*',
    ],
    action: { default_title: '__MSG_extName__' },
    // Chrome calcula el ID de una extensión "descomprimida" a partir de la carpeta: si se mueve, cambia el ID
    // y los datos guardados quedan en la extensión vieja. Esta clave pública fija el ID
    // (pnojopeakljomemblmkgmemoldfkkpbp). No es secreta. La Chrome Web Store no la acepta y asigna su propio ID,
    // por eso el paquete de la tienda va sin clave.
    ...(browser !== 'firefox' && !FOR_CWS && { key: CHROME_PUBLIC_KEY }),
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: 'backlog-manager@gyarull',
          // Actualización automática fuera de la tienda: Firefox consulta este archivo (lo publica el workflow).
          // Si algún día se publica como "listed" en Firefox Add-ons, quitar esta línea en esa versión
          // (ver docs/FIREFOX-AMO.md).
          update_url: 'https://raw.githubusercontent.com/Gyarull/backlog-manager/main/updates.json',
          // Requisito de Firefox Add-ons: la extensión no recolecta ni envía datos.
          // El chat con IA envía a Pollinations.ai lo que escribe el usuario: se pide el consentimiento al primer envío.
          data_collection_permissions: { required: ['none'], optional: ['searchTerms'] },
        },
      },
    }),
  }),
});
