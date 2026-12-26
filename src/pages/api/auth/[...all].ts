import type { APIRoute } from 'astro';
import { getAuth, isAuthConfigured } from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';
import { limitRequestBody } from '@/lib/server/security';

export const prerender = false;

export const ALL: APIRoute = async (context) => {
  if (!isAuthConfigured()) {
    return jsonResponse(
      { error: 'auth_not_configured', message: 'Sign-in is temporarily unavailable.' },
      503,
    );
  }

  const limited = await limitRequestBody(context.request, 64 * 1024);
  if (!limited.ok) return limited.response;

  const response = await getAuth().handler(limited.request);
  if (response.status !== 429) return response;

  // Better Auth sends the delay in X-Retry-After; expose the standard header too.
  const retryAfter = response.headers.get('x-retry-after');
  if (!retryAfter || response.headers.has('retry-after')) return response;
  const headers = new Headers(response.headers);
  headers.set('retry-after', retryAfter);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
