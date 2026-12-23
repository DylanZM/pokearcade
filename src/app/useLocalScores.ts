import { useEffect, useState } from 'react';
import {
  getHubLeaderboard,
  getHubRecords,
  type HubLeaderboard,
  type HubRecords,
} from '@/lib/records';
import { RECORDS_EVENT } from '@/lib/storage';

export interface LocalScores {
  records: HubRecords;
  leaderboard: HubLeaderboard;
}

/**
 * Reads local records and leaderboards after mount, then keeps them in sync
 * whenever a game writes a new score or another tab changes storage.
 */
export function useLocalScores(): LocalScores | null {
  const [scores, setScores] = useState<LocalScores | null>(null);

  useEffect(() => {
    const refresh = () => {
      setScores({
        records: getHubRecords(),
        leaderboard: getHubLeaderboard(),
      });
    };

    refresh();
    window.addEventListener(RECORDS_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(RECORDS_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return scores;
}
