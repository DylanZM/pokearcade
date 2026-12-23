import { pickOne, sample, shuffle, type Rng } from '@/lib/random';
import { HIGHER_LOWER_STATS, type HigherLowerStatDef } from '@/lib/stats';
import type { Pokemon } from '@/lib/pokemon';

export const STACK_SIZE = 4;
export const START_LIVES = 3;

export const FEEDBACK_MS = {
  correct: 900,
  wrong: 1900,
} as const;

export type StackStatId = 'weight' | 'height' | 'attack' | 'speed' | 'hp' | 'capture';

export const STACK_STATS = HIGHER_LOWER_STATS as (HigherLowerStatDef & { id: StackStatId })[];

export interface StackRound {
  stat: HigherLowerStatDef;
  /** Shuffled cards in the order the player sees them. */
  cards: Pokemon[];
  /** The same cards in their correct order: lowest value first. */
  ordered: Pokemon[];
}

/** Raw comparison value for a Pokémon under the given stat. */
export function statValue(stat: HigherLowerStatDef, pokemon: Pokemon): number {
  return stat.value(pokemon);
}

/** Readable value, for example "460 kg" or "130". */
export function formatStatValue(stat: HigherLowerStatDef, pokemon: Pokemon): string {
  return stat.format(stat.value(pokemon));
}

/** Picks one of the six concrete stats, avoiding the previous round's stat when it can. */
export function pickStat(previous: StackStatId | undefined, rng: Rng = Math.random): HigherLowerStatDef {
  const choices = previous ? STACK_STATS.filter((stat) => stat.id !== previous) : STACK_STATS;
  return pickOne(choices, rng);
}

function pickDistinctGroup(
  pool: readonly Pokemon[],
  stat: HigherLowerStatDef,
  rng: Rng,
): Pokemon[] {
  for (let attempt = 0; attempt < 100; attempt++) {
    const group = sample(pool, STACK_SIZE, rng);
    const values = new Set(group.map((pokemon) => stat.value(pokemon)));
    if (group.length === STACK_SIZE && values.size === STACK_SIZE) return group;
  }

  // Deterministic fallback for very small or tie-heavy pools.
  const start = Math.floor(rng() * pool.length);
  const used = new Set<number>();
  const picked: Pokemon[] = [];
  for (let offset = 0; offset < pool.length && picked.length < STACK_SIZE; offset++) {
    const candidate = pool[(start + offset) % pool.length];
    const value = stat.value(candidate);
    if (used.has(value)) continue;
    used.add(value);
    picked.push(candidate);
  }
  if (picked.length < STACK_SIZE) {
    throw new Error('Not enough Pokémon with distinct stat values to build a Stat Stack round');
  }
  return picked;
}

/** Builds a round with four Pokémon that all have different values for the chosen stat. */
export function buildRound(
  pool: readonly Pokemon[],
  rng: Rng = Math.random,
  previousStat: StackStatId | undefined = undefined,
): StackRound {
  if (pool.length < STACK_SIZE) {
    throw new Error('Stat Stack needs at least four Pokémon');
  }

  const stat = pickStat(previousStat, rng);
  const group = pickDistinctGroup(pool, stat, rng);
  const ordered = [...group].sort(
    (left, right) => stat.value(left) - stat.value(right) || left.id - right.id,
  );

  let cards = shuffle(ordered, rng);
  // Never hand the player the solved order on a silver platter.
  if (cards.every((card, index) => card.id === ordered[index].id)) {
    cards = [...ordered.slice(1), ordered[0]];
  }

  return { stat, cards, ordered };
}

/** True only when four distinct values appear in strictly ascending order. */
export function isCorrectOrder(picked: readonly Pokemon[], stat: HigherLowerStatDef): boolean {
  if (picked.length !== STACK_SIZE) return false;
  for (let index = 1; index < picked.length; index++) {
    if (stat.value(picked[index - 1]) >= stat.value(picked[index])) return false;
  }
  return true;
}

/** One-line solution used in feedback, for example "Pikachu 6 kg → ... → Snorlax 460 kg". */
export function describeOrder(ordered: readonly Pokemon[], stat: HigherLowerStatDef): string {
  return ordered.map((pokemon) => `${pokemon.name} ${formatStatValue(stat, pokemon)}`).join(' → ');
}
