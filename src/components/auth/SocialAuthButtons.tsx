import { useEffect, useState } from 'react';
import {
  ArrowRightIcon,
  CircleNotchIcon,
  DiscordLogoIcon,
  GoogleLogoIcon,
} from '@phosphor-icons/react';
import { authClient } from '@/lib/auth-client';
import { fetchAuthProviders, type AuthProvidersResponse } from '@/lib/leaderboardApi';

export function useAuthProviders(): AuthProvidersResponse | null {
  const [state, setState] = useState<AuthProvidersResponse | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void fetchAuthProviders(controller.signal).then((next) => {
      if (!controller.signal.aborted) setState(next);
    });
    return () => controller.abort();
  }, []);
  return state;
}

type Provider = 'google' | 'discord';

interface SocialAuthButtonsProps {
  providers: AuthProvidersResponse['providers'];
  disabledProviders?: AuthProvidersResponse['disabledProviders'];
  callbackURL?: string;
  errorCallbackURL?: string;
  compact?: boolean;
  labels?: Partial<Record<Provider, string>>;
}

const DEFAULT_LABELS: Record<Provider, string> = {
  google: 'Continue with Google',
  discord: 'Continue with Discord',
};

export default function SocialAuthButtons({
  providers,
  disabledProviders,
  callbackURL = '/leaderboard',
  errorCallbackURL = '/login?error=oauth',
  compact = false,
  labels,
}: SocialAuthButtonsProps) {
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  const available = (Object.keys(providers) as Provider[]).filter(
    (provider) => providers[provider],
  );
  const disabled = disabledProviders
    ? (Object.keys(disabledProviders) as Provider[]).filter(
        (provider) => disabledProviders[provider] && !providers[provider],
      )
    : [];

  const start = async (provider: Provider) => {
    if (pending) return;
    setError(null);
    setPending(provider);
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL,
        errorCallbackURL,
      });
      if (result?.error) {
        setError(result.error.message || 'Could not start sign-in. Try again.');
        setPending(null);
      }
    } catch {
      setError('Could not start sign-in. Check your connection and try again.');
      setPending(null);
    }
  };

  if (available.length === 0 && disabled.length === 0) {
    return (
      <p className="auth-note auth-note--warn">
        No sign-in providers are configured on this deployment yet. Add Google or Discord
        credentials to enable accounts.
      </p>
    );
  }

  return (
    <div className={`auth-buttons ${compact ? 'auth-buttons--compact' : ''}`}>
      {available.map((provider) => {
        const Icon = provider === 'google' ? GoogleLogoIcon : DiscordLogoIcon;
        const label = labels?.[provider] ?? DEFAULT_LABELS[provider];
        const busy = pending === provider;
        return (
          <button
            key={provider}
            type="button"
            onClick={() => void start(provider)}
            disabled={pending !== null}
            aria-busy={busy || undefined}
            className={`btn auth-provider-btn auth-provider-btn--${provider} ${
              compact ? 'btn-sm' : ''
            } ${busy ? 'is-launching' : ''}`}
          >
            {busy ? (
              <CircleNotchIcon
                size={18}
                weight="bold"
                className="animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Icon size={18} weight="bold" aria-hidden="true" />
            )}
            <span>{busy ? 'Opening…' : label}</span>
            {!busy && <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />}
          </button>
        );
      })}
      {disabled.map((provider) => {
        const Icon = provider === 'google' ? GoogleLogoIcon : DiscordLogoIcon;
        const label = labels?.[provider] ?? DEFAULT_LABELS[provider];
        return (
          <button
            key={provider}
            type="button"
            disabled
            aria-disabled="true"
            title="Temporarily unavailable"
            className={`btn auth-provider-btn auth-provider-btn--${provider} auth-provider-btn--disabled ${
              compact ? 'btn-sm' : ''
            }`}
          >
            <Icon size={18} weight="bold" aria-hidden="true" />
            <span>{label}</span>
            <span className="auth-provider-btn__tag" aria-hidden="true">
              Soon
            </span>
          </button>
        );
      })}
      {error && (
        <p className="auth-note auth-note--error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Whether at least one provider is ready to use. */
export function hasProvider(providers: AuthProvidersResponse['providers']): boolean {
  return providers.google || providers.discord;
}
