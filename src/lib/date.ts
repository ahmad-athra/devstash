const RELATIVE_UNITS: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
  { unit: 'year', seconds: 365 * 24 * 60 * 60 },
  { unit: 'month', seconds: 30 * 24 * 60 * 60 },
  { unit: 'week', seconds: 7 * 24 * 60 * 60 },
  { unit: 'day', seconds: 24 * 60 * 60 },
  { unit: 'hour', seconds: 60 * 60 },
  { unit: 'minute', seconds: 60 },
];

const relativeFormatter = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });

// "just now", "5 minutes ago", "yesterday", "3 weeks ago"... Returns '' for an invalid date.
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';

  const diffSeconds = Math.round((time - now.getTime()) / 1000);
  if (Math.abs(diffSeconds) < 60) return 'just now';

  for (const { unit, seconds } of RELATIVE_UNITS) {
    if (Math.abs(diffSeconds) >= seconds) {
      return relativeFormatter.format(Math.round(diffSeconds / seconds), unit);
    }
  }
  return 'just now';
}

// "Nov 12, 2026". Returns '' for an invalid date.
export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Cards show relative time for anything from the last week
export const RECENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

// "12 minutes ago" for a date within the last 7 days (a date up to a minute ahead, from clock
// skew, counts as "just now"); null for older, future or invalid dates.
export function formatRecentTime(iso: string, now: Date = new Date()): string | null {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return null;

  const age = now.getTime() - time;
  if (age < -60_000 || age >= RECENT_WINDOW_MS) return null;
  return formatRelativeTime(iso, now);
}

// "Dec 6". Returns '' for an invalid date.
export function formatMonthDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// "Dec 6, 2026, 3:42 PM", for tooltips. Returns '' for an invalid date.
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
