import { useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import { onRecordSaved, SCORES_SYNCED_EVENT, submitScore } from '@/lib/scoreSync';

/**
 * When a signed-in player finishes a run, uploads the new best to their account.
 * Guests never send scores; their records stay in localStorage.
 */
export default function ScoreSyncBridge() {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const unsubscribe = onRecordSaved((game, value) => {
      void submitScore(game, value).then((ok) => {
        if (ok && active) window.dispatchEvent(new Event(SCORES_SYNCED_EVENT));
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId]);

  return null;
}
