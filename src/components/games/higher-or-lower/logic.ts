import { pickOne, sample, type Rng } from '@/lib/random';
import type { Pokemon } from '@/lib/pokemon';
import {
  getStatDef,
  HIGHER_LOWER_STATS,
  type HigherLowerStatDef,
  type HigherLowerStatId,
} from '@/lib/stats';

export type CompareChoice = 'higher' | 'equal' | 'lower';

export const FEEDBACK_MS = {
  correct: 1050,
  wrong: 1450,
} as const;

/** Compares the hidden right value against the visible left value. */
export function compareValues(left: number, right: number): -1 | 0 | 1 {
  if (right > left) return 1;
  if (right < left) return -1;
  return 0;
}

export function isCorrectChoice(choice: CompareChoice, left: number, right: number): boolean {
  const comparison = compareValues(left, right);
  if (choice === 'higher') return comparison === 1;
  if (choice === 'lower') return comparison === -1;
  return comparison === 0;
}

/** "Random" locks one concrete stat as soon as a run starts. */
export function resolveStat(selected: HigherLowerStatId, rng: Rng = Math.random): HigherLowerStatDef {
  if (selected === 'random') return pickOne(HIGHER_LOWER_STATS, rng);
  return getStatDef(selected);
}

export function pickOpeningPair(
  pool: readonly Pokemon[],
  rng: Rng = Math.random,
): [Pokemon, Pokemon] {
  if (pool.length < 2) throw new Error('Higher or Lower needs at least two Pokémon');
  const [left, right] = sample(pool, 2, rng);
  return [left, right];
}

/**
 * Picks a challenger that has not appeared in the current run. When every
 * Pokémon has been used, the seen set restarts (keeping the current card out).
 */
export function pickNextChallenger(
  pool: readonly Pokemon[],
  seenIds: ReadonlySet<number>,
  currentId: number,
  rng: Rng = Math.random,
): { pokemon: Pokemon; nextSeen: Set<number> } {
  let candidates = pool.filter((pokemon) => pokemon.id !== currentId && !seenIds.has(pokemon.id));
  let nextSeen = new Set(seenIds);
  if (candidates.length === 0) {
    nextSeen = new Set([currentId]);
    candidates = pool.filter((pokemon) => pokemon.id !== currentId);
  }
  if (candidates.length === 0) throw new Error('No challenger available');
  const pokemon = pickOne(candidates, rng);
  nextSeen.add(pokemon.id);
  return { pokemon, nextSeen };
}

export function describeOutcome(
  left: Pokemon,
  right: Pokemon,
  stat: HigherLowerStatDef,
): string {
  const leftValue = stat.format(stat.value(left));
  const rightValue = stat.format(stat.value(right));
  const comparison = compareValues(stat.value(left), stat.value(right));
  if (comparison === 0) return `It’s a tie — both are ${rightValue}.`;
  if (comparison > 0) return `${rightValue} — higher than ${left.name}’s ${leftValue}.`;
  return `${rightValue} — lower than ${left.name}’s ${leftValue}.`;
}
