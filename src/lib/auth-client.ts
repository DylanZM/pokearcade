import { createAuthClient } from 'better-auth/react';

/**
 * Better Auth browser client. Requests go to the same origin under /api/auth,
 * which works locally and on every Vercel deployment.
 */
export const authClient = createAuthClient();

export type AuthSession = typeof authClient.$Infer.Session;
export type AuthUser = AuthSession['user'];
