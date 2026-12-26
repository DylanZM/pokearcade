import type { APIRoute } from 'astro';
import {
  disabledProviderAvailability,
  isAuthConfigured,
  providerAvailability,
} from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';

export const prerender = false;

export const GET: APIRoute = () => {
  const configured = isAuthConfigured();
  const none = { google: false, discord: false };
  return jsonResponse({
    configured,
    providers: configured ? providerAvailability() : none,
    disabledProviders: configured ? disabledProviderAvailability() : none,
    emailPassword: configured,
  });
};
