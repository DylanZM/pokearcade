const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const EMAIL_HINT = 'Enter a valid email address, like you@example.com.';
export const PASSWORD_HINT = `Use at least ${PASSWORD_MIN_LENGTH} characters.`;

export type CredentialMode = 'signin' | 'signup';

/** Trims and lowercases an email, returning null when it is not valid. */
export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned.length > 254) return null;
  return EMAIL_PATTERN.test(cleaned) ? cleaned : null;
}

/** New passwords follow Better Auth's 8–128 character rule. */
export function validateNewPassword(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (raw.length < PASSWORD_MIN_LENGTH || raw.length > PASSWORD_MAX_LENGTH) return null;
  return raw;
}

/** Maps Better Auth error codes to short player-facing messages. */
export function credentialErrorMessage(code: string | undefined, mode: CredentialMode): string {
  switch (code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return 'That email and password combination is not right. Check your details and try again. If you joined with Google, sign in with Google and set a password in Account settings.';
    case 'INVALID_EMAIL':
      return EMAIL_HINT;
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'An account with that email already exists. Sign in instead — if you joined with Google, sign in with Google and set a password in Account settings.';
    case 'PASSWORD_TOO_SHORT':
      return `Your password is too short. ${PASSWORD_HINT}`;
    case 'PASSWORD_TOO_LONG':
      return `Your password is too long. Use at most ${PASSWORD_MAX_LENGTH} characters.`;
    case 'EMAIL_PASSWORD_DISABLED':
    case 'EMAIL_PASSWORD_SIGN_UP_DISABLED':
      return 'Email sign-in is not enabled on this deployment.';
    default:
      return mode === 'signin'
        ? 'Could not sign in. Check your details and try again.'
        : 'Could not create your account. Try again.';
  }
}
