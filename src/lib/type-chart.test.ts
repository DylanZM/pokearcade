import { describe, expect, test } from 'bun:test';
import { POKEMON_TYPES } from './pokemon';
import {
  MULTIPLIERS,
  MULTIPLIER_LABELS,
  buildTypeMatrix,
  getEffectiveness,
  getEffectivenessUnits,
  multiplierKey,
  singleTypeUnits,
  unitsToMultiplier,
  type AttackMultiplier,
} from './type-chart';

const VALID = new Set<number>([0, 0.25, 0.5, 1, 2, 4]);

describe('Gen VI+ single-type matchups', () => {
  test('classic strengths and resistances', () => {
    expect(getEffectiveness('fire', ['grass'])).toBe(2);
    expect(getEffectiveness('water', ['fire'])).toBe(2);
    expect(getEffectiveness('grass', ['water'])).toBe(2);
    expect(getEffectiveness('electric', ['water'])).toBe(2);
    expect(getEffectiveness('fighting', ['normal'])).toBe(2);
    expect(getEffectiveness('water', ['water'])).toBe(0.5);
    expect(getEffectiveness('fire', ['water'])).toBe(0.5);
    expect(getEffectiveness('normal', ['rock'])).toBe(0.5);
  });

  test('immunities', () => {
    expect(getEffectiveness('normal', ['ghost'])).toBe(0);
    expect(getEffectiveness('electric', ['ground'])).toBe(0);
    expect(getEffectiveness('ground', ['flying'])).toBe(0);
    expect(getEffectiveness('fighting', ['ghost'])).toBe(0);
    expect(getEffectiveness('psychic', ['dark'])).toBe(0);
    expect(getEffectiveness('poison', ['steel'])).toBe(0);
    expect(getEffectiveness('dragon', ['fairy'])).toBe(0);
    expect(getEffectiveness('ghost', ['normal'])).toBe(0);
  });

  test('Fairy and Steel follow the Gen VI+ chart', () => {
    expect(getEffectiveness('fairy', ['dragon'])).toBe(2);
    expect(getEffectiveness('fairy', ['fighting'])).toBe(2);
    expect(getEffectiveness('fairy', ['dark'])).toBe(2);
    expect(getEffectiveness('poison', ['fairy'])).toBe(2);
    expect(getEffectiveness('steel', ['fairy'])).toBe(2);
    expect(getEffectiveness('fairy', ['steel'])).toBe(0.5);
    expect(getEffectiveness('dragon', ['steel'])).toBe(0.5);
    // Steel no longer resists Ghost or Dark since Gen VI.
    expect(getEffectiveness('ghost', ['steel'])).toBe(1);
    expect(getEffectiveness('dark', ['steel'])).toBe(1);
    expect(getEffectiveness('dark', ['fairy'])).toBe(0.5);
  });
});

describe('dual-type exact quarter units', () => {
  test('multiplies both defending types', () => {
    expect(getEffectiveness('electric', ['water', 'flying'])).toBe(4);
    expect(getEffectiveness('rock', ['fire', 'flying'])).toBe(4);
    expect(getEffectiveness('ice', ['dragon', 'flying'])).toBe(4);
    expect(getEffectiveness('fighting', ['rock', 'dark'])).toBe(4);
    expect(getEffectiveness('fire', ['bug', 'steel'])).toBe(4);
    expect(getEffectiveness('grass', ['water', 'ground'])).toBe(4);
    expect(getEffectiveness('fairy', ['dark', 'dragon'])).toBe(4);
    expect(getEffectiveness('grass', ['grass', 'poison'])).toBe(0.25);
    expect(getEffectiveness('fire', ['water', 'rock'])).toBe(0.25);
    expect(getEffectiveness('fire', ['bug', 'rock'])).toBe(1);
    expect(getEffectiveness('ice', ['water', 'flying'])).toBe(1);
    expect(getEffectiveness('water', ['fire', 'flying'])).toBe(2);
  });

  test('a single immunity zeroes the whole hit and weakness cannot rescue it', () => {
    expect(getEffectiveness('ground', ['flying', 'fire'])).toBe(0);
    expect(getEffectiveness('electric', ['ground', 'flying'])).toBe(0);
    expect(getEffectiveness('fighting', ['ghost', 'dark'])).toBe(0);
    expect(getEffectiveness('normal', ['ghost', 'flying'])).toBe(0);
  });

  test('units stay integral and convert cleanly to multipliers', () => {
    expect(getEffectivenessUnits('electric', ['water', 'flying'])).toBe(16);
    expect(getEffectivenessUnits('grass', ['grass', 'poison'])).toBe(1);
    expect(getEffectivenessUnits('water', ['fire', 'flying'])).toBe(8);
    expect(getEffectivenessUnits('ice', ['water', 'flying'])).toBe(4);
    expect(getEffectivenessUnits('ground', ['flying', 'fire'])).toBe(0);
    for (const attack of POKEMON_TYPES) {
      for (const a of POKEMON_TYPES) {
        for (const b of POKEMON_TYPES) {
          const units = getEffectivenessUnits(attack, [a, b]);
          expect([0, 1, 2, 4, 8, 16]).toContain(units);
          const multiplier = unitsToMultiplier(units);
          expect(VALID.has(multiplier)).toBe(true);
          expect(getEffectiveness(attack, [a, b])).toBe(multiplier);
          expect(getEffectiveness(attack, [b, a])).toBe(multiplier);
          expect(MULTIPLIERS).toContain(multiplierKey(attack, [a, b]));
        }
      }
    }
  });
});

describe('type matrix', () => {
  test('covers all 18 attacking and defending types', () => {
    const matrix = buildTypeMatrix();
    expect(Object.keys(matrix)).toHaveLength(18);
    for (const attack of POKEMON_TYPES) {
      expect(Object.keys(matrix[attack])).toHaveLength(18);
      for (const defense of POKEMON_TYPES) {
        const value = matrix[attack][defense];
        expect(VALID.has(value)).toBe(true);
        expect([0, 0.5, 1, 2]).toContain(value);
        expect(Number(value)).toBe(singleTypeUnits(attack, defense) / 4);
      }
    }
  });

  test('labels exist for every multiplier and dual types reach all six outcomes', () => {
    for (const key of MULTIPLIERS) {
      expect(MULTIPLIER_LABELS[key]).toBe(`x${key}`);
    }
    const outcomes = new Set<AttackMultiplier>();
    for (const attack of POKEMON_TYPES) {
      for (const first of POKEMON_TYPES) {
        for (const second of POKEMON_TYPES) {
          if (first === second) continue;
          outcomes.add(getEffectiveness(attack, [first, second]));
        }
      }
    }
    expect([...outcomes].sort((a, b) => a - b)).toEqual([0, 0.25, 0.5, 1, 2, 4]);
  });
});
