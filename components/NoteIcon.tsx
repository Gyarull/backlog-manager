/** Ícono de nota (hoja con renglones). Con nota: renglones; sin nota: un "+". Usa currentColor. */
export const NoteIcon = ({ filled, size = 18 }: { filled: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 3h9l4 4v14H6z" fill={filled ? 'currentColor' : 'none'} fillOpacity={filled ? 0.18 : 0} />
    <path d="M15 3v4h4" />
    {filled ? <path d="M9 12h7M9 15.5h7M9 19h4" /> : <path d="M12.5 11v7M9 14.5h7" />}
  </svg>
);
