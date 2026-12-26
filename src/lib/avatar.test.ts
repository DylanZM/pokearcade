import { describe, expect, test } from 'bun:test';
import { AVATAR_MAX_BYTES, validateAvatarDataUrl } from './avatar';

function dataUrl(mime: string, bytes: number): string {
  const base64 = Buffer.alloc(bytes, 1).toString('base64');
  return `data:${mime};base64,${base64}`;
}

describe('validateAvatarDataUrl', () => {
  test('accepts PNG, JPEG and WebP data URLs', () => {
    for (const mime of ['image/png', 'image/jpeg', 'image/webp']) {
      const value = dataUrl(mime, 64);
      expect(validateAvatarDataUrl(value)).toBe(value);
    }
  });

  test('rejects unsupported formats and inline scripts', () => {
    expect(validateAvatarDataUrl(dataUrl('image/svg+xml', 32))).toBeNull();
    expect(validateAvatarDataUrl('javascript:alert(1)')).toBeNull();
    expect(validateAvatarDataUrl('https://example.com/avatar.png')).toBeNull();
    expect(validateAvatarDataUrl('data:image/png;base64,not base64!')).toBeNull();
    expect(validateAvatarDataUrl('data:image/png;base64,AAA')).toBeNull();
  });

  test('rejects empty, oversized and invalid payloads', () => {
    expect(validateAvatarDataUrl(null)).toBeNull();
    expect(validateAvatarDataUrl(123)).toBeNull();
    expect(validateAvatarDataUrl('')).toBeNull();
    expect(validateAvatarDataUrl(dataUrl('image/png', AVATAR_MAX_BYTES + 3))).toBeNull();
  });
});
