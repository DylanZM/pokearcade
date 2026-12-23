import { STAT_IDS } from './stats';
import { readBest, readScores, STORAGE_KEYS } from './storage';

export interface HubRecords {
  higherLower: number;
  whoIsThat: number;
  impostor: number;
  typeQuiz: number;
  statStack: number;
  pokedoku: number;
  pokeDive: number;
}

export type HubLeaderboard = Record<keyof HubRecords, number[]>;

const WHO_IS_THAT_MODES = ['silhouette', 'stats', 'pokedex', 'pixel'] as const;

/** Aggregates the best local result across every stat and clue mode. */
export function getHubRecords(): HubRecords {
  const higherLower = Math.max(
    ...STAT_IDS.map((stat) => readBest(STORAGE_KEYS.higherLower(stat))),
    0,
  );
  const whoIsThat = Math.max(
    ...WHO_IS_THAT_MODES.map((mode) => readBest(STORAGE_KEYS.whoIsThat(mode))),
    0,
  );
  return {
    higherLower,
    whoIsThat,
    impostor: readBest(STORAGE_KEYS.impostor),
    typeQuiz: readBest(STORAGE_KEYS.typeQuiz),
    statStack: readBest(STORAGE_KEYS.statStack),
    pokedoku: readBest(STORAGE_KEYS.pokedoku),
    pokeDive: readBest(STORAGE_KEYS.pokeDive),
  };
}

function mergeScores(keys: readonly string[], limit = 5): number[] {
  const scores = keys.flatMap((key) => readScores(key));
  return scores.sort((left, right) => right - left).slice(0, limit);
}

/**
 * Top runs per game, merged across stat choices and clue modes. Pokédoku only
 * tracks its cumulative solved count, so it exposes a single entry.
 */
export function getHubLeaderboard(): HubLeaderboard {
  const pokedokuBest = readBest(STORAGE_KEYS.pokedoku);
  return {
    higherLower: mergeScores(STAT_IDS.map((stat) => STORAGE_KEYS.higherLower(stat))),
    whoIsThat: mergeScores(WHO_IS_THAT_MODES.map((mode) => STORAGE_KEYS.whoIsThat(mode))),
    impostor: mergeScores([STORAGE_KEYS.impostor]),
    typeQuiz: mergeScores([STORAGE_KEYS.typeQuiz]),
    statStack: mergeScores([STORAGE_KEYS.statStack]),
    pokedoku: pokedokuBest > 0 ? [pokedokuBest] : [],
    pokeDive: mergeScores([STORAGE_KEYS.pokeDive]),
  };
}
