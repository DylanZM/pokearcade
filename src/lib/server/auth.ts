import { betterAuth } from 'better-auth';
import { sanitizeAuthName, sanitizeProfileImage } from '@/lib/profileImage';
import { getPool, isDatabaseConfigured } from './db';
import { readServerEnv } from './env';

export const AUTH_BASE_PATH = '/api/auth';

function normalizeOrigin(value: string): string {
  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return withProtocol.replace(/\/+$/, '');
}

/** Public origin the app runs on. Used by Better Auth for OAuth callbacks. */
export function authBaseUrl(): string {
  const explicit = readServerEnv('BETTER_AUTH_URL');
  if (explicit) return normalizeOrigin(explicit);

  const production = readServerEnv('VERCEL_PROJECT_PRODUCTION_URL');
  if (production) return normalizeOrigin(production);

  const preview = readServerEnv('VERCEL_URL');
  if (preview) return normalizeOrigin(preview);

  return 'http://localhost:4321';
}

function trustedOrigins(): string[] {
  const origins = new Set<string>([authBaseUrl()]);
  for (const name of ['VERCEL_URL', 'VERCEL_BRANCH_URL', 'SITE_URL'] as const) {
    const value = readServerEnv(name);
    if (value) origins.add(normalizeOrigin(value));
  }
  if (process.env.NODE_ENV !== 'production') {
    origins.add('http://localhost:4321');
    origins.add('http://127.0.0.1:4321');
  }
  return [...origins];
}

/**
 * Social providers temporarily turned off on the site while their setup is
 * finished. Credentials can stay in env; remove a name here to re-enable it.
 */
export const TEMPORARILY_DISABLED_SOCIAL_PROVIDERS: ReadonlySet<string> = new Set(['discord']);

function configuredSocialProviders() {
  const providers: Record<string, { clientId: string; clientSecret: string }> = {};

  const googleClientId = readServerEnv('GOOGLE_CLIENT_ID');
  const googleClientSecret = readServerEnv('GOOGLE_CLIENT_SECRET');
  if (googleClientId && googleClientSecret) {
    providers.google = {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    };
  }

  const discordClientId = readServerEnv('DISCORD_CLIENT_ID');
  const discordClientSecret = readServerEnv('DISCORD_CLIENT_SECRET');
  if (discordClientId && discordClientSecret) {
    providers.discord = {
      clientId: discordClientId,
      clientSecret: discordClientSecret,
    };
  }

  return providers;
}

function socialProviders() {
  const providers = configuredSocialProviders();
  for (const name of TEMPORARILY_DISABLED_SOCIAL_PROVIDERS) {
    delete providers[name];
  }
  return providers;
}

export function authSecret(): string | null {
  return readServerEnv('BETTER_AUTH_SECRET') ?? null;
}

export function isAuthConfigured(): boolean {
  return isDatabaseConfigured() && authSecret() !== null;
}

export function providerAvailability(): { google: boolean; discord: boolean } {
  const { google, discord } = socialProviders();
  return { google: Boolean(google), discord: Boolean(discord) };
}

/** Providers that have credentials but are temporarily turned off. */
export function disabledProviderAvailability(): { google: boolean; discord: boolean } {
  const configured = configuredSocialProviders();
  return {
    google: Boolean(configured.google) && TEMPORARILY_DISABLED_SOCIAL_PROVIDERS.has('google'),
    discord: Boolean(configured.discord) && TEMPORARILY_DISABLED_SOCIAL_PROVIDERS.has('discord'),
  };
}

const AUTH_KEY = Symbol.for('pokearcade.auth');
type AuthInstance = ReturnType<typeof createAuth>;
type AuthHolder = { auth?: AuthInstance; key?: string };

function createAuth() {
  return betterAuth({
    database: getPool(),
    secret: authSecret() ?? undefined,
    baseURL: authBaseUrl(),
    basePath: AUTH_BASE_PATH,
    trustedOrigins: trustedOrigins(),
    socialProviders: socialProviders(),
    advanced: {
      database: {
        // Sequential integer primary keys (1, 2, 3…) for every auth table.
        generateId: 'serial',
      },
      ipAddress: {
        // Vercel sets x-real-ip to the client address and strips spoofed values.
        ipAddressHeaders: ['x-real-ip', 'x-forwarded-for'],
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/email': { window: 60, max: 10 },
        '/sign-up/email': { window: 60, max: 8 },
        '/link-social': { window: 60, max: 10 },
        '/sign-in/social': { window: 60, max: 20 },
        '/sign-out': { window: 60, max: 30 },
      },
    },
    // The app only uses session, email/password, Google OAuth and link-social.
    // Close unused Better Auth endpoints so they cannot bypass profile checks.
    disabledPaths: [
      '/update-user',
      '/update-session',
      '/change-email',
      '/change-password',
      '/delete-user',
      '/delete-user/callback',
      '/list-sessions',
      '/revoke-session',
      '/revoke-sessions',
      '/revoke-other-sessions',
      '/list-accounts',
      '/unlink-account',
      '/request-password-reset',
      '/reset-password',
      '/verify-email',
      '/send-verification-email',
      '/get-access-token',
      '/refresh-token',
      '/account-info',
      '/verify-password',
    ],
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: {
              name: sanitizeAuthName(user.name),
              image: sanitizeProfileImage(user.image),
            },
          }),
        },
        update: {
          before: async (user) => {
            const data: Record<string, unknown> = {};
            if (typeof user.name === 'string') data.name = sanitizeAuthName(user.name);
            if ('image' in user) data.image = sanitizeProfileImage(user.image);
            return { data };
          },
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    user: {
      modelName: 'user',
    },
    account: {
      modelName: 'account',
      accountLinking: {
        enabled: true,
        // Link Google only via the signed-in Account page, and only to the
        // same verified email. Never link implicitly on a sign-in attempt.
        disableImplicitLinking: true,
        allowDifferentEmails: false,
      },
    },
    session: {
      modelName: 'session',
    },
    verification: {
      modelName: 'verification',
    },
  });
}

/**
 * Better Auth server instance. Throws when required env vars are missing;
 * callers should check `isAuthConfigured()` and return a clear 503 instead.
 */
export function getAuth(): AuthInstance {
  if (!isAuthConfigured()) {
    throw new Error('Auth is not configured');
  }

  const scope = globalThis as typeof globalThis & { [AUTH_KEY]?: AuthHolder };
  const state = scope[AUTH_KEY] ?? (scope[AUTH_KEY] = {});
  const key = [
    authBaseUrl(),
    authSecret(),
    readServerEnv('GOOGLE_CLIENT_ID') ?? '',
    readServerEnv('DISCORD_CLIENT_ID') ?? '',
  ].join('|');

  if (!state.auth || state.key !== key) {
    state.auth = createAuth();
    state.key = key;
  }
  return state.auth;
}
