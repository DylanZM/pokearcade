import type { APIRoute } from 'astro';
import { isScoreGameSlug, parseScoreValue } from '@/lib/gameRules';
import { getPool, isDatabaseConfigured } from '@/lib/server/db';
import { getViewer, jsonResponse } from '@/lib/server/http';
import { fetchUserScores, submitUserScore } from '@/lib/server/leaderboard';
import { isAuthConfigured } from '@/lib/server/auth';
import { protectMutation, rateLimit, readJsonRequest } from '@/lib/server/security';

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

  const limited = rateLimit(request, 'scores-read', { limit: 60, windowSeconds: 60 });
  if (limited) return limited;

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

  const blocked = protectMutation(request, 'score-submit', { limit: 60, windowSeconds: 60 });
  if (blocked) return blocked;

  const viewer = await getViewer(request);
  if (!viewer) return jsonResponse({ error: 'unauthorized' }, 401);

  const userLimited = rateLimit(
    request,
    'score-submit-user',
    { limit: 60, windowSeconds: 60 },
    viewer.id,
  );
  if (userLimited) return userLimited;

  const parsed = await readJsonRequest(request, 8 * 1024);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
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
