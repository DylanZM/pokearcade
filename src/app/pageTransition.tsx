import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';

export const PAGE_ENTER_MS = 260;
export const PAGE_EXIT_MS = 320;

type Phase = 'idle' | 'enter' | 'exit';

interface PageTransitionValue {
  /** Covers the old page, swaps the route, then reveals the new page. */
  go: (to: string) => void;
}

const PageTransitionContext = createContext<PageTransitionValue | null>(null);

/**
 * Shared route transition. Every menu-like click uses `go` so the route swap
 * happens under a themed wipe instead of flashing the new page in.
 */
export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('idle');
  const busy = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    };
  }, []);

  const go = useCallback(
    (to: string) => {
      if (busy.current) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        navigate(to);
        return;
      }

      busy.current = true;
      setPhase('enter');

      const enterTimer = window.setTimeout(() => {
        navigate(to);
        setPhase('exit');
        const exitTimer = window.setTimeout(() => {
          setPhase('idle');
          busy.current = false;
        }, PAGE_EXIT_MS);
        timers.current.push(exitTimer);
      }, PAGE_ENTER_MS);
      timers.current.push(enterTimer);
    },
    [navigate],
  );

  const value = useMemo(() => ({ go }), [go]);

  return (
    <PageTransitionContext.Provider value={value}>
      {children}
      {phase !== 'idle' && (
        <div className={`page-veil is-${phase}`} aria-hidden="true">
          <span className="page-veil__mark" />
        </div>
      )}
    </PageTransitionContext.Provider>
  );
}

export function usePageTransition(): PageTransitionValue {
  const context = useContext(PageTransitionContext);
  if (!context) {
    throw new Error('usePageTransition must be used inside PageTransitionProvider');
  }
  return context;
}
