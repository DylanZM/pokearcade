const AVATAR_DATA_URL_PATTERN = /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

export const AVATAR_FILE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const AVATAR_MAX_FILE_BYTES = 5 * 1024 * 1024;
export const AVATAR_MAX_DATA_URL_LENGTH = 400_000;
export const AVATAR_MAX_BYTES = 260_000;

export const AVATAR_FILE_HINT = 'PNG, JPG or WebP up to 5 MB. We crop it square for you.';
export const AVATAR_INVALID_HINT = 'Choose a PNG, JPG or WebP image.';

/** Validates a resized square avatar stored as a compact image data URL. */
export function validateAvatarDataUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length === 0) return null;
  if (raw.length > AVATAR_MAX_DATA_URL_LENGTH) return null;

  const match = AVATAR_DATA_URL_PATTERN.exec(raw);
  if (!match) return null;

  const base64 = match[1];
  if (base64.length % 4 !== 0) return null;

  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  const bytes = (base64.length / 4) * 3 - padding;
  if (bytes <= 0 || bytes > AVATAR_MAX_BYTES) return null;

  return raw;
}
