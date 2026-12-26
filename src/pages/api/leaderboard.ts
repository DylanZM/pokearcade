import type { APIRoute } from 'astro';
import { isScoreGameSlug } from '@/lib/gameRules';
import { isDatabaseConfigured, getPool } from '@/lib/server/db';
import { getViewer, jsonResponse } from '@/lib/server/http';
import { fetchLeaderboard } from '@/lib/server/leaderboard';

export const prerender = false;

export const GET: APIRoute = async ({ request, url }) => {
  const game = url.searchParams.get('game');
  if (!isScoreGameSlug(game)) {
    return jsonResponse({ error: 'invalid_game' }, 400);
  }
  if (!isDatabaseConfigured()) {
    return jsonResponse({
      configured: false,
      game,
      entries: [],
      totalPlayers: 0,
      you: null,
    });
  }

  const viewer = await getViewer(request);
  try {
    const board = await fetchLeaderboard(getPool(), game, viewer?.id ?? null);
    return jsonResponse(board);
  } catch (error) {
    console.error('[pokearcade] Could not load leaderboard', error);
    return jsonResponse({ error: 'database_unavailable' }, 503);
  }
};
