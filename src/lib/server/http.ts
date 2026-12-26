import { getAuth, isAuthConfigured } from './auth';

export interface Viewer {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export function jsonResponse(
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  });
}

/** Resolves the signed-in user from the request cookies, or null. */
export async function getViewer(request: Request): Promise<Viewer | null> {
  if (!isAuthConfigured()) return null;
  try {
    const session = await getAuth().api.getSession({ headers: request.headers });
    if (!session?.user) return null;
    return {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      image: session.user.image ?? null,
    };
  } catch (error) {
    console.error('[pokearcade] Could not resolve session', error);
    return null;
  }
}
