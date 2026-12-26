import type { APIRoute } from 'astro';
import { isScoreGameSlug, parseScoreValue } from '@/lib/gameRules';
import { getPool, isDatabaseConfigured } from '@/lib/server/db';
import { getViewer, jsonResponse } from '@/lib/server/http';
import { fetchUserScores, submitUserScore } from '@/lib/server/leaderboard';
import { isAuthConfigured } from '@/lib/server/auth';

export const prerender = false;

function notConfigured() {
  return jsonResponse(
    {
      error: 'auth_not_configured',
      message: 'Sign-in and scores are not configured on this deployment.',
    },
    503,
  );
}

export const GET: APIRoute = async ({ request }) => {
  if (!isAuthConfigured()) return notConfigured();

  const viewer = await getViewer(request);
  if (!viewer) return jsonResponse({ error: 'unauthorized' }, 401);

  try {
    const scores = await fetchUserScores(getPool(), viewer.id);
    return jsonResponse({ configured: true, scores });
  } catch (error) {
    console.error('[pokearcade] Could not load account scores', error);
    return jsonResponse({ error: 'database_unavailable' }, 503);
  }
};

export const POST: APIRoute = async ({ request }) => {
  if (!isAuthConfigured()) return notConfigured();

  const viewer = await getViewer(request);
  if (!viewer) return jsonResponse({ error: 'unauthorized' }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'invalid_json' }, 400);
  }

  const payload = (body ?? {}) as { game?: unknown; value?: unknown };
  if (!isScoreGameSlug(payload.game)) {
    return jsonResponse({ error: 'invalid_game' }, 400);
  }
  const value = parseScoreValue(payload.game, payload.value);
  if (value === null) {
    return jsonResponse({ error: 'invalid_score' }, 400);
  }

  if (!isDatabaseConfigured()) return jsonResponse({ error: 'database_unavailable' }, 503);

  try {
    const result = await submitUserScore(getPool(), viewer.id, payload.game, value);
    return jsonResponse({ ok: true, game: payload.game, ...result });
  } catch (error) {
    console.error('[pokearcade] Could not save score', error);
    return jsonResponse({ error: 'database_unavailable' }, 503);
  }
};
