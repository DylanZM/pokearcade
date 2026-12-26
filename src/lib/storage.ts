const PREFIX = 'pokearcade:v1';

export const STORAGE_KEYS = {
  higherLower: (stat: string) => `${PREFIX}:higher-lower:${stat}`,
  whoIsThat: (mode: string) => `${PREFIX}:who-is-that:${mode}`,
  impostor: `${PREFIX}:impostor:best-streak`,
  typeQuiz: `${PREFIX}:type-quiz:best-hits`,
  statStack: `${PREFIX}:stat-stack:best-rounds`,
  pokedoku: `${PREFIX}:pokedoku:solved`,
  pokeDive: `${PREFIX}:poke-dive:best-depth`,
  pokeDiveDaily: `${PREFIX}:poke-dive:daily`,
} as const;

export const RECORDS_EVENT = 'pokearcade:records-changed';

export interface RecordSavedDetail {
  key: string;
  value: number;
  newBest: boolean;
}

export const SCORE_HISTORY_LIMIT = 5;
const HISTORY_SUFFIX = ':history';

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Raw localStorage read that never throws (private mode, blocked storage, etc.). */
export function readRaw(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Raw localStorage write that never throws. Returns true when it was stored. */
export function writeRaw(key: string, value: string): boolean {
  try {
    const store = storage();
    if (!store) return false;
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Reads a non-negative integer record; returns 0 when missing or unavailable. */
export function readBest(key: string): number {
  try {
    const raw = readRaw(key);
    if (!raw) return 0;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

function parseScores(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value) && value > 0)
      .map((value) => Math.floor(value))
      .sort((left, right) => right - left)
      .slice(0, SCORE_HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function historyKey(key: string): string {
  return `${key}${HISTORY_SUFFIX}`;
}

function emitRecordsChanged(detail?: RecordSavedDetail) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      detail
        ? new CustomEvent<RecordSavedDetail>(RECORDS_EVENT, { detail })
        : new Event(RECORDS_EVENT),
    );
  } catch {
    // Custom event dispatch is best-effort only.
  }
}

function appendScoreHistory(key: string, value: number, previousBest: number) {
  const raw = readRaw(historyKey(key));
  const existing = raw ? parseScores(raw) : previousBest > 0 ? [previousBest] : [];
  const next = [...existing, value].sort((left, right) => right - left).slice(0, SCORE_HISTORY_LIMIT);
  writeRaw(historyKey(key), JSON.stringify(next));
}

export interface SaveBestOptions {
  /** Store this run in the top-runs leaderboard. Set false for cumulative counts. */
  trackHistory?: boolean;
}

/**
 * Stores a new record when it beats the previous one and keeps a short list of
 * recent top runs for the leaderboard. Returns true only when a new best was written.
 */
export function saveBest(key: string, value: number, options: SaveBestOptions = {}): boolean {
  const best = readBest(key);
  const candidate = Math.max(0, Math.floor(value));
  if (candidate === 0) return false;

  if (options.trackHistory !== false) {
    appendScoreHistory(key, candidate, best);
  }

  let newBest = false;
  if (candidate > best) {
    newBest = writeRaw(key, String(candidate));
  }
  emitRecordsChanged({ key, value: candidate, newBest });
  return newBest;
}

/** Top runs for a record key, falling back to the saved best for older data. */
export function readScores(key: string): number[] {
  const history = parseScores(readRaw(historyKey(key)));
  if (history.length > 0) return history;
  const best = readBest(key);
  return best > 0 ? [best] : [];
}
