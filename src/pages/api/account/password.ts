import type { APIRoute } from 'astro';
import { PASSWORD_HINT, validateNewPassword } from '@/lib/credentials';
import { getAuth, isAuthConfigured } from '@/lib/server/auth';
import { getPool, isDatabaseConfigured } from '@/lib/server/db';
import { getViewer, jsonResponse } from '@/lib/server/http';
import { protectMutation, rateLimit, readJsonRequest } from '@/lib/server/security';

export const prerender = false;

interface AuthErrorLike {
  body?: { code?: unknown };
}

function authErrorCode(error: unknown): string | undefined {
  const code = (error as AuthErrorLike | null)?.body?.code;
  return typeof code === 'string' ? code : undefined;
}

async function loadSecurity(userId: string) {
  const result = await getPool().query<{ providerId: string; hasPassword: boolean }>(
    `select "providerId", (password is not null) as "hasPassword"
       from account
      where "userId" = $1`,
    [userId],
  );
  const credential = result.rows.find((row) => row.providerId === 'credential');
  return {
    hasPassword: Boolean(credential?.hasPassword),
    providers: result.rows.map((row) => row.providerId).filter((id) => id !== 'credential'),
  };
}

export const GET: APIRoute = async ({ request }) => {
  if (!isAuthConfigured()) return jsonResponse({ error: 'auth_not_configured' }, 503);

  const limited = rateLimit(request, 'password-status', { limit: 60, windowSeconds: 60 });
  if (limited) return limited;

  const viewer = await getViewer(request);
  if (!viewer) return jsonResponse({ error: 'unauthorized' }, 401);

  if (!isDatabaseConfigured()) return jsonResponse({ error: 'database_unavailable' }, 503);

  try {
    const security = await loadSecurity(viewer.id);
    return jsonResponse({ ok: true, ...security });
  } catch (error) {
    console.error('[pokearcade] Could not load sign-in methods', error);
    return jsonResponse({ error: 'database_unavailable' }, 503);
  }
};

export const POST: APIRoute = async ({ request }) => {
  if (!isAuthConfigured()) return jsonResponse({ error: 'auth_not_configured' }, 503);

  const blocked = protectMutation(request, 'password-change', {
    limit: 20,
    windowSeconds: 60,
  });
  if (blocked) return blocked;

  const viewer = await getViewer(request);
  if (!viewer) return jsonResponse({ error: 'unauthorized' }, 401);

  const userLimited = rateLimit(
    request,
    'password-change-user',
    { limit: 5, windowSeconds: 600 },
    viewer.id,
  );
  if (userLimited) return userLimited;

  const parsed = await readJsonRequest(request, 4 * 1024);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;

  const payload =
    body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  if (!payload) return jsonResponse({ error: 'invalid_payload' }, 400);

  const newPassword = validateNewPassword(payload.newPassword);
  if (!newPassword) {
    return jsonResponse({ error: 'invalid_password', message: PASSWORD_HINT }, 400);
  }

  if (!isDatabaseConfigured()) return jsonResponse({ error: 'database_unavailable' }, 503);

  try {
    const security = await loadSecurity(viewer.id);
    const auth = getAuth();

    if (!security.hasPassword) {
      await auth.api.setPassword({
        body: { newPassword },
        headers: request.headers,
      });
    } else {
      const currentPassword =
        typeof payload.currentPassword === 'string' ? payload.currentPassword : '';
      if (!currentPassword) {
        return jsonResponse(
          {
            error: 'current_password_required',
            message: 'Enter your current password to change it.',
          },
          400,
        );
      }
      await auth.api.changePassword({
        body: { newPassword, currentPassword, revokeOtherSessions: false },
        headers: request.headers,
      });
    }

    return jsonResponse({ ok: true, hasPassword: true, providers: security.providers });
  } catch (error) {
    const code = authErrorCode(error);
    if (code === 'INVALID_PASSWORD') {
      return jsonResponse(
        { error: 'invalid_current_password', message: 'Your current password is not right.' },
        400,
      );
    }
    if (code === 'PASSWORD_TOO_SHORT' || code === 'PASSWORD_TOO_LONG') {
      return jsonResponse({ error: 'invalid_password', message: PASSWORD_HINT }, 400);
    }
    if (code === 'PASSWORD_ALREADY_SET' || code === 'CREDENTIAL_ACCOUNT_NOT_FOUND') {
      return jsonResponse(
        {
          error: 'password_state_changed',
          message: 'Your password settings changed. Refresh the page and try again.',
        },
        409,
      );
    }
    console.error('[pokearcade] Could not save password', error);
    return jsonResponse(
      { error: 'password_update_failed', message: 'Could not save your password. Try again.' },
      500,
    );
  }
};
