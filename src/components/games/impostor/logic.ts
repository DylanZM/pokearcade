import { pickOne, sample, shuffle, type Rng } from '@/lib/random';
import {
  GENERATION_ROMAN,
  TYPE_META,
  formatHeight,
  formatWeight,
  type Pokemon,
  type PokemonType,
} from '@/lib/pokemon';

export type ImpostorRuleId =
  | 'generation'
  | 'shared-type'
  | 'heaviest'
  | 'tallest'
  | 'fastest'
  | 'attack';

type ValueRuleId = 'heaviest' | 'tallest' | 'fastest' | 'attack';

export interface ImpostorRule {
  id: ImpostorRuleId;
  label: string;
  /** Short summary for the rule book. */
  short: string;
  /** Full instruction shown while the round is live. */
  instruction: string;
}

export const IMPOSTOR_CONFIG = {
  lives: 3,
  roundMs: 10_000,
  options: 4,
} as const;

export const IMPOSTOR_RULES: readonly ImpostorRule[] = [
  {
    id: 'generation',
    label: 'Same Generation',
    short: 'Three share a generation.',
    instruction:
      'Three of these Pokémon first appeared in the same generation. Tap the one that doesn’t belong.',
  },
  {
    id: 'shared-type',
    label: 'Shared Type',
    short: 'Three share a type.',
    instruction:
      'Three of these Pokémon share a type. Tap the one that doesn’t have it.',
  },
  {
    id: 'heaviest',
    label: 'Heaviest',
    short: 'Pick the heaviest.',
    instruction: 'Three of these Pokémon are lighter. Tap the heaviest one.',
  },
  {
    id: 'tallest',
    label: 'Tallest',
    short: 'Pick the tallest.',
    instruction: 'Three of these Pokémon are shorter. Tap the tallest one.',
  },
  {
    id: 'fastest',
    label: 'Fastest',
    short: 'Highest base Speed.',
    instruction: 'Three of these Pokémon are slower. Tap the one with the highest base Speed.',
  },
  {
    id: 'attack',
    label: 'Highest Attack',
    short: 'Highest base Attack.',
    instruction: 'Three of these Pokémon have a lower base Attack. Tap the one with the highest Attack.',
  },
];

export function getRule(id: ImpostorRuleId): ImpostorRule {
  return IMPOSTOR_RULES.find((rule) => rule.id === id) ?? IMPOSTOR_RULES[0];
}

export function isValueRule(id: ImpostorRuleId): id is ValueRuleId {
  return id === 'heaviest' || id === 'tallest' || id === 'fastest' || id === 'attack';
}

const VALUE_RULES: Record<
  ValueRuleId,
  {
    value: (pokemon: Pokemon) => number;
    fact: (value: number) => string;
    explanation: (name: string, value: number) => string;
  }
> = {
  heaviest: {
    value: (pokemon) => pokemon.weight,
    fact: (value) => formatWeight(value),
    explanation: (name, value) => `${name} is the heaviest at ${formatWeight(value)}.`,
  },
  tallest: {
    value: (pokemon) => pokemon.height,
    fact: (value) => formatHeight(value),
    explanation: (name, value) => `${name} is the tallest at ${formatHeight(value)}.`,
  },
  fastest: {
    value: (pokemon) => pokemon.stats[5],
    fact: (value) => `${value} Spe`,
    explanation: (name, value) => `${name} is the fastest with ${value} base Speed.`,
  },
  attack: {
    value: (pokemon) => pokemon.stats[1],
    fact: (value) => `${value} Atk`,
    explanation: (name, value) => `${name} has the highest base Attack at ${value}.`,
  },
};

export interface ImpostorPuzzle {
  rule: ImpostorRule;
  /** Four Pokémon in display order. */
  options: Pokemon[];
  impostorId: number;
  impostorIndex: number;
  /** Sorted ids of the four options, used to avoid repeating the same board. */
  signature: string;
  /** Small reveal label per Pokémon id (gen, shared type or stat value). */
  facts: Record<number, string>;
  explanation: string;
  /** Only set for the Shared Type rule. */
  sharedType?: PokemonType;
}

function assemblePuzzle(
  rule: ImpostorRule,
  triple: readonly Pokemon[],
  impostor: Pokemon,
  rng: Rng,
  facts: Record<number, string>,
  explanation: string,
  sharedType?: PokemonType,
): ImpostorPuzzle {
  const options = shuffle([...triple, impostor], rng);
  return {
    rule,
    options,
    impostorId: impostor.id,
    impostorIndex: options.findIndex((pokemon) => pokemon.id === impostor.id),
    signature: options
      .map((pokemon) => pokemon.id)
      .sort((a, b) => a - b)
      .join('-'),
    facts,
    explanation,
    ...(sharedType ? { sharedType } : {}),
  };
}

function buildGenerationPuzzle(
  pool: readonly Pokemon[],
  rule: ImpostorRule,
  rng: Rng,
): ImpostorPuzzle {
  const groups = new Map<number, Pokemon[]>();
  for (const pokemon of pool) {
    const group = groups.get(pokemon.gen);
    if (group) group.push(pokemon);
    else groups.set(pokemon.gen, [pokemon]);
  }
  const eligible = [...groups.values()].filter((group) => group.length >= 3);
  if (eligible.length < 2) {
    throw new Error('Same Generation needs at least two generations with three Pokémon each');
  }

  for (let attempt = 0; attempt < 80; attempt++) {
    const triple = sample(pickOne(eligible, rng), 3, rng);
    const generation = triple[0].gen;
    const impostor = pickOne(
      pool.filter((pokemon) => pokemon.gen !== generation),
      rng,
    );
    const facts: Record<number, string> = {};
    for (const pokemon of [...triple, impostor]) {
      facts[pokemon.id] = `Generation ${GENERATION_ROMAN[pokemon.gen] ?? pokemon.gen}`;
    }
    const explanation = `Three of them debuted in Generation ${
      GENERATION_ROMAN[generation] ?? generation
    }. ${impostor.name} is from Generation ${GENERATION_ROMAN[impostor.gen] ?? impostor.gen}.`;
    return assemblePuzzle(rule, triple, impostor, rng, facts, explanation);
  }
  throw new Error('Could not build a Same Generation puzzle');
}

function buildSharedTypePuzzle(
  pool: readonly Pokemon[],
  rule: ImpostorRule,
  rng: Rng,
): ImpostorPuzzle {
  const groups = new Map<PokemonType, Pokemon[]>();
  for (const pokemon of pool) {
    for (const type of pokemon.types) {
      const group = groups.get(type);
      if (group) group.push(pokemon);
      else groups.set(type, [pokemon]);
    }
  }
  const eligible = [...groups.entries()].filter(([, group]) => group.length >= 3);
  if (eligible.length === 0) {
    throw new Error('Shared Type needs a type with at least three Pokémon');
  }

  for (let attempt = 0; attempt < 120; attempt++) {
    const [type, group] = pickOne(eligible, rng);
    const triple = sample(group, 3, rng);
    // The impostor must share no type at all with the other three, so there is
    // no second "three share a type" reading that could fit another Pokémon.
    const usedTypes = new Set<PokemonType>(triple.flatMap((pokemon) => pokemon.types));
    const outsiders = pool.filter((pokemon) =>
      pokemon.types.every((candidateType) => !usedTypes.has(candidateType)),
    );
    if (outsiders.length === 0) continue;

    const impostor = pickOne(outsiders, rng);
    const label = TYPE_META[type].label;
    const facts: Record<number, string> = {};
    for (const pokemon of [...triple, impostor]) {
      facts[pokemon.id] = pokemon.id === impostor.id ? `No ${label} type` : label;
    }
    const explanation = `Three of them share the ${label} type. ${impostor.name} doesn’t.`;
    return assemblePuzzle(rule, triple, impostor, rng, facts, explanation, type);
  }
  throw new Error('Could not build a Shared Type puzzle');
}

function buildValuePuzzle(
  pool: readonly Pokemon[],
  rule: ImpostorRule,
  rng: Rng,
): ImpostorPuzzle {
  const ruleId = rule.id as ValueRuleId;
  const { value, fact, explanation } = VALUE_RULES[ruleId];
  const sorted = [...pool].sort((a, b) => value(a) - value(b));

  // There are at least three strictly smaller Pokémon exactly when the third
  // smallest value in the whole pool is strictly below this Pokémon's value.
  const eligible = sorted.filter(
    (pokemon, index) => index >= 3 && value(sorted[2]) < value(pokemon),
  );
  if (eligible.length === 0) {
    throw new Error(`${rule.label} needs more varied values in the pool`);
  }

  const impostor = pickOne(eligible, rng);
  const impostorValue = value(impostor);
  const lower = sorted.filter((pokemon) => value(pokemon) < impostorValue);
  // Bias distractors toward the upper end of the lower values so the call is close.
  const windowSize = Math.max(6, Math.ceil(lower.length * 0.25));
  const shortlist = lower.slice(Math.max(0, lower.length - windowSize));
  const triple = sample(shortlist, 3, rng);

  const facts: Record<number, string> = {};
  for (const pokemon of [...triple, impostor]) {
    facts[pokemon.id] = fact(value(pokemon));
  }
  return assemblePuzzle(rule, triple, impostor, rng, facts, explanation(impostor.name, impostorValue));
}

/** Builds a valid puzzle for one specific rule. */
export function generatePuzzleForRule(
  pool: readonly Pokemon[],
  ruleId: ImpostorRuleId,
  rng: Rng = Math.random,
): ImpostorPuzzle {
  if (pool.length < IMPOSTOR_CONFIG.options) {
    throw new Error('The Impostor needs at least four Pokémon');
  }
  const rule = getRule(ruleId);
  if (ruleId === 'generation') return buildGenerationPuzzle(pool, rule, rng);
  if (ruleId === 'shared-type') return buildSharedTypePuzzle(pool, rule, rng);
  return buildValuePuzzle(pool, rule, rng);
}

/**
 * Picks a random rule and board. The optional avoid hints prevent the same
 * rule or the exact same four Pokémon from appearing twice in a row.
 */
export function pickPuzzle(
  pool: readonly Pokemon[],
  rng: Rng = Math.random,
  avoid: { ruleId?: ImpostorRuleId | null; signature?: string | null } = {},
): ImpostorPuzzle {
  const preferred = avoid.ruleId
    ? IMPOSTOR_RULES.filter((rule) => rule.id !== avoid.ruleId)
    : IMPOSTOR_RULES;
  const rulePool = preferred.length > 0 ? preferred : IMPOSTOR_RULES;
  let fallback: ImpostorPuzzle | null = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const puzzle = generatePuzzleForRule(pool, pickOne(rulePool, rng).id, rng);
    fallback = puzzle;
    if (!avoid.signature || puzzle.signature !== avoid.signature) return puzzle;
  }
  return fallback as ImpostorPuzzle;
}
