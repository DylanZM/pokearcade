import { STAT_IDS } from './stats';
import { readBest, STORAGE_KEYS } from './storage';

export interface HubRecords {
  higherLower: number;
  whoIsThat: number;
  impostor: number;
  typeQuiz: number;
  statStack: number;
  pokedoku: number;
  pokeDive: number;
}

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
