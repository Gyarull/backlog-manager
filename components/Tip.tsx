import type { ReactNode } from 'react';

/**
 * Tooltip propio (mismo estilo que el de las notas): aparece al pasar el mouse o al enfocar lo que envuelve.
 * `align`: hacia dónde se ancla el cartel respecto del elemento.
 */
export function Tip({ text, align = 'left', children }: { text: ReactNode; align?: 'left' | 'right'; children: ReactNode }) {
  return (
    <span className={`tip-wrap ${align}`}>
      {children}
      <span className="tip" role="tooltip">{text}</span>
    </span>
  );
}
