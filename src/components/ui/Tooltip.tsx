import { useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';

interface TooltipProps {
  content: string;
  children: ReactNode;
  side?: 'top' | 'bottom';
  align?: 'start' | 'center' | 'end';
  className?: string;
}

/**
 * Small hover/focus tooltip. Hovering or keyboard-focusing the control shows it;
 * pointer presses hide it so it never stays stuck after a click.
 */
export default function Tooltip({
  content,
  children,
  side = 'bottom',
  align = 'center',
  className = '',
}: TooltipProps) {
  const [open, setOpen] = useState(false);

  const handleFocus = (event: FocusEvent<HTMLSpanElement>) => {
    const target = event.target;
    if (target instanceof HTMLElement && target.matches(':focus-visible')) {
      setOpen(true);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.key === 'Escape') setOpen(false);
  };

  return (
    <span
      className={`tip ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocusCapture={handleFocus}
      onBlurCapture={() => setOpen(false)}
      onPointerDown={() => setOpen(false)}
      onKeyDown={handleKeyDown}
    >
      {children}
      <span
        role="tooltip"
        aria-hidden={!open}
        data-side={side}
        data-align={align}
        className={`tip__bubble ${open ? 'is-open' : ''}`}
      >
        {content}
      </span>
    </span>
  );
}
