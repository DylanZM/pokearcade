import { useId, useState, type SubmitEvent } from 'react';
import { ArrowRightIcon, CircleNotchIcon } from '@phosphor-icons/react';
import { authClient } from '@/lib/auth-client';
import { DISPLAY_NAME_HINT, validateDisplayName } from '@/lib/displayName';
import {
  EMAIL_HINT,
  PASSWORD_HINT,
  credentialErrorMessage,
  normalizeEmail,
  validateNewPassword,
  type CredentialMode,
} from '@/lib/credentials';

interface EmailPasswordFormProps {
  next?: string;
}

export default function EmailPasswordForm({ next = '/leaderboard' }: EmailPasswordFormProps) {
  const idPrefix = useId();
  const [mode, setMode] = useState<CredentialMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameId = `${idPrefix}-name`;
  const emailId = `${idPrefix}-email`;
  const passwordId = `${idPrefix}-password`;
  const errorId = `${idPrefix}-error`;

  const switchMode = (nextMode: CredentialMode) => {
    if (pending || nextMode === mode) return;
    setMode(nextMode);
    setError(null);
    setPassword('');
    setName('');
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setError(null);

    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) {
      setError(EMAIL_HINT);
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    const cleanName = mode === 'signup' ? validateDisplayName(name) : null;
    if (mode === 'signup') {
      if (!cleanName) {
        setError(DISPLAY_NAME_HINT);
        return;
      }
      if (!validateNewPassword(password)) {
        setError(PASSWORD_HINT);
        return;
      }
    }

    setPending(true);
    try {
      if (mode === 'signup' && cleanName) {
        const result = await authClient.signUp.email({
          name: cleanName,
          email: cleanEmail,
          password,
        });
        if (result.error) {
          setError(credentialErrorMessage(result.error.code, 'signup'));
          return;
        }
      } else {
        const result = await authClient.signIn.email({
          email: cleanEmail,
          password,
        });
        if (result.error) {
          setError(credentialErrorMessage(result.error.code, 'signin'));
          return;
        }
      }
      window.location.assign(next);
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="email-auth">
      <div className="email-auth__tabs" role="group" aria-label="Email account">
        <button
          type="button"
          className={`email-auth__tab ${mode === 'signin' ? 'is-active' : ''}`}
          aria-pressed={mode === 'signin'}
          disabled={pending}
          onClick={() => switchMode('signin')}
        >
          Sign in
        </button>
        <button
          type="button"
          className={`email-auth__tab ${mode === 'signup' ? 'is-active' : ''}`}
          aria-pressed={mode === 'signup'}
          disabled={pending}
          onClick={() => switchMode('signup')}
        >
          Create account
        </button>
      </div>

      <form className="email-auth__form" onSubmit={handleSubmit} noValidate>
        {mode === 'signup' && (
          <div className="email-auth__field animate-fade-up">
            <label htmlFor={nameId} className="pixel-label text-ink-faint">
              Leaderboard name
            </label>
            <input
              id={nameId}
              name="name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError(null);
              }}
              maxLength={24}
              autoComplete="nickname"
              placeholder="e.g. Red Trainer"
              aria-describedby={`${idPrefix}-name-hint`}
              className="account-input email-auth__input"
            />
            <p id={`${idPrefix}-name-hint`} className="account-hint email-auth__hint">
              {DISPLAY_NAME_HINT}
            </p>
          </div>
        )}

        <div className="email-auth__field">
          <label htmlFor={emailId} className="pixel-label text-ink-faint">
            Email
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            inputMode="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError(null);
            }}
            autoComplete="email"
            placeholder="you@example.com"
            className="account-input email-auth__input"
          />
        </div>

        <div className="email-auth__field">
          <label htmlFor={passwordId} className="pixel-label text-ink-faint">
            Password
          </label>
          <input
            id={passwordId}
            name="password"
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (error) setError(null);
            }}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
            aria-describedby={mode === 'signup' ? `${idPrefix}-password-hint` : undefined}
            className="account-input email-auth__input"
          />
          {mode === 'signup' && (
            <p id={`${idPrefix}-password-hint`} className="account-hint email-auth__hint">
              {PASSWORD_HINT}
            </p>
          )}
        </div>

        {error && (
          <p
            id={errorId}
            className="auth-note auth-note--error email-auth__error animate-fade-up"
            role="alert"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary email-auth__submit w-full"
          disabled={pending}
          aria-busy={pending || undefined}
        >
          {pending ? (
            <CircleNotchIcon size={17} weight="bold" className="animate-spin" aria-hidden="true" />
          ) : null}
          {pending
            ? mode === 'signup'
              ? 'Creating account…'
              : 'Signing in…'
            : mode === 'signup'
              ? 'Create account'
              : 'Sign in with email'}
          {!pending && <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />}
        </button>
      </form>
    </div>
  );
}
