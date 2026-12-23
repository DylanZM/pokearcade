import { useCallback, useEffect, useRef, useState } from 'react';
import { loadPokedex, type PokedexDataset } from './pokemon';

export type PokedexState =
  | { status: 'loading' }
  | { status: 'ready'; data: PokedexDataset }
  | { status: 'error' };

/** Loads the static National Dex once and exposes a retry for failed fetches. */
export function usePokedex() {
  const [state, setState] = useState<PokedexState>({ status: 'loading' });
  const requestId = useRef(0);

  const load = useCallback(() => {
    const id = ++requestId.current;
    setState({ status: 'loading' });
    loadPokedex()
      .then((data) => {
        if (requestId.current === id) setState({ status: 'ready', data });
      })
      .catch(() => {
        if (requestId.current === id) setState({ status: 'error' });
      });
  }, []);

  useEffect(() => {
    load();
    return () => {
      requestId.current++;
    };
  }, [load]);

  return { state, retry: load };
}
