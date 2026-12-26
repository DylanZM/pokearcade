import type { APIRoute } from 'astro';
import { AVATAR_INVALID_HINT, validateAvatarDataUrl } from '@/lib/avatar';
import { DISPLAY_NAME_HINT, validateDisplayName } from '@/lib/displayName';
import { isAuthConfigured } from '@/lib/server/auth';
import { getPool, isDatabaseConfigured } from '@/lib/server/db';
import { getViewer, jsonResponse } from '@/lib/server/http';
import { protectMutation, rateLimit, readJsonRequest } from '@/lib/server/security';

export const prerender = false;

export const PATCH: APIRoute = async ({ request }) => {
  if (!isAuthConfigured()) {
    return jsonResponse({ error: 'auth_not_configured' }, 503);
  }

  const blocked = protectMutation(request, 'profile-update', {
    limit: 20,
    windowSeconds: 60,
  });
  if (blocked) return blocked;

  const viewer = await getViewer(request);
  if (!viewer) return jsonResponse({ error: 'unauthorized' }, 401);

  const userLimited = rateLimit(
    request,
    'profile-update-user',
    { limit: 20, windowSeconds: 60 },
    viewer.id,
  );
  if (userLimited) return userLimited;

  const parsed = await readJsonRequest(request, 512 * 1024);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;

  const payload =
    body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  if (!payload) return jsonResponse({ error: 'invalid_payload' }, 400);

  const hasName = Object.prototype.hasOwnProperty.call(payload, 'name');
  const hasImage = Object.prototype.hasOwnProperty.call(payload, 'image');
  if (!hasName && !hasImage) {
    return jsonResponse({ error: 'invalid_payload' }, 400);
  }

  let name: string | undefined;
  if (hasName) {
    const cleaned = validateDisplayName(payload.name);
    if (!cleaned) {
      return jsonResponse({ error: 'invalid_name', message: DISPLAY_NAME_HINT }, 400);
    }
    name = cleaned;
  }

  let image: string | null | undefined;
  if (hasImage) {
    if (payload.image === null) {
      image = null;
    } else {
      const cleaned = validateAvatarDataUrl(payload.image);
      if (!cleaned) {
        return jsonResponse({ error: 'invalid_image', message: AVATAR_INVALID_HINT }, 400);
      }
      image = cleaned;
    }
  }

  if (!isDatabaseConfigured()) return jsonResponse({ error: 'database_unavailable' }, 503);

  try {
    const result = await getPool().query<{ name: string; image: string | null }>(
      `update "user"
          set name = coalesce($1, name),
              image = case when $2::boolean then $3 else image end,
              "updatedAt" = now()
        where id = $4
        returning name, image`,
      [name ?? null, hasImage, image ?? null, viewer.id],
    );
    const row = result.rows[0];
    if (!row) return jsonResponse({ error: 'unauthorized' }, 401);
    return jsonResponse({ ok: true, name: row.name, image: row.image });
  } catch (error) {
    console.error('[pokearcade] Could not update profile', error);
    return jsonResponse({ error: 'database_unavailable' }, 503);
  }
};
