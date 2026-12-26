import type { GameSlug } from '@/app/games';

export interface LeaderboardEntry {
  rank: number;
  name: string;
  image: string | null;
  value: number;
  isMe: boolean;
}

export interface LeaderboardResponse {
  configured: boolean;
  game: GameSlug;
  entries: LeaderboardEntry[];
  totalPlayers: number;
  you: { rank: number; value: number } | null;
  error?: string;
}

export interface UserScoreSummary {
  game: GameSlug;
  value: number;
  rank: number;
  totalPlayers: number;
}

export interface AuthProvidersResponse {
  configured: boolean;
  providers: {
    google: boolean;
    discord: boolean;
  };
  disabledProviders: {
    google: boolean;
    discord: boolean;
  };
  emailPassword: boolean;
}

export type ApiFailure = { ok: false; error: string; message?: string };

export interface AccountSecurity {
  hasPassword: boolean;
  providers: string[];
}

export type AccountSecurityResult = { ok: true; security: AccountSecurity } | ApiFailure;

function parseSecurity(data: Record<string, unknown>): AccountSecurity {
  return {
    hasPassword: data.hasPassword === true,
    providers: Array.isArray(data.providers)
      ? data.providers.filter((provider): provider is string => typeof provider === 'string')
      : [],
  };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const data: unknown = await response.json();
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function fetchLeaderboard(
  game: GameSlug,
  signal?: AbortSignal,
): Promise<LeaderboardResponse> {
  const response = await fetch(`/api/leaderboard?game=${encodeURIComponent(game)}`, {
    signal,
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
  });
  const data = await readJson(response);
  if (!response.ok) {
    const code = typeof data.error === 'string' ? data.error : 'leaderboard_unavailable';
    throw new Error(code);
  }
  return {
    configured: data.configured !== false,
    game: (typeof data.game === 'string' ? data.game : game) as GameSlug,
    entries: Array.isArray(data.entries) ? (data.entries as LeaderboardEntry[]) : [],
    totalPlayers: typeof data.totalPlayers === 'number' ? data.totalPlayers : 0,
    you:
      data.you && typeof data.you === 'object'
        ? (data.you as { rank: number; value: number })
        : null,
  };
}

/** Returns the signed-in user's cloud scores, or null when there is no session. */
export async function fetchMyScores(signal?: AbortSignal): Promise<UserScoreSummary[] | null> {
  const response = await fetch('/api/scores', {
    signal,
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
  });
  if (response.status === 401) return null;
  const data = await readJson(response);
  if (!response.ok) {
    const code = typeof data.error === 'string' ? data.error : 'scores_unavailable';
    throw new Error(code);
  }
  return Array.isArray(data.scores) ? (data.scores as UserScoreSummary[]) : [];
}

export async function updateDisplayName(
  name: string,
): Promise<{ ok: true; name: string } | ApiFailure> {
  try {
    const response = await fetch('/api/profile', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ name }),
    });
    const data = await readJson(response);
    if (!response.ok) {
      return {
        ok: false,
        error: typeof data.error === 'string' ? data.error : 'update_failed',
        message: typeof data.message === 'string' ? data.message : undefined,
      };
    }
    return { ok: true, name: typeof data.name === 'string' ? data.name : name };
  } catch {
    return { ok: false, error: 'network_error', message: 'Could not reach the server. Try again.' };
  }
}

export async function updateProfileImage(
  image: string | null,
): Promise<{ ok: true; image: string | null } | ApiFailure> {
  try {
    const response = await fetch('/api/profile', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ image }),
    });
    const data = await readJson(response);
    if (!response.ok) {
      return {
        ok: false,
        error: typeof data.error === 'string' ? data.error : 'update_failed',
        message: typeof data.message === 'string' ? data.message : undefined,
      };
    }
    return { ok: true, image: typeof data.image === 'string' ? data.image : null };
  } catch {
    return { ok: false, error: 'network_error', message: 'Could not reach the server. Try again.' };
  }
}

export async function fetchAccountSecurity(signal?: AbortSignal): Promise<AccountSecurityResult> {
  try {
    const response = await fetch('/api/account/password', {
      signal,
      credentials: 'same-origin',
      headers: { accept: 'application/json' },
    });
    const data = await readJson(response);
    if (!response.ok) {
      return {
        ok: false,
        error: typeof data.error === 'string' ? data.error : 'security_unavailable',
        message: typeof data.message === 'string' ? data.message : undefined,
      };
    }
    return { ok: true, security: parseSecurity(data) };
  } catch {
    return { ok: false, error: 'network_error', message: 'Could not reach the server. Try again.' };
  }
}

export async function saveAccountPassword(input: {
  newPassword: string;
  currentPassword?: string;
}): Promise<AccountSecurityResult> {
  try {
    const response = await fetch('/api/account/password', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await readJson(response);
    if (!response.ok) {
      return {
        ok: false,
        error: typeof data.error === 'string' ? data.error : 'password_update_failed',
        message: typeof data.message === 'string' ? data.message : undefined,
      };
    }
    return { ok: true, security: parseSecurity(data) };
  } catch {
    return { ok: false, error: 'network_error', message: 'Could not reach the server. Try again.' };
  }
}

export async function fetchAuthProviders(signal?: AbortSignal): Promise<AuthProvidersResponse> {
  try {
    const response = await fetch('/api/auth-providers', {
      signal,
      headers: { accept: 'application/json' },
    });
    const data = await readJson(response);
    const providers = (data.providers ?? {}) as Record<string, unknown>;
    const disabledProviders = (data.disabledProviders ?? {}) as Record<string, unknown>;
    return {
      configured: data.configured === true,
      providers: {
        google: providers.google === true,
        discord: providers.discord === true,
      },
      disabledProviders: {
        google: disabledProviders.google === true,
        discord: disabledProviders.discord === true,
      },
      emailPassword: data.emailPassword === true,
    };
  } catch {
    return {
      configured: false,
      providers: { google: false, discord: false },
      disabledProviders: { google: false, discord: false },
      emailPassword: false,
    };
  }
}
