import type { APIRoute } from 'astro';
import { getAuth, isAuthConfigured } from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';

export const prerender = false;

export const ALL: APIRoute = async (context) => {
  if (!isAuthConfigured()) {
    return jsonResponse(
      {
        error: 'auth_not_configured',
        message: 'Set DATABASE_URL and BETTER_AUTH_SECRET (see .env.example) to enable sign-in.',
      },
      503,
    );
  }

  return getAuth().handler(context.request);
};
