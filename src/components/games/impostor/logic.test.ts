import { describe, expect, test } from 'bun:test';
import { createRng } from '@/lib/random';
import { formatHeight, formatWeight } from '@/lib/pokemon';
import { pool, pokemonById } from '@/test/fixtures';
import {
  IMPOSTOR_CONFIG,
  IMPOSTOR_RULES,
  generatePuzzleForRule,
  getRule,
  pickPuzzle,
  type ImpostorPuzzle,
  type ImpostorRuleId,
} from './logic';

function expectValidBoard(puzzle: ImpostorPuzzle) {
  expect(puzzle.options).toHaveLength(IMPOSTOR_CONFIG.options);
  const ids = puzzle.options.map((pokemon) => pokemon.id);
  expect(new Set(ids).size).toBe(IMPOSTOR_CONFIG.options);
  expect(puzzle.options[puzzle.impostorIndex].id).toBe(puzzle.impostorId);
  expect(ids.filter((id) => id === puzzle.impostorId)).toHaveLength(1);
  expect(puzzle.signature).toBe(
    [...ids].sort((a, b) => a - b).join('-'),
  );
  for (const pokemon of puzzle.options) {
    expect(puzzle.facts[pokemon.id]).toBeTruthy();
  }
  expect(puzzle.explanation).toContain(puzzle.options[puzzle.impostorIndex].name);
}

function others(puzzle: ImpostorPuzzle) {
  return puzzle.options.filter((pokemon) => pokemon.id !== puzzle.impostorId);
}

describe('rule metadata', () => {
  test('exposes the six planned rules', () => {
    expect(IMPOSTOR_RULES.map((rule) => rule.id)).toEqual([
      'generation',
      'shared-type',
      'heaviest',
      'tallest',
      'fastest',
      'attack',
    ]);
    for (const rule of IMPOSTOR_RULES) {
      expect(rule.label.length).toBeGreaterThan(0);
      expect(rule.instruction.length).toBeGreaterThan(20);
      expect(getRule(rule.id)).toBe(rule);
    }
  });
});

describe('generation puzzles', () => {
  test('three share a generation and the impostor is from another one', () => {
    const rng = createRng(101);
    for (let round = 0; round < 120; round++) {
      const puzzle = generatePuzzleForRule(pool, 'generation', rng);
      expectValidBoard(puzzle);
      const triple = others(puzzle);
      const impostor = puzzle.options[puzzle.impostorIndex];
      const sharedGeneration = triple[0].gen;
      expect(triple.every((pokemon) => pokemon.gen === sharedGeneration)).toBe(true);
      expect(impostor.gen).not.toBe(sharedGeneration);
      for (const pokemon of triple) {
        expect(puzzle.facts[pokemon.id]).toBe(puzzle.facts[triple[0].id]);
      }
      expect(puzzle.facts[impostor.id]).not.toBe(puzzle.facts[triple[0].id]);
    }
  });
});

describe('shared type puzzles', () => {
  test('three share a type and the impostor shares no type with any of them', () => {
    const rng = createRng(202);
    const seenTypes = new Set<string>();
    for (let round = 0; round < 160; round++) {
      const puzzle = generatePuzzleForRule(pool, 'shared-type', rng);
      expectValidBoard(puzzle);
      const triple = others(puzzle);
      const impostor = puzzle.options[puzzle.impostorIndex];
      const sharedType = puzzle.sharedType;
      expect(sharedType).toBeTruthy();
      seenTypes.add(sharedType as string);
      expect(triple.every((pokemon) => pokemon.types.includes(sharedType!))).toBe(true);
      expect(impostor.types.includes(sharedType!)).toBe(false);
      const tripleTypes = new Set(triple.flatMap((pokemon) => pokemon.types));
      expect(impostor.types.some((type) => tripleTypes.has(type))).toBe(false);
      expect(puzzle.explanation).toContain('share the');
    }
    // A healthy spread of shared types across 160 rounds.
    expect(seenTypes.size).toBeGreaterThan(12);
  });
});

describe('value puzzles', () => {
  const valueOf: Record<string, (pokemon: (typeof pool)[number]) => number> = {
    heaviest: (pokemon) => pokemon.weight,
    tallest: (pokemon) => pokemon.height,
    fastest: (pokemon) => pokemon.stats[5],
    attack: (pokemon) => pokemon.stats[1],
  };

  for (const ruleId of ['heaviest', 'tallest', 'fastest', 'attack'] as ImpostorRuleId[]) {
    test(`${ruleId}: impostor is the unique strict maximum`, () => {
      const rng = createRng(303);
      const value = valueOf[ruleId];
      for (let round = 0; round < 120; round++) {
        const puzzle = generatePuzzleForRule(pool, ruleId, rng);
        expectValidBoard(puzzle);
        const impostor = puzzle.options[puzzle.impostorIndex];
        const triple = others(puzzle);
        for (const pokemon of triple) {
          expect(value(impostor)).toBeGreaterThan(value(pokemon));
        }
      }
    });
  }

  test('reveal facts use readable units', () => {
    const rng = createRng(404);
    const heavy = generatePuzzleForRule(pool, 'heaviest', rng);
    const impostor = heavy.options[heavy.impostorIndex];
    expect(heavy.facts[impostor.id]).toBe(formatWeight(impostor.weight));
    expect(heavy.facts[impostor.id]).toMatch(/ kg$/);

    const tall = generatePuzzleForRule(pool, 'tallest', rng);
    const tallest = tall.options[tall.impostorIndex];
    expect(tall.facts[tallest.id]).toBe(formatHeight(tallest.height));
    expect(tall.facts[tallest.id]).toMatch(/ m$/);

    const fast = generatePuzzleForRule(pool, 'fastest', rng);
    const fastest = fast.options[fast.impostorIndex];
    expect(fast.facts[fastest.id]).toBe(`${fastest.stats[5]} Spe`);

    const attack = generatePuzzleForRule(pool, 'attack', rng);
    const strongest = attack.options[attack.impostorIndex];
    expect(attack.facts[strongest.id]).toBe(`${strongest.stats[1]} Atk`);
    expect(strongest.stats[1]).toBeGreaterThan(
      Math.max(...others(attack).map((pokemon) => pokemon.stats[1])),
    );
  });

  test('distractors come from the upper end of the lower values', () => {
    const rng = createRng(505);
    for (let round = 0; round < 80; round++) {
      const puzzle = generatePuzzleForRule(pool, 'heaviest', rng);
      const impostor = puzzle.options[puzzle.impostorIndex];
      const lower = pool
        .filter((pokemon) => pokemon.weight < impostor.weight)
        .map((pokemon) => pokemon.weight)
        .sort((a, b) => a - b);
      const windowSize = Math.max(6, Math.ceil(lower.length * 0.25));
      const threshold = lower[Math.max(0, lower.length - windowSize)];
      for (const pokemon of others(puzzle)) {
        expect(pokemon.weight).toBeGreaterThanOrEqual(threshold);
      }
    }
  });

  test('throws when the pool cannot support the rule', () => {
    const tiny = pool.slice(0, 3);
    expect(() => generatePuzzleForRule(tiny, 'heaviest', createRng(1))).toThrow();
    const clones = [pokemonById(25), { ...pokemonById(25), id: 9025 }, { ...pokemonById(25), id: 9026 }, { ...pokemonById(25), id: 9027 }];
    expect(() => generatePuzzleForRule(clones, 'heaviest', createRng(1))).toThrow();
    expect(() => generatePuzzleForRule(clones, 'generation', createRng(1))).toThrow();
  });
});

describe('pickPuzzle', () => {
  test('never repeats the same rule or board twice in a row', () => {
    const rng = createRng(606);
    let previous = pickPuzzle(pool, rng);
    const seenRules = new Set<ImpostorRuleId>([previous.rule.id]);
    for (let round = 0; round < 150; round++) {
      const next = pickPuzzle(pool, rng, {
        ruleId: previous.rule.id,
        signature: previous.signature,
      });
      expectValidBoard(next);
      expect(next.rule.id).not.toBe(previous.rule.id);
      expect(next.signature).not.toBe(previous.signature);
      seenRules.add(next.rule.id);
      previous = next;
    }
    expect(seenRules.size).toBe(IMPOSTOR_RULES.length);
  });

  test('is deterministic for a fixed seed', () => {
    const first = pickPuzzle(pool, createRng(777));
    const second = pickPuzzle(pool, createRng(777));
    expect(second.signature).toBe(first.signature);
    expect(second.rule.id).toBe(first.rule.id);
    expect(second.impostorId).toBe(first.impostorId);
  });
});
