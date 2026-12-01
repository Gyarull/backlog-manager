import { useEffect, type ReactNode } from 'react';
import { useI18n } from '@/components/i18n';

/** Panel lateral de configuración. Se cierra con "← Volver", con Escape o tocando fuera. */
export function ConfigDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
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
      <aside className={`drawer ${open ? 'open' : ''}`} aria-hidden={!open} aria-label={t('config.title')}>
        <header className="drawer-head">
          <button className="ghost small" onClick={onClose} aria-label={t('config.back')}>← {t('config.back')}</button>
          <h2>{t('config.title')}</h2>
        </header>
        <div className="drawer-body">{open && children}</div>
      </aside>
    </>
  );
}
