import { pickOne, type Rng } from '@/lib/random';
import {
  GENERATION_ROMAN,
  TYPE_META,
  type DexEntries,
  type Pokemon,
} from '@/lib/pokemon';

export const WHO_IS_THAT_MODES = ['silhouette', 'stats', 'pokedex', 'pixel'] as const;
export type WhoIsThatMode = (typeof WHO_IS_THAT_MODES)[number];

export interface ModeInfo {
  id: WhoIsThatMode;
  label: string;
  tabLabel: string;
  description: string;
  prompt: string;
}

export const MODE_INFO: Record<WhoIsThatMode, ModeInfo> = {
  silhouette: {
    id: 'silhouette',
    label: 'Classic Silhouette',
    tabLabel: 'Silhouette',
    description: 'Just a shadow. Name the Pokémon hiding behind it.',
    prompt: 'Who’s that Pokémon?',
  },
  stats: {
    id: 'stats',
    label: 'Base Stats Only',
    tabLabel: 'Base Stats',
    description: 'Six bars, no face. Read the stat spread and name the Pokémon.',
    prompt: 'Whose stats are these?',
  },
  pokedex: {
    id: 'pokedex',
    label: 'Censored Pokédex',
    tabLabel: 'Censored Pokédex',
    description: 'A Pokédex entry with every name and evolution blacked out.',
    prompt: 'Who is hiding behind the blocks?',
  },
  pixel: {
    id: 'pixel',
    label: 'Pixel Zoom',
    tabLabel: 'Pixel Zoom',
    description: 'Extreme pixelation. Each hint sharpens the picture.',
    prompt: 'It’s pixelated. Who’s hiding there?',
  },
};

export const QUIZ_CONFIG = {
  rounds: 10,
  lives: 3,
  basePoints: 1000,
  hintCost: 200,
  maxHints: 3,
  minRoundPoints: 400,
} as const;

export type HintStep = 'types' | 'generation' | 'initial' | 'pixel';

export const MODE_HINTS: Record<WhoIsThatMode, readonly HintStep[]> = {
  silhouette: ['types', 'generation', 'initial'],
  stats: ['types', 'generation', 'initial'],
  pokedex: ['types', 'generation', 'initial'],
  pixel: ['pixel', 'pixel', 'pixel'],
};

/** Pixel block counts for 0, 1, 2 and 3 hints used. More blocks = clearer. */
export const PIXEL_STAGE_BLOCKS = [8, 14, 26, 48] as const;

export interface HintReveal {
  id: string;
  step: HintStep;
  label: string;
  value: string;
}

export function roundValue(hintsUsed: number, config = QUIZ_CONFIG): number {
  const used = Math.min(Math.max(0, Math.floor(hintsUsed)), config.maxHints);
  return Math.max(config.minRoundPoints, config.basePoints - used * config.hintCost);
}

export function pixelBlocksForHints(hintsUsed: number): number {
  const index = Math.min(Math.max(0, Math.floor(hintsUsed)), PIXEL_STAGE_BLOCKS.length - 1);
  return PIXEL_STAGE_BLOCKS[index];
}

function statsSignature(pokemon: Pokemon): string {
  return pokemon.stats.join('-');
}

/**
 * Pokédex mode only uses base species because alternate forms share their
 * species' field notes, so a form target would have an identical clue to its
 * base species. Stats mode can only use Pokémon whose six-bar profile is
 * unique in the pool (Gigantamax forms share stats with their base species,
 * so they would be unfair guesses there).
 */
export function eligiblePool(
  pool: readonly Pokemon[],
  mode: WhoIsThatMode,
  entries: DexEntries,
): Pokemon[] {
  if (mode === 'pokedex') {
    return pool.filter((pokemon) => !pokemon.form && Boolean(entries[String(pokemon.id)]));
  }
  if (mode === 'stats') {
    const counts = new Map<string, number>();
    for (const pokemon of pool) {
      const signature = statsSignature(pokemon);
      counts.set(signature, (counts.get(signature) ?? 0) + 1);
    }
    return pool.filter((pokemon) => counts.get(statsSignature(pokemon)) === 1);
  }
  return [...pool];
}

export function pickQuizTarget(
  pool: readonly Pokemon[],
  mode: WhoIsThatMode,
  entries: DexEntries,
  excludeId: number | null = null,
  rng: Rng = Math.random,
): Pokemon {
  const eligible = eligiblePool(pool, mode, entries);
  if (eligible.length === 0) throw new Error(`No targets available for mode "${mode}"`);
  const withoutPrevious = eligible.filter((pokemon) => pokemon.id !== excludeId);
  return pickOne(withoutPrevious.length > 0 ? withoutPrevious : eligible, rng);
}

/** "P · 7 letters" — punctuation and symbols are ignored in the letter count. */
export function initialHint(name: string): string {
  const characters = Array.from(name).filter((character) => /[\p{L}\p{N}]/u.test(character));
  const first = characters[0]?.toUpperCase() ?? '?';
  return `${first} · ${characters.length} letters`;
}

export function generateHint(step: HintStep, target: Pokemon, pixelStage = 0): HintReveal {
  if (step === 'types') {
    return {
      id: 'types',
      step,
      label: 'Types',
      value: target.types.map((type) => TYPE_META[type].label).join(' / '),
    };
  }
  if (step === 'generation') {
    return {
      id: 'generation',
      step,
      label: 'Generation',
      value: `Generation ${GENERATION_ROMAN[target.gen] ?? target.gen}`,
    };
  }
  if (step === 'initial') {
    return {
      id: 'initial',
      step,
      label: 'First letter & length',
      value: initialHint(target.name),
    };
  }
  return {
    id: `pixel-${pixelStage}`,
    step,
    label: 'Pixelation',
    value: `Clarity ${Math.min(pixelStage + 1, QUIZ_CONFIG.maxHints)} / ${QUIZ_CONFIG.maxHints}`,
  };
}

export function hintsForRound(
  mode: WhoIsThatMode,
  target: Pokemon,
  hintsUsed: number,
): HintReveal[] {
  const steps = MODE_HINTS[mode];
  const count = Math.min(Math.max(0, Math.floor(hintsUsed)), steps.length);
  return steps.slice(0, count).map((step, index) => generateHint(step, target, index));
}

/** Case-, accent- and punctuation-insensitive key used by search and answer checks. */
export function normalizeName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[.:\-–]/g, ' ')
    .replace(/[^a-z0-9♀♂\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function alternateKeys(base: string): string[] {
  const variants = new Set<string>([base]);
  if (base.includes('♀')) {
    variants.add(base.replace(/♀/g, ' f'));
    variants.add(base.replace(/♀/g, 'f'));
  }
  if (base.includes('♂')) {
    variants.add(base.replace(/♂/g, ' m'));
    variants.add(base.replace(/♂/g, 'm'));
  }
  return [...variants];
}

/** Every accepted spelling for a Pokémon: display name, slug and gender aliases. */
export function nameKeys(pokemon: Pokemon): string[] {
  const keys = new Set<string>();
  for (const value of [pokemon.name, pokemon.slug]) {
    const base = normalizeName(value);
    if (base) for (const variant of alternateKeys(base)) keys.add(variant);
  }
  return [...keys];
}

export function matchesPokemon(target: Pokemon, query: string): boolean {
  const normalized = normalizeName(query);
  if (!normalized) return false;
  return nameKeys(target).includes(normalized);
}

/** Ranked autocomplete: exact name, prefix, word prefix, substring, then dex number. */
export function searchPokemon(
  pool: readonly Pokemon[],
  query: string,
  limit = 8,
): Pokemon[] {
  const normalized = normalizeName(query);
  const raw = query.trim();
  if (!normalized && !raw) return [];

  const numeric = raw.replace(/^#/, '');
  const isNumeric = /^\d+$/.test(numeric);
  const numericValue = isNumeric ? numeric.replace(/^0+(?=\d)/, '') : '';
  const paddedNumeric = isNumeric ? numeric.padStart(4, '0') : '';

  const ranked: Array<{ pokemon: Pokemon; score: number }> = [];

  for (const pokemon of pool) {
    let score = Number.POSITIVE_INFINITY;

    if (normalized) {
      for (const key of nameKeys(pokemon)) {
        if (key === normalized) score = Math.min(score, 0);
        else if (key.startsWith(normalized)) score = Math.min(score, 1);
        else if (key.split(' ').some((word) => word.startsWith(normalized))) score = Math.min(score, 2);
        else if (key.includes(normalized)) score = Math.min(score, 3);
      }
    }

    if (isNumeric) {
      // Forms share their species' National Dex number; the base species wins
      // ties, and forms still appear when the number matches their dexNo.
      const isBase = pokemon.id === pokemon.dexNo;
      const id = String(pokemon.dexNo);
      const paddedId = id.padStart(4, '0');
      if (id === numericValue) score = Math.min(score, isBase ? 0 : 1);
      else if (id.startsWith(numericValue)) score = Math.min(score, isBase ? 1 : 2);
      else if (paddedId.startsWith(paddedNumeric)) score = Math.min(score, isBase ? 1 : 2);
    }

    if (Number.isFinite(score)) ranked.push({ pokemon, score });
  }

  ranked.sort(
    (a, b) => a.score - b.score || a.pokemon.dexNo - b.pokemon.dexNo || a.pokemon.id - b.pokemon.id,
  );
  return ranked.slice(0, limit).map((entry) => entry.pokemon);
}

/** Accepts an exact name/slug (any capitalisation or accents) or a selected id. */
export function resolveAnswer(
  pool: readonly Pokemon[],
  query: string,
  selectedId: number | null = null,
): Pokemon | null {
  if (selectedId !== null) {
    const selected = pool.find((pokemon) => pokemon.id === selectedId);
    if (selected) return selected;
  }
  return pool.find((pokemon) => matchesPokemon(pokemon, query)) ?? null;
}
