import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { usePageTransition } from './pageTransition';

const LAUNCH_MS = 260;

/**
 * Gives menu-like rows a short highlight animation, then hands navigation to
 * the shared page transition. Modified clicks (new tab, etc.) and
 * reduced-motion users navigate normally.
 */
export function useLaunchNavigation(duration = LAUNCH_MS) {
  const { go } = usePageTransition();
  const timer = useRef<number | null>(null);
  const [launching, setLaunching] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const launch = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, to: string, id: string) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      event.preventDefault();
      if (launching !== null) return;

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        go(to);
        return;
      }

      setLaunching(id);
      go(to);
      timer.current = window.setTimeout(() => {
        timer.current = null;
        setLaunching(null);
      }, duration + 80);
    },
    [duration, go, launching],
  );

  return { launching, launch };
}
