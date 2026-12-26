import { jsonResponse } from './http';

export interface RateLimitRule {
  limit: number;
  windowSeconds: number;
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const STORE_KEY = Symbol.for('pokearcade.rateLimitBuckets');
const MAX_STORE_ENTRIES = 5_000;
const PRUNE_INTERVAL_MS = 30_000;
let lastPrunedAt = 0;

function getStore(): Map<string, RateLimitBucket> {
  const scope = globalThis as typeof globalThis & {
    [STORE_KEY]?: Map<string, RateLimitBucket>;
  };
  if (!scope[STORE_KEY]) scope[STORE_KEY] = new Map();
  return scope[STORE_KEY];
}

function pruneStore(store: Map<string, RateLimitBucket>, now: number) {
  if (now - lastPrunedAt < PRUNE_INTERVAL_MS && store.size < MAX_STORE_ENTRIES) return;
  lastPrunedAt = now;
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) store.delete(key);
  }
  if (store.size >= MAX_STORE_ENTRIES) {
    const excess = store.size - MAX_STORE_ENTRIES + 1;
    let removed = 0;
    for (const key of store.keys()) {
      store.delete(key);
      if (++removed >= excess) break;
    }
  }
}

/** Best-effort client IP from Vercel's trusted headers, then forwarded chain. */
export function clientIp(request: Request): string {
  for (const name of ['x-real-ip', 'x-vercel-forwarded-for', 'x-forwarded-for'] as const) {
    const value = request.headers.get(name);
    if (!value) continue;
    const first = value.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return 'unknown';
}

/**
 * Fixed-window in-memory limiter. Serverless instances keep separate buckets,
 * which still stops floods and brute-force bursts on each warm instance.
 */
export function rateLimit(
  request: Request,
  name: string,
  rule: RateLimitRule,
  subject?: string,
): Response | null {
  const now = Date.now();
  const store = getStore();
  pruneStore(store, now);

  const key = `${name}:${subject ?? clientIp(request)}`;
  const bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + rule.windowSeconds * 1000 });
    return null;
  }

  if (bucket.count >= rule.limit) {
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return jsonResponse(
      {
        error: 'rate_limited',
        message: 'Too many requests. Wait a moment and try again.',
      },
      429,
      { 'retry-after': String(retryAfter) },
    );
  }

  bucket.count += 1;
  return null;
}

function requestHosts(request: Request): Set<string> {
  const hosts = new Set<string>();
  try {
    hosts.add(new URL(request.url).host);
  } catch {
    // Ignore malformed internal URLs.
  }
  for (const name of ['host', 'x-forwarded-host'] as const) {
    const value = request.headers.get(name);
    if (!value) continue;
    const first = value.split(',')[0]?.trim();
    if (first) hosts.add(first);
  }
  return hosts;
}

function matchesHost(request: Request, candidate: string): boolean {
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    return requestHosts(request).has(url.host);
  } catch {
    return false;
  }
}

function forbiddenOrigin() {
  return jsonResponse(
    { error: 'forbidden_origin', message: 'This request came from an untrusted origin.' },
    403,
  );
}

/** Blocks cross-site state changes using Fetch Metadata plus Origin/Referer. */
export function requireSameOrigin(request: Request): Response | null {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return forbiddenOrigin();
  }

  const origin = request.headers.get('origin');
  if (origin !== null) {
    if (origin === 'null' || !matchesHost(request, origin)) return forbiddenOrigin();
    return null;
  }

  const referer = request.headers.get('referer');
  if (referer && !matchesHost(request, referer)) return forbiddenOrigin();
  return null;
}

/** State-changing routes only accept JSON, which also blocks HTML form CSRF. */
export function requireJsonContentType(request: Request): Response | null {
  const raw = request.headers.get('content-type') ?? '';
  const mediaType = raw.split(';')[0]?.trim().toLowerCase();
  if (mediaType !== 'application/json') {
    return jsonResponse(
      { error: 'unsupported_media_type', message: 'Send this request as JSON.' },
      415,
    );
  }
  return null;
}

export type JsonBodyResult = { ok: true; data: unknown } | { ok: false; response: Response };

/** Reads and parses a JSON body while enforcing a hard byte cap. */
export async function readJsonRequest(request: Request, maxBytes: number): Promise<JsonBodyResult> {
  const declared = request.headers.get('content-length');
  if (declared && Number(declared) > maxBytes) {
    return {
      ok: false,
      response: jsonResponse(
        { error: 'payload_too_large', message: 'The request body is too large.' },
        413,
      ),
    };
  }

  if (!request.body) {
    return { ok: false, response: jsonResponse({ error: 'invalid_json' }, 400) };
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return {
          ok: false,
          response: jsonResponse(
            { error: 'payload_too_large', message: 'The request body is too large.' },
            413,
          ),
        };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } catch {
    return { ok: false, response: jsonResponse({ error: 'invalid_json' }, 400) };
  }

  if (!text.trim()) {
    return { ok: false, response: jsonResponse({ error: 'invalid_json' }, 400) };
  }

  try {
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: jsonResponse({ error: 'invalid_json' }, 400) };
  }
}

export type RequestSizeResult = { ok: true; request: Request } | { ok: false; response: Response };

/** Buffers a request body up to a hard byte cap before forwarding it to a handler. */
export async function limitRequestBody(
  request: Request,
  maxBytes: number,
): Promise<RequestSizeResult> {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD') return { ok: true, request };

  const declared = request.headers.get('content-length');
  if (declared !== null) {
    const length = Number(declared);
    if (!Number.isFinite(length) || length < 0) {
      return { ok: false, response: jsonResponse({ error: 'invalid_content_length' }, 400) };
    }
    if (length > maxBytes) {
      return {
        ok: false,
        response: jsonResponse(
          { error: 'payload_too_large', message: 'The request body is too large.' },
          413,
        ),
      };
    }
  }

  if (!request.body) return { ok: true, request };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return {
          ok: false,
          response: jsonResponse(
            { error: 'payload_too_large', message: 'The request body is too large.' },
            413,
          ),
        };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, response: jsonResponse({ error: 'invalid_body' }, 400) };
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, request: new Request(request, { body }) };
}

/** Combines origin, content-type and per-IP rate-limit checks for mutations. */
export function protectMutation(
  request: Request,
  name: string,
  rule: RateLimitRule,
): Response | null {
  return (
    requireSameOrigin(request) ?? requireJsonContentType(request) ?? rateLimit(request, name, rule)
  );
}
