export const POKEMON_TYPES = [
  'normal',
  'fire',
  'water',
  'electric',
  'grass',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
] as const;

export type PokemonType = (typeof POKEMON_TYPES)[number];

export const STAT_KEYS = [
  'hp',
  'attack',
  'defense',
  'specialAttack',
  'specialDefense',
  'speed',
] as const;

export type StatKey = (typeof STAT_KEYS)[number];

export type StatTuple = [number, number, number, number, number, number];

export interface Pokemon {
  id: number;
  spriteId: number;
  slug: string;
  name: string;
  genus: string;
  types: PokemonType[];
  stats: StatTuple;
  /** Height in decimetres, exactly as PokeAPI provides it. */
  height: number;
  /** Weight in hectograms, exactly as PokeAPI provides it. */
  weight: number;
  capture: number;
  gen: number;
  /** National Dex ids of every species in this evolution family. */
  evo: number[];
}

export interface PokedexDataset {
  meta: {
    count: number;
    source: string;
    sourceUrl: string;
    statsOrder: readonly StatKey[];
    units: { height: string; weight: string };
  };
  pokemon: Pokemon[];
}

export type DexEntries = Record<string, string>;

export const STAT_META: Record<StatKey, { label: string; short: string }> = {
  hp: { label: 'HP', short: 'HP' },
  attack: { label: 'Attack', short: 'Atk' },
  defense: { label: 'Defense', short: 'Def' },
  specialAttack: { label: 'Sp. Attack', short: 'SpA' },
  specialDefense: { label: 'Sp. Defense', short: 'SpD' },
  speed: { label: 'Speed', short: 'Spe' },
};

export const TYPE_META: Record<
  PokemonType,
  { label: string; color: string; ink: string }
> = {
  normal: { label: 'Normal', color: '#9CA391', ink: '#141B2D' },
  fire: { label: 'Fire', color: '#F08030', ink: '#141B2D' },
  water: { label: 'Water', color: '#4F8FE0', ink: '#141B2D' },
  electric: { label: 'Electric', color: '#F2C94C', ink: '#141B2D' },
  grass: { label: 'Grass', color: '#5DBB63', ink: '#141B2D' },
  ice: { label: 'Ice', color: '#7FD6DE', ink: '#141B2D' },
  fighting: { label: 'Fighting', color: '#C63D33', ink: '#FFFDF7' },
  poison: { label: 'Poison', color: '#8E4BA3', ink: '#FFFDF7' },
  ground: { label: 'Ground', color: '#D6A64F', ink: '#141B2D' },
  flying: { label: 'Flying', color: '#8FA8E8', ink: '#141B2D' },
  psychic: { label: 'Psychic', color: '#F26D9C', ink: '#141B2D' },
  bug: { label: 'Bug', color: '#98B33A', ink: '#141B2D' },
  rock: { label: 'Rock', color: '#B8A252', ink: '#141B2D' },
  ghost: { label: 'Ghost', color: '#6E5BA6', ink: '#FFFDF7' },
  dragon: { label: 'Dragon', color: '#6B5AE0', ink: '#FFFDF7' },
  dark: { label: 'Dark', color: '#5C5366', ink: '#FFFDF7' },
  steel: { label: 'Steel', color: '#9BA8BD', ink: '#141B2D' },
  fairy: { label: 'Fairy', color: '#EE9AC0', ink: '#141B2D' },
};

export const GENERATION_ROMAN: Record<number, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
  9: 'IX',
};

/** 3, 6, 9, 12, ... */
export const MAX_BASE_STAT = 255;
export const DEX_COUNT = 1025;

export function baseUrl(): string {
  const base = import.meta.env.BASE_URL ?? '/';
  return base.endsWith('/') ? base : `${base}/`;
}

export function versionedNumber(value: number): string {
  return `#${String(value).padStart(4, '0')}`;
}

const normalizeBase = (raw: string): string => {
  const base = raw.endsWith('/') ? raw : `${raw}/`;
  return base;
};

let datasetPromise: Promise<PokedexDataset> | null = null;
let entriesPromise: Promise<DexEntries> | null = null;

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${normalizeBase(baseUrl())}${path}`);
  if (!response.ok) {
    throw new Error(`Could not load ${path} (HTTP ${response.status})`);
  }
  return (await response.json()) as T;
}

/** Fetches the static National Dex once per page load. */
export function loadPokedex(): Promise<PokedexDataset> {
  if (!datasetPromise) {
    datasetPromise = fetchJson<PokedexDataset>('data/pokemon.json').catch((error) => {
      datasetPromise = null;
      throw error;
    });
  }
  return datasetPromise;
}

/** Fetches the pre-censored Pokédex entries only when a game needs them. */
export function loadDexEntries(): Promise<DexEntries> {
  if (!entriesPromise) {
    entriesPromise = fetchJson<DexEntries>('data/dex-entries.json').catch((error) => {
      entriesPromise = null;
      throw error;
    });
  }
  return entriesPromise;
}

const SPRITE_BASES = [
  'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon',
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon',
] as const;

/** Candidate artwork and pixel-sprite URLs, tried in order by the Sprite component. */
export function spriteCandidates(spriteId: number, kind: 'artwork' | 'pixel'): string[] {
  if (kind === 'pixel') {
    return SPRITE_BASES.map((base) => `${base}/${spriteId}.png`);
  }
  return SPRITE_BASES.map((base) => `${base}/other/official-artwork/${spriteId}.png`);
}

export function artworkUrl(spriteId: number): string {
  return spriteCandidates(spriteId, 'artwork')[0];
}

export function pixelSpriteUrl(spriteId: number): string {
  return spriteCandidates(spriteId, 'pixel')[0];
}

export function formatHeight(decimetres: number): string {
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(decimetres / 10)} m`;
}

export function formatWeight(hectograms: number): string {
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(hectograms / 10)} kg`;
}
