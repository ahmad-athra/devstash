import { describe, it, expect } from 'vitest';
import { formatDateTime, formatMonthDay, formatRecentTime, formatRelativeTime, formatShortDate, RECENT_WINDOW_MS } from './date';

const NOW = new Date('2026-11-29T12:00:00.000Z');

describe('formatRelativeTime', () => {
  it('returns "just now" for times under a minute away', () => {
    expect(formatRelativeTime('2026-11-29T11:59:30.000Z', NOW)).toBe('just now');
    expect(formatRelativeTime(NOW.toISOString(), NOW)).toBe('just now');
  });

  it('formats minutes and hours in the past', () => {
    expect(formatRelativeTime('2026-11-29T11:55:00.000Z', NOW)).toBe('5 minutes ago');
    expect(formatRelativeTime('2026-11-29T09:00:00.000Z', NOW)).toBe('3 hours ago');
  });

  it('uses natural wording for one day ago', () => {
    expect(formatRelativeTime('2026-11-28T12:00:00.000Z', NOW)).toBe('yesterday');
  });

  it('formats weeks, months and years', () => {
    expect(formatRelativeTime('2026-11-15T12:00:00.000Z', NOW)).toBe('2 weeks ago');
    expect(formatRelativeTime('2026-08-29T12:00:00.000Z', NOW)).toBe('3 months ago');
    expect(formatRelativeTime('2024-11-29T12:00:00.000Z', NOW)).toBe('2 years ago');
  });

  it('handles future dates', () => {
    expect(formatRelativeTime('2026-11-29T14:00:00.000Z', NOW)).toBe('in 2 hours');
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatRelativeTime('not-a-date', NOW)).toBe('');
  });
});

describe('formatShortDate', () => {
  it('formats as "Mon D, YYYY"', () => {
    expect(formatShortDate('2026-11-12T12:00:00.000Z')).toBe('Nov 12, 2026');
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatShortDate('nope')).toBe('');
  });
});

describe('formatRecentTime', () => {
  const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  it('says "just now" under a minute', () => {
    expect(formatRecentTime(ago(59_000), NOW)).toBe('just now');
  });

  it('uses minutes under an hour', () => {
    expect(formatRecentTime(ago(12 * MINUTE), NOW)).toBe('12 minutes ago');
    expect(formatRecentTime(ago(59 * MINUTE), NOW)).toBe('59 minutes ago');
  });

  it('uses hours under a day', () => {
    expect(formatRecentTime(ago(3 * HOUR), NOW)).toBe('3 hours ago');
    expect(formatRecentTime(ago(23 * HOUR), NOW)).toBe('23 hours ago');
  });

  it('uses days within the week', () => {
    expect(formatRecentTime(ago(2 * DAY), NOW)).toBe('2 days ago');
    expect(formatRecentTime(ago(6 * DAY), NOW)).toBe('6 days ago');
    expect(formatRecentTime(ago(RECENT_WINDOW_MS - 1), NOW)).not.toBeNull();
  });

  it('returns null from exactly a week on', () => {
    expect(formatRecentTime(ago(RECENT_WINDOW_MS), NOW)).toBeNull();
    expect(formatRecentTime(ago(30 * DAY), NOW)).toBeNull();
  });

  it('treats up to a minute in the future (clock skew) as "just now"', () => {
    expect(formatRecentTime(ago(-30_000), NOW)).toBe('just now');
    expect(formatRecentTime(ago(-2 * MINUTE), NOW)).toBeNull();
  });

  it('returns null for an invalid date', () => {
    expect(formatRecentTime('not a date', NOW)).toBeNull();
  });
});

describe('formatMonthDay', () => {
  it('formats month and day without the year', () => {
    expect(formatMonthDay('2026-12-06T12:00:00.000Z')).toBe('Dec 6');
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatMonthDay('nope')).toBe('');
  });
});

describe('formatDateTime', () => {
  it('includes the date, year and time', () => {
    const text = formatDateTime('2026-12-06T12:00:00.000Z');
    expect(text).toMatch(/^Dec \d{1,2}, 2026, \d{1,2}:\d{2}\s?(AM|PM)$/);
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatDateTime('nope')).toBe('');
  });
});
