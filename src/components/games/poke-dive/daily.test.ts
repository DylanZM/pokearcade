import { describe, expect, test } from 'bun:test';
import {
  formatCountdown,
  isDailyDiveUsed,
  localDateKey,
  msUntilNextLocalMidnight,
  parseDailyDive,
  serializeDailyDive,
} from './daily';

describe('daily dive date helpers', () => {
  test('localDateKey uses the local calendar, not UTC', () => {
    expect(localDateKey(new Date(2026, 11, 23, 0, 5, 0))).toBe('2026-12-23');
    expect(localDateKey(new Date(2026, 0, 1, 23, 59, 59))).toBe('2026-01-01');
    expect(localDateKey(new Date(2026, 8, 7, 12, 0, 0))).toBe('2026-09-07');
  });

  test('msUntilNextLocalMidnight counts to the next local day', () => {
    expect(msUntilNextLocalMidnight(new Date(2026, 11, 23, 23, 59, 30))).toBe(30_000);
    expect(msUntilNextLocalMidnight(new Date(2026, 11, 23, 0, 0, 0, 0))).toBe(86_400_000);
    expect(msUntilNextLocalMidnight(new Date(2026, 11, 23, 12, 0, 0))).toBe(43_200_000);
  });

  test('formatCountdown formats hours, minutes and seconds, rounding up', () => {
    expect(formatCountdown(0)).toBe('00:00:00');
    expect(formatCountdown(1)).toBe('00:00:01');
    expect(formatCountdown(1000)).toBe('00:00:01');
    expect(formatCountdown(1001)).toBe('00:00:02');
    expect(formatCountdown(45_000)).toBe('00:00:45');
    expect(formatCountdown(3_600_000 + 2 * 60_000 + 5_000)).toBe('01:02:05');
    expect(formatCountdown(24 * 3_600_000)).toBe('24:00:00');
  });
});

describe('daily dive persistence', () => {
  test('round-trips a valid record and rejects malformed data', () => {
    const record = { date: '2026-12-23', depth: 2450, completed: true };
    expect(parseDailyDive(serializeDailyDive(record))).toEqual(record);
    expect(parseDailyDive(null)).toBeNull();
    expect(parseDailyDive('not json')).toBeNull();
    expect(parseDailyDive('{"date":"23/12/2026","depth":10}')).toBeNull();
    expect(parseDailyDive('{"date":"2026-12-23","depth":-5}')).toBeNull();
    expect(parseDailyDive('{"date":"2026-12-23","depth":"oops"}')).toBeNull();
    expect(parseDailyDive('{"date":"2026-12-23","depth":12.9,"completed":1}')).toEqual({
      date: '2026-12-23',
      depth: 12,
      completed: true,
    });
  });

  test('locks only on the same local day and unlocks after midnight', () => {
    const record = { date: '2026-12-23', depth: 1800, completed: true };
    expect(isDailyDiveUsed(record, new Date(2026, 11, 23, 8, 0, 0))).toBe(true);
    expect(isDailyDiveUsed(record, new Date(2026, 11, 23, 23, 59, 59))).toBe(true);
    expect(isDailyDiveUsed(record, new Date(2026, 11, 24, 0, 0, 0))).toBe(false);
    expect(isDailyDiveUsed(record, new Date(2026, 11, 22, 23, 59, 59))).toBe(false);
    expect(isDailyDiveUsed(null, new Date(2026, 11, 23, 8, 0, 0))).toBe(false);
  });
});
