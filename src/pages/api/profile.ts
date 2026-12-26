import type { APIRoute } from 'astro';
import { DISPLAY_NAME_HINT, validateDisplayName } from '@/lib/displayName';
import { isAuthConfigured } from '@/lib/server/auth';
import { getPool, isDatabaseConfigured } from '@/lib/server/db';
import { getViewer, jsonResponse } from '@/lib/server/http';

export const prerender = false;

export const PATCH: APIRoute = async ({ request }) => {
  if (!isAuthConfigured()) {
    return jsonResponse({ error: 'auth_not_configured' }, 503);
  }

  const viewer = await getViewer(request);
  if (!viewer) return jsonResponse({ error: 'unauthorized' }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'invalid_json' }, 400);
  }

  const name = validateDisplayName((body as { name?: unknown } | null)?.name);
  if (!name) {
    return jsonResponse({ error: 'invalid_name', message: DISPLAY_NAME_HINT }, 400);
  }

  if (!isDatabaseConfigured()) return jsonResponse({ error: 'database_unavailable' }, 503);

  try {
    await getPool().query('update "user" set name = $1, "updatedAt" = now() where id = $2', [
      name,
      viewer.id,
    ]);
    return jsonResponse({ ok: true, name });
  } catch (error) {
    console.error('[pokearcade] Could not update display name', error);
    return jsonResponse({ error: 'database_unavailable' }, 503);
  }
};
