export const PAGE_SIZE = 50;

export function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(total, page * PAGE_SIZE);
  return (
    <nav className="pager" aria-label="Paginación">
      <button className="ghost small" disabled={page === 1} onClick={() => onPage(1)} aria-label="Primera página">«</button>
      <button className="ghost small" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label="Anterior">‹</button>
      <span className="muted">{from}–{to} de {total} · página {page} de {pages}</span>
      <button className="ghost small" disabled={page === pages} onClick={() => onPage(page + 1)} aria-label="Siguiente">›</button>
      <button className="ghost small" disabled={page === pages} onClick={() => onPage(pages)} aria-label="Última página">»</button>
    </nav>
  );
}
