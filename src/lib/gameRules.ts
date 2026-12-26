import type { GameSlug } from '@/app/games';

/**
 * Global leaderboard rules shared by the browser and API routes.
 * Values are the maximum a legitimate run can produce; anything higher is
 * rejected as an invalid submission.
 */
export const SCORE_GAME_SLUGS = [
  'higher-or-lower',
  'whos-that-pokemon',
  'impostor',
  'type-quiz',
  'stat-stack',
  'pokedoku',
  'poke-dive',
] as const satisfies readonly GameSlug[];

export const MAX_SCORE: Record<GameSlug, number> = {
  'higher-or-lower': 10_000,
  'whos-that-pokemon': 10_000,
  impostor: 10_000,
  'type-quiz': 10_000,
  'stat-stack': 10_000,
  pokedoku: 1_000_000,
  'poke-dive': 7_000,
};

export function isScoreGameSlug(value: unknown): value is GameSlug {
  return typeof value === 'string' && (SCORE_GAME_SLUGS as readonly string[]).includes(value);
}

/** Returns the integer value when it is a valid score for the game, else null. */
export function parseScoreValue(slug: GameSlug, value: unknown): number | null {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric) || !Number.isInteger(numeric)) return null;
  if (numeric <= 0 || numeric > MAX_SCORE[slug]) return null;
  return numeric;
}
