import { useI18n } from '@/components/i18n';

export const PAGE_SIZE = 50;

export function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  const { t } = useI18n();
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(total, page * PAGE_SIZE);
  return (
    <nav className="pager" aria-label={t('pager.label')}>
      <button className="ghost small" disabled={page === 1} onClick={() => onPage(1)} aria-label={t('pager.first')}>«</button>
      <button className="ghost small" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label={t('pager.prev')}>‹</button>
      <span className="muted">{t('pager.range', { from, to, total, page, pages })}</span>
      <button className="ghost small" disabled={page === pages} onClick={() => onPage(page + 1)} aria-label={t('pager.next')}>›</button>
      <button className="ghost small" disabled={page === pages} onClick={() => onPage(pages)} aria-label={t('pager.last')}>»</button>
    </nav>
  );
}
