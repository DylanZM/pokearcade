import { describe, expect, test } from 'bun:test';
import { MAX_SCORE, isScoreGameSlug, parseScoreValue } from './gameRules';

describe('isScoreGameSlug', () => {
  test('accepts the seven ranked cabinets', () => {
    expect(isScoreGameSlug('higher-or-lower')).toBe(true);
    expect(isScoreGameSlug('poke-dive')).toBe(true);
    expect(isScoreGameSlug('nope')).toBe(false);
    expect(isScoreGameSlug(null)).toBe(false);
    expect(isScoreGameSlug(42)).toBe(false);
  });
});

describe('parseScoreValue', () => {
  test('accepts positive integers up to the game maximum', () => {
    expect(parseScoreValue('higher-or-lower', 1)).toBe(1);
    expect(parseScoreValue('higher-or-lower', MAX_SCORE['higher-or-lower'])).toBe(
      MAX_SCORE['higher-or-lower'],
    );
    expect(parseScoreValue('poke-dive', 7000)).toBe(7000);
    expect(parseScoreValue('pokedoku', 250)).toBe(250);
  });

  test('rejects out-of-range, fractional, zero and non-numeric values', () => {
    expect(parseScoreValue('higher-or-lower', 0)).toBeNull();
    expect(parseScoreValue('higher-or-lower', -3)).toBeNull();
    expect(parseScoreValue('higher-or-lower', 2.5)).toBeNull();
    expect(parseScoreValue('higher-or-lower', MAX_SCORE['higher-or-lower'] + 1)).toBeNull();
    expect(parseScoreValue('poke-dive', 7001)).toBeNull();
    expect(parseScoreValue('pokedoku', 1_000_001)).toBeNull();
    expect(parseScoreValue('type-quiz', Number.NaN)).toBeNull();
    expect(parseScoreValue('type-quiz', Number.POSITIVE_INFINITY)).toBeNull();
    expect(parseScoreValue('type-quiz', 'abc')).toBeNull();
    expect(parseScoreValue('type-quiz', null)).toBeNull();
  });
});
