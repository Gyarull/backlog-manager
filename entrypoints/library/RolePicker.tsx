import { useEffect, useRef, useState } from 'react';
import { toggleRol } from '@/lib/taxonomy';
import type { RolDef } from '@/lib/types';
import { useI18n } from '@/components/i18n';

interface Props {
  value: string[];
  roles: RolDef[];
  onChange: (roles: string[]) => void;
}

/** A partir de cuántos roles se muestra el buscador. */
const SEARCH_FROM = 6;

/**
 * Roles como globos: los asignados se ven en la celda con ✕ para quitarlos;
 * "+" abre los demás para activarlos con un click. La descripción es solo tooltip.
 */
export function RolePicker({ value, roles, onChange }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const desc = (name: string) => roles.find((r) => r.name === name)?.desc || undefined;

  useEffect(() => {
    if (!open) { setQ(''); return; }
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const needle = q.trim().toLowerCase();
  const shown = roles.filter((r) => !needle || r.name.toLowerCase().includes(needle));

  return (
    <div className="role-picker" ref={ref}>
      {value.map((r) => (
        <span key={r} className="pill on" title={desc(r)}>
          {r}
          <button type="button" className="pill-x" onClick={() => onChange(value.filter((x) => x !== r))} aria-label={t('roles.remove', { name: r })}>×</button>
        </span>
      ))}
      <button type="button" className={`pill add ${open ? 'open' : ''}`} onClick={() => setOpen((o) => !o)}
        title={t('bulk.addRole')} aria-label={t('bulk.addRole')}>+</button>
      {open && (
        <div className="role-pop">
          {roles.length >= SEARCH_FROM && (
            <input autoFocus className="role-search" placeholder={t('roles.filter')} value={q} onChange={(e) => setQ(e.target.value)} />
          )}
          <div className="pills">
            {shown.map((r) => (
              <button key={r.name} type="button" className={`pill ${value.includes(r.name) ? 'on' : ''}`}
                title={r.desc || undefined} onClick={() => onChange(toggleRol(value, r.name))}>
                {r.name}
              </button>
            ))}
            {!shown.length && <span className="muted">{roles.length ? t('roles.noMatches') : t('roles.createInConfig')}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
