import { GAMES, type GameSlug } from '@/app/games';
import { getHubRecords, type HubRecords } from '@/lib/records';
import { RECORD_META } from '@/app/gameScores';
import { RECORDS_EVENT, type RecordSavedDetail } from '@/lib/storage';

export interface SyncResult {
  uploaded: number;
  failed: number;
  total: number;
}

/** Maps a localStorage record key back to its game. */
export function recordKeyToGameSlug(key: string): GameSlug | null {
  if (key.startsWith('pokearcade:v1:higher-lower:')) return 'higher-or-lower';
  if (key.startsWith('pokearcade:v1:who-is-that:')) return 'whos-that-pokemon';
  if (key.startsWith('pokearcade:v1:impostor')) return 'impostor';
  if (key.startsWith('pokearcade:v1:type-quiz')) return 'type-quiz';
  if (key.startsWith('pokearcade:v1:stat-stack')) return 'stat-stack';
  if (key.startsWith('pokearcade:v1:pokedoku')) return 'pokedoku';
  if (key.startsWith('pokearcade:v1:poke-dive')) return 'poke-dive';
  return null;
}

export function localBestRecords(): { game: GameSlug; value: number }[] {
  const records = getHubRecords();
  const entries: { game: GameSlug; value: number }[] = [];
  for (const game of GAMES) {
    const value = records[RECORD_META[game.slug].key as keyof HubRecords];
    if (Number.isFinite(value) && value > 0) entries.push({ game: game.slug, value });
  }
  return entries;
}

export async function submitScore(game: GameSlug, value: number): Promise<boolean> {
  try {
    const response = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ game, value }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Uploads every local best on this browser to the signed-in account. */
export async function syncLocalRecords(): Promise<SyncResult> {
  const entries = localBestRecords();
  let uploaded = 0;
  let failed = 0;
  for (const entry of entries) {
    const ok = await submitScore(entry.game, entry.value);
    if (ok) uploaded += 1;
    else failed += 1;
  }
  try {
    window.dispatchEvent(new Event(SCORES_SYNCED_EVENT));
  } catch {
    // Best-effort notification only.
  }
  return { uploaded, failed, total: entries.length };
}

/** Fires a callback whenever a game saves a new local best. */
export function onRecordSaved(callback: (game: GameSlug, value: number) => void): () => void {
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<RecordSavedDetail | undefined>).detail;
    if (!detail || !detail.newBest) return;
    const game = recordKeyToGameSlug(detail.key);
    if (game && detail.value > 0) callback(game, detail.value);
  };
  window.addEventListener(RECORDS_EVENT, listener);
  return () => window.removeEventListener(RECORDS_EVENT, listener);
}

export const SCORES_SYNCED_EVENT = 'pokearcade:scores-synced';
