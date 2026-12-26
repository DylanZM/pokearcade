import { describe, expect, test } from 'bun:test';
import { safeNext } from './safeNext';

describe('safeNext', () => {
  test('keeps safe relative destinations', () => {
    expect(safeNext(null)).toBe('/leaderboard');
    expect(safeNext('/account')).toBe('/account');
    expect(safeNext('/leaderboard?game=impostor')).toBe('/leaderboard?game=impostor');
    expect(safeNext('/games/higher-or-lower')).toBe('/games/higher-or-lower');
  });

  test('rejects external, protocol-relative and backslash redirects', () => {
    expect(safeNext('https://evil.example/phish')).toBe('/leaderboard');
    expect(safeNext('//evil.example')).toBe('/leaderboard');
    expect(safeNext('/\\evil.example')).toBe('/leaderboard');
    expect(safeNext('/%5Cevil.example')).toBe('/leaderboard');
    expect(safeNext(new URLSearchParams('next=/%5Cevil.example').get('next'))).toBe('/leaderboard');
    expect(safeNext('/%2F%2Fevil.example')).toBe('/leaderboard');
    expect(safeNext(new URLSearchParams('next=/%2F%2Fevil.example').get('next'))).toBe(
      '/leaderboard',
    );
    expect(safeNext('/%E0%A4%A')).toBe('/leaderboard');
    expect(safeNext('/\tevil')).toBe('/leaderboard');
    expect(safeNext('javascript:alert(1)')).toBe('/leaderboard');
    expect(safeNext('/login?next=/account')).toBe('/leaderboard');
    expect(safeNext('/login-help')).toBe('/leaderboard');
  });
});
