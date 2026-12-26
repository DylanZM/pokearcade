import { describe, expect, test } from 'bun:test';
import {
  clientIp,
  limitRequestBody,
  protectMutation,
  rateLimit,
  readJsonRequest,
  requireJsonContentType,
  requireSameOrigin,
} from './security';

function request(url: string, init: RequestInit = {}) {
  return new Request(url, init);
}

describe('security helpers', () => {
  test('clientIp prefers trusted Vercel headers and falls back to forwarded chains', () => {
    expect(
      clientIp(
        request('https://pokearcade.vercel.app/api/scores', {
          headers: {
            'x-real-ip': '203.0.113.5',
            'x-forwarded-for': '198.51.100.9, 10.0.0.1',
          },
        }),
      ),
    ).toBe('203.0.113.5');

    expect(
      clientIp(
        request('https://pokearcade.vercel.app/api/scores', {
          headers: { 'x-forwarded-for': '198.51.100.9, 10.0.0.1' },
        }),
      ),
    ).toBe('198.51.100.9');

    expect(clientIp(request('https://pokearcade.vercel.app/api/scores'))).toBe('unknown');
  });

  test('same-origin guard accepts matching origins and rejects cross-site requests', () => {
    const sameOrigin = request('https://pokearcade.vercel.app/api/profile', {
      method: 'PATCH',
      headers: {
        origin: 'https://pokearcade.vercel.app',
        'sec-fetch-site': 'same-origin',
      },
    });
    expect(requireSameOrigin(sameOrigin)).toBeNull();

    const foreignOrigin = request('https://pokearcade.vercel.app/api/profile', {
      method: 'PATCH',
      headers: { origin: 'https://evil.example' },
    });
    expect(requireSameOrigin(foreignOrigin)?.status).toBe(403);

    const crossSite = request('https://pokearcade.vercel.app/api/profile', {
      method: 'PATCH',
      headers: {
        origin: 'https://pokearcade.vercel.app',
        'sec-fetch-site': 'cross-site',
      },
    });
    expect(requireSameOrigin(crossSite)?.status).toBe(403);

    const refererOnly = request('https://pokearcade.vercel.app/api/profile', {
      method: 'PATCH',
      headers: { referer: 'https://evil.example/page' },
    });
    expect(requireSameOrigin(refererOnly)?.status).toBe(403);
  });

  test('mutation guard requires JSON content type', () => {
    const form = request('https://pokearcade.vercel.app/api/scores', {
      method: 'POST',
      headers: {
        origin: 'https://pokearcade.vercel.app',
        'content-type': 'application/x-www-form-urlencoded',
      },
    });
    expect(requireJsonContentType(form)?.status).toBe(415);

    const json = request('https://pokearcade.vercel.app/api/scores', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
    expect(requireJsonContentType(json)).toBeNull();
  });

  test('readJsonRequest enforces the byte cap and parses JSON', async () => {
    const valid = request('https://pokearcade.vercel.app/api/profile', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Trainer' }),
    });
    const parsed = await readJsonRequest(valid, 1024);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.data).toEqual({ name: 'Trainer' });

    const tooLarge = request('https://pokearcade.vercel.app/api/profile', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ image: 'x'.repeat(2048) }),
    });
    const rejected = await readJsonRequest(tooLarge, 256);
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.response.status).toBe(413);

    const invalid = request('https://pokearcade.vercel.app/api/profile', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: '{not json',
    });
    const bad = await readJsonRequest(invalid, 1024);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.response.status).toBe(400);
  });

  test('rateLimit blocks requests over the limit with Retry-After', () => {
    const makeRequest = (ip: string) =>
      request('https://pokearcade.vercel.app/api/scores', {
        method: 'POST',
        headers: { 'x-real-ip': ip },
      });

    expect(
      rateLimit(makeRequest('203.0.113.50'), 'test-bucket', { limit: 2, windowSeconds: 60 }),
    ).toBeNull();
    expect(
      rateLimit(makeRequest('203.0.113.50'), 'test-bucket', { limit: 2, windowSeconds: 60 }),
    ).toBeNull();
    const limited = rateLimit(makeRequest('203.0.113.50'), 'test-bucket', {
      limit: 2,
      windowSeconds: 60,
    });
    expect(limited?.status).toBe(429);
    expect(limited?.headers.get('retry-after')).toBeTruthy();

    // A different client gets its own bucket.
    expect(
      rateLimit(makeRequest('203.0.113.51'), 'test-bucket', { limit: 2, windowSeconds: 60 }),
    ).toBeNull();
  });

  test('limitRequestBody buffers small bodies and rejects oversized ones', async () => {
    const small = request('https://pokearcade.vercel.app/api/auth/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'player@example.com' }),
    });
    const allowed = await limitRequestBody(small, 512);
    expect(allowed.ok).toBe(true);
    if (allowed.ok) {
      expect(await allowed.request.json()).toEqual({ email: 'player@example.com' });
    }

    const big = request('https://pokearcade.vercel.app/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'x'.repeat(1024) }),
    });
    const rejected = await limitRequestBody(big, 128);
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.response.status).toBe(413);

    const get = request('https://pokearcade.vercel.app/api/auth/get-session');
    const untouched = await limitRequestBody(get, 1);
    expect(untouched.ok).toBe(true);
    if (untouched.ok) expect(untouched.request).toBe(get);
  });

  test('protectMutation rejects wrong content type before touching the limiter', () => {
    const form = request('https://pokearcade.vercel.app/api/scores', {
      method: 'POST',
      headers: {
        origin: 'https://pokearcade.vercel.app',
        'content-type': 'text/plain',
        'x-real-ip': '203.0.113.77',
      },
    });
    expect(protectMutation(form, 'test-protect', { limit: 1, windowSeconds: 60 })?.status).toBe(
      415,
    );
  });
});
