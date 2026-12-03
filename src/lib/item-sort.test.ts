import { describe, it, expect } from 'vitest';
import { sortItemsByRecent } from './item-sort';

const item = (id: string, updatedAt: string, isPinned = false) => ({ id, updatedAt, isPinned });
const ids = (items: { id: string }[]) => items.map((i) => i.id);

describe('sortItemsByRecent', () => {
  // Regression: lists used createdAt, so a just-edited old item stayed at the bottom
  it('orders by updatedAt, newest first, not by creation', () => {
    const items = [
      { ...item('new', '2026-06-01T00:00:00Z'), createdAt: '2026-06-01T00:00:00Z' },
      { ...item('edited', '2026-12-03T10:00:00Z'), createdAt: '2026-01-01T00:00:00Z' },
    ];
    expect(ids(sortItemsByRecent(items))).toEqual(['edited', 'new']);
  });

  // Regression: the dashboard Pinned / Favorites widgets weren't sorted at all
  it('puts a just-created item first regardless of its position in the input', () => {
    const items = [item('a', '2026-06-20T00:00:00Z'), item('b', '2026-06-21T00:00:00Z'), item('created', '2026-12-04T00:00:00Z')];
    expect(sortItemsByRecent(items)[0].id).toBe('created');
  });

  it('keeps pinned items first when asked, each group newest first', () => {
    const items = [
      item('old-pinned', '2026-01-01T00:00:00Z', true),
      item('new', '2026-12-01T00:00:00Z'),
      item('new-pinned', '2026-06-01T00:00:00Z', true),
      item('older', '2026-02-01T00:00:00Z'),
    ];
    expect(ids(sortItemsByRecent(items, { pinnedFirst: true }))).toEqual(['new-pinned', 'old-pinned', 'new', 'older']);
  });

  it('ignores pinning by default', () => {
    const items = [item('pinned', '2026-01-01T00:00:00Z', true), item('new', '2026-12-01T00:00:00Z')];
    expect(ids(sortItemsByRecent(items))).toEqual(['new', 'pinned']);
  });

  it('keeps input order for ties', () => {
    const items = [item('a', '2026-06-01T00:00:00Z'), item('b', '2026-06-01T00:00:00Z')];
    expect(ids(sortItemsByRecent(items))).toEqual(['a', 'b']);
  });

  it('sorts invalid dates last and treats two of them as a tie', () => {
    const items = [item('bad1', 'nope'), item('ok', '2026-06-01T00:00:00Z'), item('bad2', '')];
    expect(ids(sortItemsByRecent(items))).toEqual(['ok', 'bad1', 'bad2']);
  });

  it('returns a new array and leaves the input untouched', () => {
    const items = [item('a', '2026-01-01T00:00:00Z'), item('b', '2026-06-01T00:00:00Z')];
    const sorted = sortItemsByRecent(items);
    expect(sorted).not.toBe(items);
    expect(ids(items)).toEqual(['a', 'b']);
  });
});
