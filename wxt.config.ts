import { defineConfig } from 'wxt';

const CHROME_PUBLIC_KEY =
  'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEApLh4VidzTAaJ4SasuzK41LUOlSS0xi9yq0bvC5vMEZQWsjnx0yRzP3TjxUf1GqoBOT2SfQWBYwbdLEkcXbg8+W0n7kQ3EXpDvHipDq+7S7oATNzF47mb5dgOTM015Z12c+roQ3QzF+vTc+upYDzjJbhDu+wBCoeVIovUdQ75aH+cgpyr/+AcFdwCd1mwCD1znRv2JXqrIF5JV6zXqcO0hauz3HdviE4LxptLsFf+HJlrtqeNZTBZLfaXTub64hSQ6bh1BFAkgHYVyRBuuH3ToKaLKqL7ZFe0CrFzhI+YlT+nOu0qm3dHCl3c6aoi75pz4YU6wWu+MSGjKyB9CDx68wIDAQAB';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  // Nombres sin versión: los links de descarga del README apuntan siempre a la última Release.
  zip: {
    artifactTemplate: '{{name}}-{{browser}}.zip',
    sourcesTemplate: '{{name}}-sources.zip',
  },
  manifest: ({ browser }) => ({
    name: 'Backlog Manager',
    description: 'Gestioná tu backlog de Steam, descubrí qué parecidos ya tenés antes de comprar y elegí qué jugar según tu mood. No afiliado con Valve.',
    author: 'Guillermo Yarull',
    homepage_url: 'https://github.com/Gyarull/backlog-manager',
    // alarms: el respaldo se agenda con una alarma porque en Chrome el segundo plano se apaga solo.
    permissions: ['storage', 'alarms'],
    // Solo para "Cerrar sesión de Steam" en Configuración; se pide al usarlo.
    optional_permissions: ['cookies'],
    host_permissions: [
      'https://*.steampowered.com/*',
      'https://*.steamcommunity.com/*',
      'https://steamcommunity.com/*',
    ],
    action: { default_title: 'Backlog Manager' },
    // Chrome calcula el ID de una extensión "descomprimida" a partir de la carpeta: si se mueve, cambia el ID
    // y los datos guardados quedan en la extensión vieja. Esta clave pública fija el ID
    // (pnojopeakljomemblmkgmemoldfkkpbp). No es secreta. La Chrome Web Store no la acepta: quitarla al publicar ahí.
    ...(browser !== 'firefox' && { key: CHROME_PUBLIC_KEY }),
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: 'backlog-manager@gyarull',
          // Actualización automática fuera de la tienda: Firefox consulta este archivo (lo publica el workflow).
          // Si algún día se publica como "listed" en Firefox Add-ons, quitar esta línea en esa versión.
          update_url: 'https://raw.githubusercontent.com/Gyarull/backlog-manager/main/updates.json',
          // Requisito de Firefox Add-ons: la extensión no recolecta ni envía datos.
          data_collection_permissions: { required: ['none'] },
        },
      },
    }),
  }),
});
