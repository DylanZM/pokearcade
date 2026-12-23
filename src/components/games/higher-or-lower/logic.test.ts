import { describe, expect, test } from 'bun:test';
import { createRng } from '@/lib/random';
import { getStatDef, HIGHER_LOWER_STATS } from '@/lib/stats';
import { pool, pokemonById } from '@/test/fixtures';
import {
  compareValues,
  describeOutcome,
  isCorrectChoice,
  pickNextChallenger,
  pickOpeningPair,
  resolveStat,
} from './logic';

describe('compareValues & isCorrectChoice', () => {
  test('detects higher, lower and equal values', () => {
    expect(compareValues(10, 25)).toBe(1);
    expect(compareValues(25, 10)).toBe(-1);
    expect(compareValues(25, 25)).toBe(0);
  });

  test('accepts only the matching choice, including ties', () => {
    expect(isCorrectChoice('higher', 10, 25)).toBe(true);
    expect(isCorrectChoice('lower', 10, 25)).toBe(false);
    expect(isCorrectChoice('equal', 10, 25)).toBe(false);

    expect(isCorrectChoice('lower', 25, 10)).toBe(true);
    expect(isCorrectChoice('equal', 25, 25)).toBe(true);
    expect(isCorrectChoice('higher', 25, 25)).toBe(false);
    expect(isCorrectChoice('lower', 25, 25)).toBe(false);
  });
});

describe('resolveStat', () => {
  test('locks random runs to one concrete, non-random stat', () => {
    const rng = createRng(7);
    const validIds = new Set(HIGHER_LOWER_STATS.map((stat) => stat.id));
    for (let index = 0; index < 50; index++) {
      const stat = resolveStat('random', rng);
      expect(validIds.has(stat.id)).toBe(true);
      expect(stat.id).not.toBe('random');
    }
  });

  test('keeps a chosen stat untouched', () => {
    expect(resolveStat('speed').id).toBe('speed');
    expect(resolveStat('capture').id).toBe('capture');
  });
});

describe('pickOpeningPair & pickNextChallenger', () => {
  test('opening pair is always two different Pokémon', () => {
    const rng = createRng(11);
    for (let index = 0; index < 100; index++) {
      const [left, right] = pickOpeningPair(pool, rng);
      expect(left.id).not.toBe(right.id);
    }
  });

  test('never repeats a Pokémon until the whole dex has been used', () => {
    const rng = createRng(3);
    const [left, right] = pickOpeningPair(pool.slice(0, 8), rng);
    const seen = new Set([left.id, right.id]);
    let current = right;
    for (let step = 0; step < 6; step++) {
      const next = pickNextChallenger(pool.slice(0, 8), seen, current.id, rng);
      expect(next.pokemon.id).not.toBe(current.id);
      expect(seen.has(next.pokemon.id)).toBe(false);
      current = next.pokemon;
      for (const id of next.nextSeen) seen.add(id);
    }
    expect(seen.size).toBe(8);
  });

  test('restarts the seen set when the pool is exhausted', () => {
    const small = pool.slice(0, 3);
    const seen = new Set(small.map((pokemon) => pokemon.id));
    const next = pickNextChallenger(small, seen, small[0].id, createRng(1));
    expect(next.pokemon.id).not.toBe(small[0].id);
    expect(next.nextSeen.size).toBe(2);
    expect(next.nextSeen.has(small[0].id)).toBe(true);
    expect(next.nextSeen.has(next.pokemon.id)).toBe(true);
  });
});

describe('describeOutcome', () => {
  test('formats weight with kg and names the visible Pokémon', () => {
    const stat = getStatDef('weight');
    const snorlax = pokemonById(143);
    const pikachu = pokemonById(25);
    const text = describeOutcome(pikachu, snorlax, stat);
    expect(text).toContain('460 kg');
    expect(text).toContain('higher than Pikachu');
  });

  test('describes ties explicitly', () => {
    const stat = getStatDef('weight');
    const a = pokemonById(25);
    const b = { ...a };
    expect(describeOutcome(a, b, stat)).toBe('It’s a tie — both are 6 kg.');
  });
});
