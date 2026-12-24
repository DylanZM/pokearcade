import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { MouseEvent } from 'react';

const LAUNCH_MS = 240;

/**
 * Gives cabinet rows a short launch animation before the route changes.
 * Modified clicks (new tab, etc.) and reduced-motion users navigate normally.
 */
export function useLaunchNavigation(duration = LAUNCH_MS) {
  const navigate = useNavigate();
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
        navigate(to);
        return;
      }

      setLaunching(id);
      timer.current = window.setTimeout(() => {
        timer.current = null;
        navigate(to);
      }, duration);
    },
    [duration, launching, navigate],
  );

  return { launching, launch };
}
