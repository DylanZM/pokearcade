import { pickOne, type Rng } from '@/lib/random';
import { POKEMON_TYPES, TYPE_META, type Pokemon, type PokemonType } from '@/lib/pokemon';
import {
  MULTIPLIERS,
  MULTIPLIER_LABELS,
  getEffectivenessUnits,
  singleTypeUnits,
  unitsToMultiplier,
  type AttackUnits,
  type MultiplierKey,
} from '@/lib/type-chart';

export const QUIZ_DURATION_MS = 60_000;

/** The six answer buttons, always shown in ascending order. */
export const ANSWER_ORDER: readonly MultiplierKey[] = MULTIPLIERS;

export const ANSWER_COPY: Record<MultiplierKey, string> = {
  '0': 'No effect',
  '0.25': 'Double resist',
  '0.5': 'Resists',
  '1': 'Neutral',
  '2': 'Weak',
  '4': 'Double weak',
};

/**
 * Target mix of correct answers. Neutral x1 is deliberately rare so tapping
 * "x1" every round is not a winning strategy.
 */
export const ANSWER_WEIGHTS: Record<AttackUnits, number> = {
  0: 0.12,
  1: 0.12,
  2: 0.2,
  4: 0.16,
  8: 0.2,
  16: 0.2,
};

export const UNIT_ORDER: readonly AttackUnits[] = [0, 1, 2, 4, 8, 16];

export interface TypeQuestion {
  attack: PokemonType;
  defender: Pokemon;
  /** Exact effectiveness in quarter units (1 = x0.25, 4 = x1, 16 = x4). */
  units: AttackUnits;
  answer: MultiplierKey;
  /** Attacking type plus sorted defender types; shared by identical matchups. */
  signature: string;
}

interface QuestionSeed {
  attack: PokemonType;
  defender: Pokemon;
  units: AttackUnits;
}

export type QuestionIndex = Record<AttackUnits, QuestionSeed[]>;

function signatureFor(attack: PokemonType, defender: Pokemon): string {
  return `${attack}:${[...defender.types].sort().join('+')}`;
}

function toQuestion(seed: QuestionSeed): TypeQuestion {
  return {
    attack: seed.attack,
    defender: seed.defender,
    units: seed.units,
    answer: String(unitsToMultiplier(seed.units)) as MultiplierKey,
    signature: signatureFor(seed.attack, seed.defender),
  };
}

const indexCache = new WeakMap<readonly Pokemon[], QuestionIndex>();

/** Precomputes all 18 × pool matchups, grouped by exact quarter-unit outcome. */
export function buildQuestionIndex(pool: readonly Pokemon[]): QuestionIndex {
  const index: QuestionIndex = { 0: [], 1: [], 2: [], 4: [], 8: [], 16: [] };
  for (const attack of POKEMON_TYPES) {
    for (const defender of pool) {
      const units = getEffectivenessUnits(attack, defender.types);
      index[units].push({ attack, defender, units });
    }
  }
  return index;
}

/** Cached index for a given pool array so runs do not recompute every 18 × pool matchup. */
export function getQuestionIndex(pool: readonly Pokemon[]): QuestionIndex {
  const cached = indexCache.get(pool);
  if (cached) return cached;
  const built = buildQuestionIndex(pool);
  indexCache.set(pool, built);
  return built;
}

function pickUnits(
  units: readonly AttackUnits[],
  weights: Partial<Record<AttackUnits, number>>,
  rng: Rng,
): AttackUnits {
  const weightOf = (unit: AttackUnits) => Math.max(0, weights[unit] ?? 1);
  const total = units.reduce<number>((sum, unit) => sum + weightOf(unit), 0);
  if (total <= 0) return pickOne(units, rng);
  let roll = rng() * total;
  for (const unit of units) {
    roll -= weightOf(unit);
    if (roll < 0) return unit;
  }
  return units[units.length - 1];
}

/**
 * Draws a question whose outcome follows the configured weights. The previous
 * matchup and defender can be avoided to keep consecutive rounds varied.
 */
export function pickQuestion(
  pool: readonly Pokemon[],
  rng: Rng = Math.random,
  avoid: { signature?: string | null; defenderId?: number | null } = {},
  weights: Partial<Record<AttackUnits, number>> = ANSWER_WEIGHTS,
): TypeQuestion {
  const index = getQuestionIndex(pool);
  const available = UNIT_ORDER.filter((unit) => index[unit].length > 0);
  if (available.length === 0) throw new Error('Type Quiz needs at least one Pokémon');
  const weighted = available.filter((unit) => (weights[unit] ?? 0) > 0);
  const buckets = weighted.length > 0 ? weighted : available;

  let fallback: TypeQuestion | null = null;
  for (let attempt = 0; attempt < 48; attempt++) {
    const unit = pickUnits(buckets, weights, rng);
    const question = toQuestion(pickOne(index[unit], rng));
    fallback = question;
    const repeatsSignature =
      avoid.signature != null && question.signature === avoid.signature;
    const repeatsDefender =
      avoid.defenderId != null && question.defender.id === avoid.defenderId;
    if (!repeatsSignature && !repeatsDefender) return question;
  }
  return fallback as TypeQuestion;
}

/** "x0.25" style label for a single-type step. */
export function stepLabel(units: AttackUnits): string {
  return `x${units / 4}`;
}

/** Per-type breakdown shown on the reveal, e.g. "x2 vs Fire · x2 vs Flying". */
export function breakdownSteps(question: TypeQuestion): string[] {
  return question.defender.types.map((type) => {
    const step = stepLabel(singleTypeUnits(question.attack, type));
    return `${step} vs ${TYPE_META[type].label}`;
  });
}

export function explainAnswer(question: TypeQuestion): string {
  const attack = TYPE_META[question.attack].label;
  const steps = breakdownSteps(question);
  const total = MULTIPLIER_LABELS[question.answer];
  if (steps.length === 1) {
    return `${attack} is ${steps[0]} — ${total} total.`;
  }
  return `${attack} is ${steps[0]} and ${steps[1]} — ${total} total.`;
}
