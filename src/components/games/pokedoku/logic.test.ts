import { describe, expect, test } from 'bun:test';
import { createRng } from '@/lib/random';
import { pool, pokemonById } from '@/test/fixtures';
import {
  GRID_CELLS,
  GRID_SIZE,
  POKEDOKU_CATEGORIES,
  cellCandidates,
  checkAnswer,
  pickPokedokuPuzzle,
  revealAnswer,
  type PokedokuCategory,
  type PokedokuPuzzle,
} from './logic';

function category(id: string): PokedokuCategory {
  const found = POKEDOKU_CATEGORIES.find((entry) => entry.id === id);
  if (!found) throw new Error(`Missing category ${id}`);
  return found;
}

function expectValidPuzzle(puzzle: PokedokuPuzzle) {
  expect(puzzle.rows).toHaveLength(GRID_SIZE);
  expect(puzzle.cols).toHaveLength(GRID_SIZE);
  const categoryIds = [...puzzle.rows, ...puzzle.cols].map((entry) => entry.id);
  expect(new Set(categoryIds).size).toBe(GRID_SIZE * 2);

  const used = new Set<number>();
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const answer = puzzle.solution[row][col];
      expect(answer).toBeTruthy();
      expect(used.has(answer.id)).toBe(false);
      used.add(answer.id);
      expect(puzzle.rows[row].matches(answer)).toBe(true);
      expect(puzzle.cols[col].matches(answer)).toBe(true);
      expect(cellCandidates(pool, puzzle, row, col).length).toBeGreaterThan(0);
    }
  }
  expect(used.size).toBe(GRID_CELLS);
}

describe('category catalog', () => {
  test('has unique ids, readable labels and real matches', () => {
    const ids = POKEDOKU_CATEGORIES.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of POKEDOKU_CATEGORIES) {
      expect(entry.label.length).toBeGreaterThan(2);
      expect(entry.shortLabel.length).toBeGreaterThan(1);
      expect(pool.some((pokemon) => entry.matches(pokemon))).toBe(true);
    }
  });

  test('includes Mega Evolution, Gigantamax and regional form categories', () => {
    const charizard = pokemonById(6);
    const megaX = pool.find((pokemon) => pokemon.slug === 'charizard-mega-x');
    const gmax = pool.find((pokemon) => pokemon.slug === 'pikachu-gmax');
    const alolan = pool.find((pokemon) => pokemon.slug === 'raichu-alola');
    if (!megaX || !gmax || !alolan) throw new Error('Missing form fixtures');

    const mega = category('mega-form');
    const gmaxCategory = category('gmax-form');
    const regional = category('regional-form');

    expect(mega.matches(megaX)).toBe(true);
    expect(mega.matches(charizard)).toBe(false);
    expect(gmaxCategory.matches(gmax)).toBe(true);
    expect(gmaxCategory.matches(megaX)).toBe(false);
    expect(regional.matches(alolan)).toBe(true);
    expect(regional.matches(charizard)).toBe(false);
  });
});

describe('pickPokedokuPuzzle', () => {
  test('always builds a solvable 3×3 grid with nine distinct answers', () => {
    const rng = createRng(77);
    const seenCategories = new Set<string>();
    for (let index = 0; index < 40; index++) {
      const puzzle = pickPokedokuPuzzle(pool, rng);
      expectValidPuzzle(puzzle);
      for (const entry of [...puzzle.rows, ...puzzle.cols]) seenCategories.add(entry.id);
    }
    expect(seenCategories.size).toBeGreaterThan(12);
  });

  test('is deterministic for a fixed seed', () => {
    const first = pickPokedokuPuzzle(pool, createRng(404));
    const second = pickPokedokuPuzzle(pool, createRng(404));
    expect(second.rows.map((entry) => entry.id)).toEqual(first.rows.map((entry) => entry.id));
    expect(second.cols.map((entry) => entry.id)).toEqual(first.cols.map((entry) => entry.id));
    expect(second.solution.map((line) => line.map((pokemon) => pokemon.id))).toEqual(
      first.solution.map((line) => line.map((pokemon) => pokemon.id)),
    );
  });

  test('throws when the pool is too small', () => {
    expect(() => pickPokedokuPuzzle(pool.slice(0, 8), createRng(1))).toThrow();
  });
});

describe('checkAnswer', () => {
  const puzzle: PokedokuPuzzle = {
    rows: [category('type-fire'), category('gen-1'), category('dual-type')],
    cols: [category('type-water'), category('gen-5'), category('single-type')],
    solution: [
      [pokemonById(4), pokemonById(4), pokemonById(4)],
      [pokemonById(4), pokemonById(4), pokemonById(4)],
      [pokemonById(4), pokemonById(4), pokemonById(4)],
    ],
  };

  test('accepts a Pokémon that matches both clues', () => {
    const pikachu = pokemonById(25);
    const result = checkAnswer(puzzle, pikachu, 1, 2, new Set());
    expect(result.ok).toBe(true);
  });

  test('rejects used names first, then row and column mismatches', () => {
    const pikachu = pokemonById(25);
    const charmander = pokemonById(4);
    const squirtle = pokemonById(7);

    const used = checkAnswer(puzzle, pikachu, 1, 2, new Set([pikachu.id]));
    expect(used.ok).toBe(false);
    expect(used.reason).toContain('already on the board');

    const wrongRow = checkAnswer(puzzle, squirtle, 0, 1, new Set());
    expect(wrongRow.ok).toBe(false);
    expect(wrongRow.reason).toContain('Fire type');

    const wrongCol = checkAnswer(puzzle, charmander, 1, 0, new Set());
    expect(wrongCol.ok).toBe(false);
    expect(wrongCol.reason).toContain('Water type');

    const right = checkAnswer(puzzle, charmander, 0, 2, new Set());
    expect(right.ok).toBe(true);
  });
});

describe('cellCandidates & revealAnswer', () => {
  const puzzle = pickPokedokuPuzzle(pool, createRng(9));

  test('candidates match both categories', () => {
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const candidates = cellCandidates(pool, puzzle, row, col);
        for (const candidate of candidates) {
          expect(puzzle.rows[row].matches(candidate)).toBe(true);
          expect(puzzle.cols[col].matches(candidate)).toBe(true);
        }
      }
    }
  });

  test('revealAnswer returns an unused candidate when one exists', () => {
    const row = 0;
    const col = 0;
    const candidates = cellCandidates(pool, puzzle, row, col);
    const blocked = new Set(candidates.slice(0, -1).map((pokemon) => pokemon.id));
    const revealed = revealAnswer(pool, puzzle, row, col, blocked);
    expect(revealed).toBeTruthy();
    expect(blocked.has((revealed as NonNullable<typeof revealed>).id)).toBe(false);
  });
});
