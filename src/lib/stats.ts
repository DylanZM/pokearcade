import { STORAGE_KEYS } from './storage';

export type HigherLowerStatId =
  | 'weight'
  | 'height'
  | 'attack'
  | 'speed'
  | 'hp'
  | 'capture'
  | 'random';

export interface HigherLowerStatDef {
  id: HigherLowerStatId;
  label: string;
  shortLabel: string;
  /** Native integer units used for comparisons (decimetres, hectograms or stat points). */
  value: (pokemon: import('./pokemon').Pokemon) => number;
  format: (raw: number) => string;
  helper: string;
}

const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

export const HIGHER_LOWER_STATS: HigherLowerStatDef[] = [
  {
    id: 'weight',
    label: 'Weight',
    shortLabel: 'Weight',
    value: (pokemon) => pokemon.weight,
    format: (raw) => `${decimal.format(raw / 10)} kg`,
    helper: 'Heavier or lighter? Pokédex weight in kilograms.',
  },
  {
    id: 'height',
    label: 'Height',
    shortLabel: 'Height',
    value: (pokemon) => pokemon.height,
    format: (raw) => `${decimal.format(raw / 10)} m`,
    helper: 'Taller or shorter? Pokédex height in metres.',
  },
  {
    id: 'attack',
    label: 'Base Attack',
    shortLabel: 'Attack',
    value: (pokemon) => pokemon.stats[1],
    format: (raw) => String(raw),
    helper: 'Raw physical Attack stat, before natures or training.',
  },
  {
    id: 'speed',
    label: 'Base Speed',
    shortLabel: 'Speed',
    value: (pokemon) => pokemon.stats[5],
    format: (raw) => String(raw),
    helper: 'Raw Speed stat, before natures or training.',
  },
  {
    id: 'hp',
    label: 'Base HP',
    shortLabel: 'HP',
    value: (pokemon) => pokemon.stats[0],
    format: (raw) => String(raw),
    helper: 'Raw HP stat, before EV training or level scaling.',
  },
  {
    id: 'capture',
    label: 'Catch Rate',
    shortLabel: 'Catch rate',
    value: (pokemon) => pokemon.capture,
    format: (raw) => String(raw),
    helper: 'Higher numbers are easier to catch. Ties happen often!',
  },
];

export const STAT_IDS: HigherLowerStatId[] = [
  ...HIGHER_LOWER_STATS.map((stat) => stat.id),
  'random',
];

const RANDOM_STAT_DEF: HigherLowerStatDef = {
  id: 'random',
  label: 'Random stat',
  shortLabel: 'Random',
  value: () => 0,
  format: (raw) => String(raw),
  helper: 'One of the six stats is picked for you when the run starts.',
};

export function getStatDef(id: HigherLowerStatId): HigherLowerStatDef {
  if (id === 'random') return RANDOM_STAT_DEF;
  return HIGHER_LOWER_STATS.find((stat) => stat.id === id) ?? HIGHER_LOWER_STATS[0];
}

export function recordKeyForStat(id: HigherLowerStatId): string {
  return STORAGE_KEYS.higherLower(id);
}
