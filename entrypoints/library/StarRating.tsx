import { useState } from 'react';

const LABELS = ['', 'Malo', 'Flojo', 'Bueno', 'Muy bueno', 'Excelente'];

/**
 * Puntaje personal de 1 a 5 estrellas. Click en una estrella para puntuar;
 * click en la misma estrella para borrar el puntaje.
 */
export function StarRating({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value || 0;
  return (
    <div className="stars" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Mi puntaje">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`star ${n <= shown ? 'on' : ''} ${hover ? 'preview' : ''}`}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(value === n ? undefined : n)}
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}: ${LABELS[n]}`}
          title={value === n ? 'Click para quitar el puntaje' : `${n}/5 · ${LABELS[n]}`}
        >★</button>
      ))}
    </div>
  );
}
