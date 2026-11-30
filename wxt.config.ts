import { defineConfig } from 'wxt';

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
    permissions: ['storage'],
    // Solo para "Cerrar sesión de Steam" en Configuración; se pide al usarlo.
    optional_permissions: ['cookies'],
    host_permissions: [
      'https://*.steampowered.com/*',
      'https://*.steamcommunity.com/*',
      'https://steamcommunity.com/*',
    ],
    action: { default_title: 'Backlog Manager' },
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
