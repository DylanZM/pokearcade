import type { ReactNode } from 'react';

interface TooltipProps {
  content: string;
  children: ReactNode;
  side?: 'top' | 'bottom';
  className?: string;
}

/**
 * Small CSS-only tooltip (popper). It shows on hover and keyboard focus and
 * never blocks pointer events, so buttons inside keep their own hover styles.
 */
export default function Tooltip({ content, children, side = 'bottom', className = '' }: TooltipProps) {
  const position =
    side === 'bottom'
      ? 'top-[calc(100%+0.5rem)] translate-y-1 group-hover/tip:translate-y-0 group-focus-within/tip:translate-y-0'
      : 'bottom-[calc(100%+0.5rem)] -translate-y-1 group-hover/tip:translate-y-0 group-focus-within/tip:translate-y-0';

  return (
    <span className={`group/tip relative inline-flex ${className}`}>
      {children}
      <span
        role="tooltip"
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg border-2 border-line bg-night px-2.5 py-1 font-display text-xs font-bold leading-none text-cream opacity-0 shadow-hard-sm transition-[opacity,transform] duration-150 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100 ${position}`}
      >
        {content}
      </span>
    </span>
  );
}
