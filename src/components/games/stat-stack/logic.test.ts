import { describe, expect, test } from 'bun:test';
import { createRng } from '@/lib/random';
import type { HigherLowerStatDef } from '@/lib/stats';
import { pool, pokemonById } from '@/test/fixtures';
import {
  STACK_SIZE,
  STACK_STATS,
  buildRound,
  describeOrder,
  formatStatValue,
  isCorrectOrder,
  pickStat,
  statValue,
  type StackStatId,
} from './logic';

describe('stat metadata', () => {
  test('offers the six concrete stats', () => {
    expect(STACK_STATS.map((stat) => stat.id)).toEqual([
      'weight',
      'height',
      'attack',
      'speed',
      'hp',
      'capture',
    ]);
  });

  test('pickStat avoids the previous stat', () => {
    const rng = createRng(9);
    const valid = new Set(STACK_STATS.map((stat) => stat.id));
    let previous: StackStatId | undefined;
    for (let index = 0; index < 80; index++) {
      const stat = pickStat(previous, rng);
      expect(valid.has(stat.id as StackStatId)).toBe(true);
      expect(stat.id).not.toBe(previous);
      previous = stat.id as StackStatId;
    }
  });
});

describe('buildRound', () => {
  test('builds four distinct Pokémon with distinct values, in the right order', () => {
    const rng = createRng(21);
    for (let round = 0; round < 120; round++) {
      const result = buildRound(pool, rng);
      expect(result.cards).toHaveLength(STACK_SIZE);
      expect(result.ordered).toHaveLength(STACK_SIZE);

      const ids = result.cards.map((pokemon) => pokemon.id);
      expect(new Set(ids).size).toBe(STACK_SIZE);
      expect([...result.ordered.map((pokemon) => pokemon.id)].sort()).toEqual([...ids].sort());

      const values = result.ordered.map((pokemon) => statValue(result.stat, pokemon));
      expect(new Set(values).size).toBe(STACK_SIZE);
      for (let index = 1; index < values.length; index++) {
        expect(values[index]).toBeGreaterThan(values[index - 1]);
      }

      // The displayed order is never already the solved order.
      expect(result.cards.map((pokemon) => pokemon.id)).not.toEqual(
        result.ordered.map((pokemon) => pokemon.id),
      );
      expect(isCorrectOrder(result.ordered, result.stat)).toBe(true);
    }
  });

  test('respects the requested previous stat', () => {
    const rng = createRng(31);
    for (let round = 0; round < 40; round++) {
      const result = buildRound(pool, rng, 'speed');
      expect(result.stat.id).not.toBe('speed');
    }
  });

  test('works with a pool of exactly four distinct Pokémon', () => {
    const four = [pokemonById(25), pokemonById(1), pokemonById(4), pokemonById(7)];
    const result = buildRound(four, createRng(51));
    expect(result.cards).toHaveLength(STACK_SIZE);
    expect(new Set(result.ordered.map((pokemon) => pokemon.id)).size).toBe(STACK_SIZE);
  });

  test('throws when the pool is too small or every value ties', () => {
    expect(() => buildRound(pool.slice(0, 3), createRng(1))).toThrow();

    const identical = [25, 9025, 9026, 9027].map((id) => ({
      ...pokemonById(25),
      id,
    }));
    expect(() => buildRound(identical as unknown as typeof pool, createRng(3))).toThrow();
  });
});

describe('isCorrectOrder', () => {
  const stat = STACK_STATS.find((entry) => entry.id === 'weight') as HigherLowerStatDef;
  const pikachu = pokemonById(25);
  const bulbasaur = pokemonById(1);
  const snorlax = pokemonById(143);
  const dragonite = pokemonById(149);

  test('accepts strictly ascending values and rejects reversals or swaps', () => {
    const ordered = [pikachu, bulbasaur, snorlax, dragonite].sort(
      (left, right) => stat.value(left) - stat.value(right),
    );
    expect(ordered).toHaveLength(STACK_SIZE);
    expect(isCorrectOrder(ordered, stat)).toBe(true);
    expect(isCorrectOrder([...ordered].reverse(), stat)).toBe(false);

    const swapped = [...ordered];
    [swapped[1], swapped[2]] = [swapped[2], swapped[1]];
    expect(isCorrectOrder(swapped, stat)).toBe(false);
  });

  test('rejects ties and incomplete picks', () => {
    const tieA = { ...pikachu, id: 9001 };
    const tieB = { ...pikachu, id: 9002 };
    expect(isCorrectOrder([tieA, tieB, bulbasaur, snorlax], stat)).toBe(false);
    expect(isCorrectOrder([pikachu, bulbasaur, snorlax], stat)).toBe(false);
    expect(isCorrectOrder([], stat)).toBe(false);
  });
});

describe('formatting helpers', () => {
  test('formats values and the solution line', () => {
    const stat = STACK_STATS.find((entry) => entry.id === 'weight') as HigherLowerStatDef;
    expect(formatStatValue(stat, pokemonById(143))).toBe('460 kg');
    expect(describeOrder([pokemonById(25), pokemonById(143)], stat)).toBe(
      'Pikachu 6 kg → Snorlax 460 kg',
    );
  });
});
