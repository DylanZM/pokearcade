const NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u;

/** Cleans and validates a public display name (2–24 chars). */
export function validateDisplayName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  const length = [...cleaned].length;
  if (length < 2 || length > 24) return null;
  if (!NAME_PATTERN.test(cleaned)) return null;
  return cleaned;
}

export const DISPLAY_NAME_HINT =
  'Use 2–24 letters, numbers, spaces, dots, dashes or underscores, starting with a letter or number.';
