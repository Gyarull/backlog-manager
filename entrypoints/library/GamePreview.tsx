import { useEffect, useRef, useState } from 'react';
import { headerUrl } from '@/lib/steam';

const DELAY_MS = 350;
const WIDTH = 300;
const HEIGHT = Math.round((WIDTH * 215) / 460); // proporción de header.jpg

/**
 * Imagen del juego al dejar el mouse sobre su nombre. Un solo cartel para toda la tabla:
 * `bind(appid)` da los manejadores para el link. Aparece tras una pausa (recorrer la tabla no lo dispara),
 * debajo del nombre o arriba si no entra, y se va al salir, hacer scroll o click.
 */
export function useGamePreview(alt: (appid: number) => string) {
  const [shown, setShown] = useState<{ appid: number; x: number; y: number } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const hide = () => { window.clearTimeout(timer.current); setShown(null); };
  useEffect(() => {
    window.addEventListener('scroll', hide, { passive: true, capture: true });
    return () => { window.removeEventListener('scroll', hide, { capture: true }); window.clearTimeout(timer.current); };
  }, []);

  const bind = (appid: number) => ({
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const below = r.bottom + 8 + HEIGHT + 8 <= window.innerHeight;
        const x = Math.min(Math.max(8, r.left), window.innerWidth - WIDTH - 16);
        setLoaded(false);
        setShown({ appid, x, y: below ? r.bottom + 8 : r.top - 8 - HEIGHT });
      }, DELAY_MS);
    },
    onMouseLeave: hide,
    onMouseDown: hide,
  });

  const node = shown && (
    // Si la imagen no existe (juego retirado), queda invisible.
    <div className={`game-preview ${loaded ? 'ready' : ''}`} style={{ left: shown.x, top: shown.y, width: WIDTH, height: HEIGHT }} aria-hidden="true">
      <img key={shown.appid} src={headerUrl(shown.appid)} alt={alt(shown.appid)} width={WIDTH} height={HEIGHT}
        onLoad={() => setLoaded(true)} onError={hide} />
    </div>
  );
  return { bind, node };
}
