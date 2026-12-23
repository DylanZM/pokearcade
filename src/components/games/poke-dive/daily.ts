/**
 * Pure helpers for once-per-day features (Poké Dive). Dates use the player's
 * local calendar and never rely on UTC, so "tomorrow" means local midnight.
 */
export interface DailyDiveRecord {
  /** Local calendar day in YYYY-MM-DD form. */
  date: string;
  depth: number;
  completed: boolean;
}

export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function msUntilNextLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

/** Formats a duration as HH:MM:SS, rounding up partial seconds. */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

export function parseDailyDive(raw: string | null | undefined): DailyDiveRecord | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<DailyDiveRecord>;
    if (typeof value.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.date)) {
      return null;
    }
    const depth = Number(value.depth);
    if (!Number.isFinite(depth) || depth < 0) return null;
    return {
      date: value.date,
      depth: Math.floor(depth),
      completed: Boolean(value.completed),
    };
  } catch {
    return null;
  }
}

export function serializeDailyDive(record: DailyDiveRecord): string {
  return JSON.stringify(record);
}

export function isDailyDiveUsed(record: DailyDiveRecord | null, now: Date = new Date()): boolean {
  return record !== null && record.date === localDateKey(now);
}
