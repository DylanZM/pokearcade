import type { APIRoute } from 'astro';
import { isAuthConfigured, providerAvailability } from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';

export const prerender = false;

export const GET: APIRoute = () => {
  const configured = isAuthConfigured();
  return jsonResponse({
    configured,
    providers: configured ? providerAvailability() : { google: false, discord: false },
    emailPassword: configured,
  });
};
