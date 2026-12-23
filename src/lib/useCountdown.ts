import { useEffect, useRef, useState } from 'react';

export interface CountdownOptions {
  durationMs: number;
  /** When false the clock freezes and keeps its remaining time. */
  running: boolean;
  /** Changing this value reloads the clock back to durationMs. */
  resetKey: number | string;
  /** Called once when the clock reaches zero. */
  onExpire: () => void;
}

/**
 * rAF-driven countdown that pauses while a tab is hidden. Only the component
 * that calls this hook re-renders every frame, so keep it in a small timer.
 */
export function useCountdown({
  durationMs,
  running,
  resetKey,
  onExpire,
}: CountdownOptions): number {
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const remainingRef = useRef(durationMs);
  const expireRef = useRef(onExpire);
  const firedRef = useRef(false);

  useEffect(() => {
    expireRef.current = onExpire;
  });

  // Reset before the ticking effect starts: effects run in declaration order.
  useEffect(() => {
    firedRef.current = false;
    remainingRef.current = durationMs;
    setRemainingMs(durationMs);
  }, [durationMs, resetKey]);

  useEffect(() => {
    if (!running) return;

    let frame = 0;
    let last: number | null = document.visibilityState === 'visible' ? performance.now() : null;

    const tick = () => {
      const now = performance.now();
      if (last === null) {
        last = now;
      } else {
        const elapsed = now - last;
        last = now;
        const next = Math.max(0, remainingRef.current - elapsed);
        remainingRef.current = next;
        setRemainingMs(next);
        if (next <= 0) {
          if (!firedRef.current) {
            firedRef.current = true;
            expireRef.current();
          }
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    const onVisibilityChange = () => {
      cancelAnimationFrame(frame);
      if (document.visibilityState === 'visible') {
        // Resume from the frozen remainder; hidden time never counts.
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [running, resetKey]);

  return remainingMs;
}
