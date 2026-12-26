const FALLBACK = '/leaderboard';

/**
 * Accepts only same-site relative paths after login so `?next=` can never be
 * turned into an open redirect (including backslash or control-character tricks).
 */
export function safeNext(raw: string | null): string {
  if (!raw || typeof raw !== 'string') return FALLBACK;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/login')) return FALLBACK;
  if (raw.includes('\\') || /[\u0000-\u001f\u007f]/.test(raw)) return FALLBACK;

  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return FALLBACK;
  }
  if (decoded.includes('\\') || /[\u0000-\u001f\u007f]/.test(decoded)) return FALLBACK;
  if (decoded.startsWith('//')) return FALLBACK;

  try {
    const parsed = new URL(raw, 'https://pokearcade.invalid');
    if (parsed.origin !== 'https://pokearcade.invalid') return FALLBACK;
    if (parsed.pathname.startsWith('/login') || parsed.pathname.startsWith('//')) return FALLBACK;
  } catch {
    return FALLBACK;
  }

  return raw;
}
