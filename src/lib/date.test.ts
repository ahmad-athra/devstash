import { describe, it, expect } from 'vitest';
import { formatRelativeTime, formatShortDate } from './date';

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
