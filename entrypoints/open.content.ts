import { send } from '@/lib/messages';
import { takeOpenRequest } from '@/lib/steamClient';

// Llegada desde el link "Backlog Manager" del cliente de Steam: abre la biblioteca y limpia la marca de la URL.
// Corre en toda la tienda porque Steam puede redirigir antes de la página del juego (p.ej. la verificación de edad).
export default defineContentScript({
  matches: ['https://store.steampowered.com/*'],
  main() {
    const clean = takeOpenRequest(location.href);
    if (!clean) return;
    history.replaceState(history.state, '', clean);
    void send({ type: 'openLibrary' });
  },
});
