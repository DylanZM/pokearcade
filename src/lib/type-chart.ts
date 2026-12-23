import { POKEMON_TYPES, type PokemonType } from './pokemon';

export type AttackMultiplier = 0 | 0.25 | 0.5 | 1 | 2 | 4;
export type AttackUnits = 0 | 1 | 2 | 4 | 8 | 16;

export const MULTIPLIERS = ['0', '0.25', '0.5', '1', '2', '4'] as const;
export type MultiplierKey = (typeof MULTIPLIERS)[number];

export const MULTIPLIER_LABELS: Record<MultiplierKey, string> = {
  '0': 'x0',
  '0.25': 'x0.25',
  '0.5': 'x0.5',
  '1': 'x1',
  '2': 'x2',
  '4': 'x4',
};

/**
 * Gen VI+ type chart. Only non-neutral matchups are listed; everything else is x1.
 * Rows are attacking types, keys are defending types.
 */
const MATCHUPS: Record<PokemonType, Partial<Record<PokemonType, number>>> = {
  normal: { rock: 0.5, ghost: 0, steel: 0.5 },
  fire: {
    fire: 0.5,
    water: 0.5,
    grass: 2,
    ice: 2,
    bug: 2,
    rock: 0.5,
    dragon: 0.5,
    steel: 2,
  },
  water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass: {
    fire: 0.5,
    water: 2,
    grass: 0.5,
    poison: 0.5,
    ground: 2,
    flying: 0.5,
    bug: 0.5,
    rock: 2,
    dragon: 0.5,
    steel: 0.5,
  },
  ice: {
    fire: 0.5,
    water: 0.5,
    grass: 2,
    ice: 0.5,
    ground: 2,
    flying: 2,
    dragon: 2,
    steel: 0.5,
  },
  fighting: {
    normal: 2,
    ice: 2,
    poison: 0.5,
    flying: 0.5,
    psychic: 0.5,
    bug: 0.5,
    rock: 2,
    ghost: 0,
    dark: 2,
    steel: 2,
    fairy: 0.5,
  },
  poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground: {
    fire: 2,
    electric: 2,
    grass: 0.5,
    poison: 2,
    flying: 0,
    bug: 0.5,
    rock: 2,
    steel: 2,
  },
  flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug: {
    fire: 0.5,
    grass: 2,
    fighting: 0.5,
    poison: 0.5,
    flying: 0.5,
    psychic: 2,
    ghost: 0.5,
    dark: 2,
    steel: 0.5,
    fairy: 0.5,
  },
  rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
  dragon: { dragon: 2, steel: 0.5, fairy: 0 },
  dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
  fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

export function singleTypeUnits(attack: PokemonType, defense: PokemonType): AttackUnits {
  const multiplier = MATCHUPS[attack][defense] ?? 1;
  if (multiplier === 0) return 0;
  if (multiplier === 0.5) return 2;
  if (multiplier === 2) return 8;
  return 4;
}

/**
 * Exact effectiveness in quarter units, so dual-type math never touches floats.
 * One unit is 0.25x, four units are neutral (1x). Every single-type matchup is
 * 0x, 0.5x, 1x or 2x, so one or two defenders always land on a whole unit.
 */
export function getEffectivenessUnits(
  attack: PokemonType,
  defenders: readonly PokemonType[],
): AttackUnits {
  let combined = 4; // neutral: 4 x 0.25
  for (const defense of defenders) {
    combined = (combined * singleTypeUnits(attack, defense)) / 4;
  }
  return combined as AttackUnits;
}

export function unitsToMultiplier(units: AttackUnits): AttackMultiplier {
  return (units / 4) as AttackMultiplier;
}

export function getEffectiveness(
  attack: PokemonType,
  defenders: readonly PokemonType[],
): AttackMultiplier {
  return unitsToMultiplier(getEffectivenessUnits(attack, defenders));
}

export function multiplierKey(attack: PokemonType, defenders: readonly PokemonType[]): MultiplierKey {
  return String(getEffectiveness(attack, defenders)) as MultiplierKey;
}

/** Normalized 18×18 matrix for display or tests. */
export function buildTypeMatrix(): Record<PokemonType, Record<PokemonType, AttackMultiplier>> {
  const matrix = {} as Record<PokemonType, Record<PokemonType, AttackMultiplier>>;
  for (const attack of POKEMON_TYPES) {
    matrix[attack] = {} as Record<PokemonType, AttackMultiplier>;
    for (const defense of POKEMON_TYPES) {
      matrix[attack][defense] = getEffectiveness(attack, [defense]);
    }
  }
  return matrix;
}
