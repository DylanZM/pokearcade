import { sample, type Rng } from '@/lib/random';
import { POKEMON_TYPES, TYPE_META, type Pokemon, type PokemonType } from '@/lib/pokemon';

export const DIVE_CONFIG = {
  prompts: 7,
  promptMs: 20_000,
  maxDepth: 7000,
  minAnswers: 12,
} as const;

export type DivePromptKind = 'type' | 'generation' | 'special';

export interface DivePrompt {
  id: string;
  /** Completes the sentence "Name ...". */
  label: string;
  kind: DivePromptKind;
  type?: PokemonType;
  matches: (pokemon: Pokemon, pool?: readonly Pokemon[]) => boolean;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'] as const;

const TYPE_PROMPTS: DivePrompt[] = POKEMON_TYPES.map((type) => ({
  id: `type-${type}`,
  label: `a ${TYPE_META[type].label}-type Pokémon`,
  kind: 'type' as const,
  type,
  matches: (pokemon) => pokemon.types.includes(type),
}));

const GEN_PROMPTS: DivePrompt[] = ROMAN.map((roman, index) => {
  const generation = index + 1;
  return {
    id: `gen-${generation}`,
    label: `a Pokémon from Generation ${roman}`,
    kind: 'generation' as const,
    matches: (pokemon: Pokemon) => pokemon.gen === generation,
  };
});

const SPECIAL_PROMPTS: DivePrompt[] = [
  {
    id: 'dual-type',
    label: 'a dual-type Pokémon',
    kind: 'special',
    matches: (pokemon) => pokemon.types.length === 2,
  },
  {
    id: 'single-type',
    label: 'a single-type Pokémon',
    kind: 'special',
    matches: (pokemon) => pokemon.types.length === 1,
  },
  {
    id: 'no-evolution',
    label: 'a Pokémon that does not evolve',
    kind: 'special',
    matches: (pokemon) => pokemon.evo.length === 1,
  },
  {
    id: 'three-stage',
    label: 'a Pokémon from a 3-stage evolution family',
    kind: 'special',
    matches: (pokemon) => pokemon.evo.length >= 3,
  },
  {
    id: 'tall',
    label: 'a Pokémon taller than 2 m',
    kind: 'special',
    matches: (pokemon) => pokemon.height > 20,
  },
  {
    id: 'short',
    label: 'a Pokémon shorter than 0.5 m',
    kind: 'special',
    matches: (pokemon) => pokemon.height < 5,
  },
  {
    id: 'heavy',
    label: 'a Pokémon heavier than 100 kg',
    kind: 'special',
    matches: (pokemon) => pokemon.weight > 1000,
  },
  {
    id: 'light',
    label: 'a Pokémon lighter than 10 kg',
    kind: 'special',
    matches: (pokemon) => pokemon.weight < 100,
  },
  {
    id: 'fast',
    label: 'a Pokémon with Speed 100 or higher',
    kind: 'special',
    matches: (pokemon) => pokemon.stats[5] >= 100,
  },
  {
    id: 'attacker',
    label: 'a Pokémon with Attack 110 or higher',
    kind: 'special',
    matches: (pokemon) => pokemon.stats[1] >= 110,
  },
  {
    id: 'bulky',
    label: 'a Pokémon with HP 100 or higher',
    kind: 'special',
    matches: (pokemon) => pokemon.stats[0] >= 100,
  },
  {
    id: 'legendary',
    label: 'a Legendary Pokémon',
    kind: 'special',
    matches: (pokemon) => pokemon.legendary,
  },
  {
    id: 'mythical',
    label: 'a Mythical Pokémon',
    kind: 'special',
    matches: (pokemon) => pokemon.mythical,
  },
  {
    id: 'mega-form',
    label: 'a Pokémon that can Mega Evolve',
    kind: 'special',
    matches: (pokemon, pool) => {
      if (pokemon.form === 'mega') return true;
      if (!pool) return false;
      return pool.some((entry) => entry.form === 'mega' && entry.dexNo === pokemon.dexNo);
    },
  },
  {
    id: 'gmax-form',
    label: 'a Gigantamax Pokémon',
    kind: 'special',
    matches: (pokemon) => pokemon.form === 'gmax',
  },
  {
    id: 'regional-form',
    label: 'a regional-form Pokémon',
    kind: 'special',
    matches: (pokemon) => pokemon.form === 'regional',
  },
];

export const DIVE_PROMPTS: DivePrompt[] = [
  ...TYPE_PROMPTS,
  ...GEN_PROMPTS,
  ...SPECIAL_PROMPTS,
];

export function validAnswers(pool: readonly Pokemon[], prompt: DivePrompt): Pokemon[] {
  return pool.filter((pokemon) => prompt.matches(pokemon, pool));
}

/** Picks seven distinct prompts that each have enough valid answers in the pool. */
export function pickDivePrompts(
  pool: readonly Pokemon[],
  rng: Rng = Math.random,
  count: number = DIVE_CONFIG.prompts,
): DivePrompt[] {
  const usable = DIVE_PROMPTS.filter(
    (prompt) => validAnswers(pool, prompt).length >= DIVE_CONFIG.minAnswers,
  );
  if (usable.length < count) {
    throw new Error('Not enough usable prompts for this pool');
  }
  return sample(usable, count, rng);
}

export interface DiveScore {
  /** Metres gained, from 100 to 1000 in steps of 10. */
  depth: number;
  tier: string;
  /** 0 = most obvious answer, 1 = rarest answer for this prompt. */
  percentile: number;
  rank: number;
  total: number;
}

/**
 * Rarity heuristic: lower National Dex numbers are more famous, so the first
 * valid answers are the obvious picks and later ones dig deeper. Ties in fame
 * are broken by dex order, which is deterministic and testable.
 */
export function tierFor(percentile: number): string {
  if (percentile < 0.25) return 'Plankton';
  if (percentile < 0.5) return 'Reef dweller';
  if (percentile < 0.75) return 'Deep cut';
  return 'One in a Krillion';
}

export function scoreAnswer(
  pool: readonly Pokemon[],
  prompt: DivePrompt,
  answer: Pokemon,
): DiveScore | null {
  if (!prompt.matches(answer, pool)) return null;
  const valid = validAnswers(pool, prompt).sort((left, right) => left.id - right.id);
  const rank = valid.findIndex((pokemon) => pokemon.id === answer.id);
  if (rank < 0) return null;

  const total = valid.length;
  const percentile = total <= 1 ? 1 : rank / (total - 1);
  const depth = Math.round((100 + 900 * percentile) / 10) * 10;
  return { depth, tier: tierFor(percentile), percentile, rank, total };
}

export function diveZone(depthMeters: number): string {
  if (depthMeters <= 0) return 'Back on the surface';
  if (depthMeters < 1500) return 'Sunlight zone';
  if (depthMeters < 3200) return 'Twilight zone';
  if (depthMeters < 5200) return 'Midnight zone';
  if (depthMeters < DIVE_CONFIG.maxDepth) return 'The abyss';
  return 'One in a Krillion';
}
