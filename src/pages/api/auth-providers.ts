import type { APIRoute } from 'astro';
import {
  disabledProviderAvailability,
  isAuthConfigured,
  providerAvailability,
} from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';
import { rateLimit } from '@/lib/server/security';

export const prerender = false;

export const GET: APIRoute = ({ request }) => {
  const limited = rateLimit(request, 'auth-providers', { limit: 120, windowSeconds: 60 });
  if (limited) return limited;

  const configured = isAuthConfigured();
  const none = { google: false, discord: false };
  return jsonResponse({
    configured,
    providers: configured ? providerAvailability() : none,
    disabledProviders: configured ? disabledProviderAvailability() : none,
    emailPassword: configured,
  });
};
