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

export type FormKind = 'mega' | 'gmax' | 'regional';

export interface Pokemon {
  /** Unique id: National Dex number for base species, PokeAPI form id for alt forms. */
  id: number;
  /** National Dex number of the species this entry belongs to. */
  dexNo: number;
  spriteId: number;
  slug: string;
  name: string;
  /** Set only for alternate forms included in the local dex. */
  form?: FormKind;
  genus: string;
  types: PokemonType[];
  stats: StatTuple;
  /** Height in decimetres, exactly as PokeAPI provides it. */
  height: number;
  /** Weight in hectograms, exactly as PokeAPI provides it. */
  weight: number;
  capture: number;
  gen: number;
  /** PokeAPI legendary/mythical species flags; alternate forms inherit them. */
  legendary: boolean;
  mythical: boolean;
  /** National Dex ids of every species in this evolution family. */
  evo: number[];
}

export interface PokedexDataset {
  meta: {
    count: number;
    speciesCount: number;
    formCount: number;
    forms: Record<FormKind, number>;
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

/** Base species count. Alternate forms live above this range by PokeAPI id. */
export const DEX_COUNT = 1025;

/** Snapshot of `public/data/pokemon.json` meta; kept in sync by the data sync test. */
export const DEX_META = {
  count: 1214,
  speciesCount: 1025,
  formCount: 189,
  forms: { mega: 97, gmax: 34, regional: 58 },
} as const;

export const FORM_META: Record<FormKind, { label: string; plural: string }> = {
  mega: { label: 'Mega Evolution', plural: 'Mega Evolutions' },
  gmax: { label: 'Gigantamax', plural: 'Gigantamax forms' },
  regional: { label: 'Regional form', plural: 'Regional forms' },
};

/** National Dex number for display: forms share their species' dex number. */
export function dexNoOf(pokemon: Pick<Pokemon, 'id' | 'dexNo'>): number {
  return pokemon.dexNo ?? pokemon.id;
}

/** "#0025" style label for a Pokémon entry. */
export function pokemonNumber(pokemon: Pick<Pokemon, 'id' | 'dexNo'>): string {
  return versionedNumber(dexNoOf(pokemon));
}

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

/** Gmax forms read naturally as "Charizard Gmax" instead of "Gigantamax Charizard". */
function normalizeFormName(pokemon: Pokemon): Pokemon {
  if (pokemon.form === 'gmax' && pokemon.name.startsWith('Gigantamax ')) {
    return { ...pokemon, name: `${pokemon.name.slice('Gigantamax '.length)} Gmax` };
  }
  return pokemon;
}

/** Fetches the static National Dex once per page load. */
export function loadPokedex(): Promise<PokedexDataset> {
  if (!datasetPromise) {
    datasetPromise = fetchJson<PokedexDataset>('data/pokemon.json')
      .then((dataset) => {
        const pokemon = dataset.pokemon.map(normalizeFormName);
        return pokemon.some((entry, index) => entry !== dataset.pokemon[index])
          ? { ...dataset, pokemon }
          : dataset;
      })
      .catch((error) => {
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

// Small WebP conversion of the official artwork (~15 KB instead of ~120 KB).
const ARTWORK_PROXY = (spriteId: number) =>
  `https://images.weserv.nl/?url=raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${spriteId}.png&w=360&h=360&fit=contain&output=webp&q=82`;

/** Candidate artwork and pixel-sprite URLs, tried in order by the Sprite component. */
export function spriteCandidates(spriteId: number, kind: 'artwork' | 'pixel'): string[] {
  const local = baseUrl();
  if (kind === 'pixel') {
    return [
      `${local}sprites/pixel/${spriteId}.png`,
      ...SPRITE_BASES.map((base) => `${base}/${spriteId}.png`),
    ];
  }
  return [
    `${local}sprites/artwork/${spriteId}.webp`,
    ARTWORK_PROXY(spriteId),
    ...SPRITE_BASES.map((base) => `${base}/other/official-artwork/${spriteId}.png`),
  ];
}

export function artworkUrl(spriteId: number): string {
  return spriteCandidates(spriteId, 'artwork')[0];
}

const preloadedSprites = new Map<string, HTMLImageElement>();

/**
 * Warms the browser cache for a sprite before it appears on screen (for
 * example the autocomplete list or the reveal card) so it pops in instantly.
 */
export function preloadSprite(spriteId: number, kind: 'artwork' | 'pixel' = 'artwork'): void {
  if (typeof window === 'undefined') return;
  const key = `${kind}:${spriteId}`;
  if (preloadedSprites.has(key)) return;
  const image = new Image();
  image.decoding = 'async';
  image.src = spriteCandidates(spriteId, kind)[0];
  preloadedSprites.set(key, image);
}

export function formatHeight(decimetres: number): string {
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(decimetres / 10)} m`;
}

export function formatWeight(hectograms: number): string {
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(hectograms / 10)} kg`;
}
