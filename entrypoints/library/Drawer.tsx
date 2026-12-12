import { useEffect, type ReactNode } from 'react';
import { useI18n } from '@/components/i18n';

/**
 * Panel lateral. Se cierra con "← Volver", con Escape o tocando fuera.
 * Configuración entra por la derecha; Estados y roles, por la izquierda (sale del lado de su botón).
 * Nunca hay dos abiertos: los maneja un solo estado en App.
 */
export function Drawer({ open, onClose, title, side = 'right', footer, children }: {
  open: boolean; onClose: () => void; title: string; side?: 'left' | 'right';
  /** Pie fijo debajo del contenido (no se desplaza con él). */
  footer?: ReactNode; children: ReactNode;
}) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden'; // la tabla de fondo no se desplaza
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [open, onClose]);

  return (
    <>
      <div className={`drawer-backdrop ${open ? 'open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`drawer ${side} ${open ? 'open' : ''}`} aria-hidden={!open} aria-label={title}>
        <header className="drawer-head">
          <button className="ghost small" onClick={onClose} aria-label={t('config.back')}>← {t('config.back')}</button>
          <h2>{title}</h2>
        </header>
        <div className="drawer-body">{open && children}</div>
        {open && footer && <footer className="drawer-foot">{footer}</footer>}
      </aside>
    </>
  );
}
