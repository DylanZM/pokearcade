const PREFIX = 'pokearcade:v1';

export const STORAGE_KEYS = {
  higherLower: (stat: string) => `${PREFIX}:higher-lower:${stat}`,
  whoIsThat: (mode: string) => `${PREFIX}:who-is-that:${mode}`,
  impostor: `${PREFIX}:impostor:best-streak`,
  typeQuiz: `${PREFIX}:type-quiz:best-hits`,
  statStack: `${PREFIX}:stat-stack:best-rounds`,
  pokedoku: `${PREFIX}:pokedoku:solved`,
  pokeDive: `${PREFIX}:poke-dive:best-depth`,
} as const;

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Reads a non-negative integer record; returns 0 when missing or unavailable. */
export function readBest(key: string): number {
  try {
    const raw = storage()?.getItem(key);
    if (!raw) return 0;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

/**
 * Stores a new record when it beats the previous one.
 * Returns true only when a new best was written.
 */
export function saveBest(key: string, value: number): boolean {
  const best = readBest(key);
  const candidate = Math.max(0, Math.floor(value));
  if (candidate <= best || candidate === 0) return false;
  try {
    storage()?.setItem(key, String(candidate));
    return true;
  } catch {
    return false;
  }
}
