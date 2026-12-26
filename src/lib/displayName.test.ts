import { describe, expect, test } from 'bun:test';
import { validateDisplayName } from './displayName';

describe('validateDisplayName', () => {
  test('trims, collapses spaces and keeps valid names', () => {
    expect(validateDisplayName('  Red  ')).toBe('Red');
    expect(validateDisplayName('Ash   Ketchum')).toBe('Ash Ketchum');
    expect(validateDisplayName('Blue.Oak_1')).toBe('Blue.Oak_1');
    expect(validateDisplayName('Élite-Ñ')).toBe('Élite-Ñ');
    expect(validateDisplayName('A1')).toBe('A1');
  });

  test('rejects names outside the 2–24 character rule', () => {
    expect(validateDisplayName('A')).toBeNull();
    expect(validateDisplayName('   A   ')).toBeNull();
    expect(validateDisplayName('a'.repeat(25))).toBeNull();
    expect(validateDisplayName('a'.repeat(24))).toBe('a'.repeat(24));
  });

  test('rejects invalid characters, leading punctuation and non-strings', () => {
    expect(validateDisplayName('Red!')).toBeNull();
    expect(validateDisplayName('Red<br>')).toBeNull();
    expect(validateDisplayName('.Red')).toBeNull();
    expect(validateDisplayName('_Red')).toBeNull();
    expect(validateDisplayName('Red\nBlue')).toBe('Red Blue');
    expect(validateDisplayName('')).toBeNull();
    expect(validateDisplayName(null)).toBeNull();
    expect(validateDisplayName(123)).toBeNull();
  });
});
