import { sample, type Rng } from '@/lib/random';
import { POKEMON_TYPES, TYPE_META, type Pokemon, type PokemonType } from '@/lib/pokemon';

export type CategoryKind = 'type' | 'gen' | 'special';

export interface PokedokuCategory {
  id: string;
  /** Full category label, used in prompts and messages. */
  label: string;
  /** Compact label for the grid headers. */
  shortLabel: string;
  kind: CategoryKind;
  type?: PokemonType;
  matches: (pokemon: Pokemon) => boolean;
}

export const GRID_SIZE = 3;
export const GRID_CELLS = GRID_SIZE * GRID_SIZE;
export const START_LIVES = 3;

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'] as const;

const TYPE_CATEGORIES: PokedokuCategory[] = POKEMON_TYPES.map((type) => ({
  id: `type-${type}`,
  label: `${TYPE_META[type].label} type`,
  shortLabel: TYPE_META[type].label,
  kind: 'type' as const,
  type,
  matches: (pokemon) => pokemon.types.includes(type),
}));

const GEN_CATEGORIES: PokedokuCategory[] = ROMAN.map((roman, index) => {
  const generation = index + 1;
  return {
    id: `gen-${generation}`,
    label: `Generation ${roman}`,
    shortLabel: `Gen ${roman}`,
    kind: 'gen' as const,
    matches: (pokemon: Pokemon) => pokemon.gen === generation,
  };
});

const SPECIAL_CATEGORIES: PokedokuCategory[] = [
  {
    id: 'dual-type',
    label: 'Dual type',
    shortLabel: 'Dual type',
    kind: 'special',
    matches: (pokemon) => pokemon.types.length === 2,
  },
  {
    id: 'single-type',
    label: 'Single type',
    shortLabel: 'Single type',
    kind: 'special',
    matches: (pokemon) => pokemon.types.length === 1,
  },
  {
    id: 'no-evolution',
    label: 'No evolution',
    shortLabel: 'No evolution',
    kind: 'special',
    matches: (pokemon) => pokemon.evo.length === 1,
  },
  {
    id: 'two-stage',
    label: '2-stage evolution family',
    shortLabel: '2-stage family',
    kind: 'special',
    matches: (pokemon) => pokemon.evo.length === 2,
  },
  {
    id: 'three-stage',
    label: '3-stage evolution family',
    shortLabel: '3-stage family',
    kind: 'special',
    matches: (pokemon) => pokemon.evo.length >= 3,
  },
  {
    id: 'tall',
    label: 'Over 2 m tall',
    shortLabel: 'Over 2 m',
    kind: 'special',
    matches: (pokemon) => pokemon.height > 20,
  },
  {
    id: 'small',
    label: 'Under 0.5 m tall',
    shortLabel: 'Under 0.5 m',
    kind: 'special',
    matches: (pokemon) => pokemon.height < 5,
  },
  {
    id: 'heavy',
    label: 'Over 100 kg',
    shortLabel: 'Over 100 kg',
    kind: 'special',
    matches: (pokemon) => pokemon.weight > 1000,
  },
  {
    id: 'light',
    label: 'Under 10 kg',
    shortLabel: 'Under 10 kg',
    kind: 'special',
    matches: (pokemon) => pokemon.weight < 100,
  },
  {
    id: 'fast',
    label: 'Speed 100 or higher',
    shortLabel: 'Speed 100+',
    kind: 'special',
    matches: (pokemon) => pokemon.stats[5] >= 100,
  },
  {
    id: 'attacker',
    label: 'Attack 100 or higher',
    shortLabel: 'Attack 100+',
    kind: 'special',
    matches: (pokemon) => pokemon.stats[1] >= 100,
  },
  {
    id: 'bulky',
    label: 'HP 100 or higher',
    shortLabel: 'HP 100+',
    kind: 'special',
    matches: (pokemon) => pokemon.stats[0] >= 100,
  },
  {
    id: 'hard-catch',
    label: 'Catch rate 45 or lower',
    shortLabel: 'Catch 45 or less',
    kind: 'special',
    matches: (pokemon) => pokemon.capture <= 45,
  },
  {
    id: 'easy-catch',
    label: 'Catch rate 200 or higher',
    shortLabel: 'Catch 200 or more',
    kind: 'special',
    matches: (pokemon) => pokemon.capture >= 200,
  },
  {
    id: 'long-name',
    label: 'Name with 10 or more letters',
    shortLabel: 'Long name (10+)',
    kind: 'special',
    matches: (pokemon) => pokemon.name.replace(/[^A-Za-z]/g, '').length >= 10,
  },
];

export const POKEDOKU_CATEGORIES: PokedokuCategory[] = [
  ...TYPE_CATEGORIES,
  ...GEN_CATEGORIES,
  ...SPECIAL_CATEGORIES,
];

export interface PokedokuPuzzle {
  rows: PokedokuCategory[];
  cols: PokedokuCategory[];
  /** One valid answer per cell, indexed as solution[row][col]. */
  solution: Pokemon[][];
}

export interface AnswerCheck {
  ok: boolean;
  reason?: string;
}

export function cellIndex(row: number, col: number): number {
  return row * GRID_SIZE + col;
}

/** All Pokémon in the pool that satisfy both the row and the column category. */
export function cellCandidates(
  pool: readonly Pokemon[],
  puzzle: PokedokuPuzzle,
  row: number,
  col: number,
): Pokemon[] {
  const rowCategory = puzzle.rows[row];
  const colCategory = puzzle.cols[col];
  if (!rowCategory || !colCategory) return [];
  return pool.filter((pokemon) => rowCategory.matches(pokemon) && colCategory.matches(pokemon));
}

const MAX_SEARCH_NODES = 25_000;

function findAssignment(
  pool: readonly Pokemon[],
  rows: PokedokuCategory[],
  cols: PokedokuCategory[],
): Pokemon[][] | null {
  const cells: Array<{ row: number; col: number; options: Pokemon[] }> = [];

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const options = pool.filter(
        (pokemon) => rows[row].matches(pokemon) && cols[col].matches(pokemon),
      );
      if (options.length === 0) return null;
      cells.push({ row, col, options });
    }
  }

  // Fill the tightest cells first so the search finishes quickly.
  cells.sort((left, right) => left.options.length - right.options.length);

  const used = new Set<number>();
  const chosen: Pokemon[] = new Array(cells.length);
  let nodes = 0;

  const solve = (index: number): boolean => {
    if (index === cells.length) return true;
    if (++nodes > MAX_SEARCH_NODES) return false;

    const cell = cells[index];
    for (const option of cell.options) {
      if (used.has(option.id)) continue;
      used.add(option.id);
      chosen[index] = option;
      if (solve(index + 1)) return true;
      used.delete(option.id);
    }
    return false;
  };

  if (!solve(0)) return null;

  const solution: Pokemon[][] = Array.from({ length: GRID_SIZE }, () =>
    new Array<Pokemon>(GRID_SIZE),
  );
  cells.forEach((cell, index) => {
    solution[cell.row][cell.col] = chosen[index];
  });
  return solution;
}

/** Builds a random 3×3 grid whose nine cells can all be filled with distinct Pokémon. */
export function pickPokedokuPuzzle(
  pool: readonly Pokemon[],
  rng: Rng = Math.random,
): PokedokuPuzzle {
  if (pool.length < GRID_CELLS) {
    throw new Error('Pokédoku needs at least nine Pokémon');
  }

  for (let attempt = 0; attempt < 500; attempt++) {
    const categories = sample(POKEDOKU_CATEGORIES, GRID_SIZE * 2, rng);
    if (categories.length < GRID_SIZE * 2) continue;
    const rows = categories.slice(0, GRID_SIZE);
    const cols = categories.slice(GRID_SIZE);
    const solution = findAssignment(pool, rows, cols);
    if (solution) return { rows, cols, solution };
  }

  throw new Error('Could not build a Pokédoku grid from this pool');
}

/** Checks one answer for a cell. Used names are rejected before the category checks. */
export function checkAnswer(
  puzzle: PokedokuPuzzle,
  pokemon: Pokemon,
  row: number,
  col: number,
  usedIds: ReadonlySet<number>,
): AnswerCheck {
  if (usedIds.has(pokemon.id)) {
    return { ok: false, reason: `${pokemon.name} is already on the board.` };
  }
  const rowCategory = puzzle.rows[row];
  const colCategory = puzzle.cols[col];
  if (!rowCategory || !colCategory) {
    return { ok: false, reason: 'That cell is outside the grid.' };
  }
  if (!rowCategory.matches(pokemon)) {
    return { ok: false, reason: `${pokemon.name} does not fit “${rowCategory.label}”.` };
  }
  if (!colCategory.matches(pokemon)) {
    return { ok: false, reason: `${pokemon.name} does not fit “${colCategory.label}”.` };
  }
  return { ok: true };
}

/** Picks a pool answer for a cell, preferring one that is not already used. */
export function revealAnswer(
  pool: readonly Pokemon[],
  puzzle: PokedokuPuzzle,
  row: number,
  col: number,
  usedIds: ReadonlySet<number>,
): Pokemon | null {
  const candidates = cellCandidates(pool, puzzle, row, col);
  return (
    candidates.find((pokemon) => !usedIds.has(pokemon.id)) ??
    puzzle.solution[row]?.[col] ??
    candidates[0] ??
    null
  );
}
