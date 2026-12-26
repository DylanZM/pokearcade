import { describe, expect, test } from 'bun:test';
import {
  PASSWORD_MAX_LENGTH,
  credentialErrorMessage,
  normalizeEmail,
  validateNewPassword,
} from './credentials';

describe('normalizeEmail', () => {
  test('trims and lowercases valid addresses', () => {
    expect(normalizeEmail('  Red@Example.COM ')).toBe('red@example.com');
    expect(normalizeEmail('ash.ketchum+pallet@pokemon.co')).toBe('ash.ketchum+pallet@pokemon.co');
  });

  test('rejects malformed addresses and non-strings', () => {
    expect(normalizeEmail('red@')).toBeNull();
    expect(normalizeEmail('red@example')).toBeNull();
    expect(normalizeEmail('red example@mail.com')).toBeNull();
    expect(normalizeEmail('')).toBeNull();
    expect(normalizeEmail('   ')).toBeNull();
    expect(normalizeEmail(`${'a'.repeat(250)}@b.co`)).toBeNull();
    expect(normalizeEmail(null)).toBeNull();
    expect(normalizeEmail(123)).toBeNull();
  });
});

describe('validateNewPassword', () => {
  test('accepts lengths from 8 to 128 characters', () => {
    expect(validateNewPassword('short1')).toBeNull();
    expect(validateNewPassword('12345678')).toBe('12345678');
    expect(validateNewPassword('a'.repeat(PASSWORD_MAX_LENGTH))).toBe(
      'a'.repeat(PASSWORD_MAX_LENGTH),
    );
    expect(validateNewPassword('a'.repeat(PASSWORD_MAX_LENGTH + 1))).toBeNull();
  });

  test('rejects non-strings and keeps spaces intact', () => {
    expect(validateNewPassword(' pass word ')).toBe(' pass word ');
    expect(validateNewPassword(null)).toBeNull();
    expect(validateNewPassword(12345678)).toBeNull();
  });
});

describe('credentialErrorMessage', () => {
  test('maps known Better Auth codes to friendly messages', () => {
    expect(credentialErrorMessage('INVALID_EMAIL_OR_PASSWORD', 'signin')).toContain(
      'email and password combination',
    );
    expect(credentialErrorMessage('USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL', 'signup')).toContain(
      'already exists',
    );
    expect(credentialErrorMessage('PASSWORD_TOO_SHORT', 'signup')).toContain('at least 8');
    expect(credentialErrorMessage('INVALID_EMAIL', 'signup')).toContain('valid email');
  });

  test('falls back by mode for unknown codes', () => {
    expect(credentialErrorMessage(undefined, 'signin')).toContain('Could not sign in');
    expect(credentialErrorMessage('SOMETHING_ELSE', 'signup')).toContain(
      'Could not create your account',
    );
  });
});
