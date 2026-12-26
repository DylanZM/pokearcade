import { describe, expect, test } from 'bun:test';
import { sanitizeAuthName, sanitizeProfileImage } from './profileImage';

describe('profile image and auth name sanitization', () => {
  test('allows compact avatar data URLs and Google profile photos', () => {
    const dataUrl = `data:image/png;base64,${Buffer.from('tiny').toString('base64')}`;
    expect(sanitizeProfileImage(dataUrl)).toBe(dataUrl);
    expect(
      sanitizeProfileImage('https://lh3.googleusercontent.com/a/ACg8ocJsQIOV4ldWWcL41SD4tp3v'),
    ).toBe('https://lh3.googleusercontent.com/a/ACg8ocJsQIOV4ldWWcL41SD4tp3v');
  });

  test('drops arbitrary image URLs, credentials and unsafe schemes', () => {
    expect(sanitizeProfileImage('https://evil.example/tracker.png')).toBeNull();
    expect(sanitizeProfileImage('http://lh3.googleusercontent.com/a/test')).toBeNull();
    expect(sanitizeProfileImage('https://user:pass@lh3.googleusercontent.com/a/test')).toBeNull();
    expect(sanitizeProfileImage('https://googleusercontent.com.evil.example/a.png')).toBeNull();
    expect(sanitizeProfileImage('javascript:alert(1)')).toBeNull();
    expect(sanitizeProfileImage(null)).toBeNull();
  });

  test('cleans auth names and caps their length', () => {
    expect(sanitizeAuthName('  Red\u0000\nTrainer  ')).toBe('Red Trainer');
    expect(sanitizeAuthName('')).toBe('Trainer');
    expect(sanitizeAuthName(42)).toBe('Trainer');
    expect(sanitizeAuthName('a'.repeat(120))).toHaveLength(48);
  });
});
