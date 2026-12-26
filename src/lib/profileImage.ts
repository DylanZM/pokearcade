import { validateAvatarDataUrl } from './avatar';

const GOOGLE_IMAGE_SUFFIX = '.googleusercontent.com';

/** Allows a compact uploaded avatar or an HTTPS Google profile photo. */
export function sanitizeProfileImage(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length === 0) return null;
  if (validateAvatarDataUrl(raw)) return raw;
  if (raw.length > 2048) return null;

  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    if (url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    if (!host.endsWith(GOOGLE_IMAGE_SUFFIX)) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Normalizes profile names created through OAuth or email sign-up. */
export function sanitizeAuthName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Trainer';
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const trimmed = Array.from(cleaned).slice(0, 48).join('');
  return trimmed || 'Trainer';
}
