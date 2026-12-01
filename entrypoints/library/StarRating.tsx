import { useState } from 'react';
import { useI18n } from '@/components/i18n';

const LABELS = ['stars.1', 'stars.2', 'stars.3', 'stars.4', 'stars.5'] as const;

/**
 * Puntaje personal de 1 a 5 estrellas. Click en una estrella para puntuar;
 * click en la misma estrella para borrar el puntaje.
 */
export function StarRating({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  const { t, tn } = useI18n();
  const [hover, setHover] = useState(0);
  const shown = hover || value || 0;
  return (
    <div className="stars" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label={t('library.col.myRating')}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`star ${n <= shown ? 'on' : ''} ${hover ? 'preview' : ''}`}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(value === n ? undefined : n)}
          role="radio"
          aria-checked={value === n}
          aria-label={`${tn('stars.count', n)}: ${t(LABELS[n - 1]!)}`}
          title={value === n ? t('stars.clear') : `${n}/5 · ${t(LABELS[n - 1]!)}`}
        >★</button>
      ))}
    </div>
  );
}
