import { useEffect, useRef, useState } from 'react';

interface AnimatedScoreProps {
  value: number;
  /** Formats the displayed number. Defaults to the raw integer. */
  format?: (value: number) => string;
  className?: string;
  /** Tween length in milliseconds. */
  duration?: number;
}

/**
 * Score number that counts up or down to a new value and pops on change.
 * Respects prefers-reduced-motion by jumping straight to the new value.
 */
export default function AnimatedScore({
  value,
  format,
  className = '',
  duration = 420,
}: AnimatedScoreProps) {
  const [display, setDisplay] = useState(value);
  const [bump, setBump] = useState(0);
  const fromRef = useRef(value);
  const frameRef = useRef<number | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      fromRef.current = value;
      setDisplay(value);
      return;
    }
    const from = fromRef.current;
    if (from === value) return;

    setBump((count) => count + 1);
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || duration <= 0) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }

    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(from + (value - from) * eased);
      fromRef.current = current;
      setDisplay(current);
      if (progress < 1) {
        frameRef.current = window.requestAnimationFrame(step);
      } else {
        fromRef.current = value;
        setDisplay(value);
      }
    };
    frameRef.current = window.requestAnimationFrame(step);
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, [value, duration]);

  return (
    <span
      key={bump}
      className={`inline-block ${bump > 0 ? 'animate-score-pop' : ''} ${className}`.trim()}
    >
      {format ? format(display) : String(display)}
    </span>
  );
}
