interface SortableItem {
  updatedAt: string;
  isPinned?: boolean;
}

interface SortOptions {
  /** Put pinned items above the rest (each group still newest first) */
  pinnedFirst?: boolean;
}

// Missing or unparseable dates sort last
const time = (value: string): number => {
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? -Infinity : ms;
};

// Most recently updated first. Returns a new array; ties keep their input order.
export function sortItemsByRecent<T extends SortableItem>(items: readonly T[], options: SortOptions = {}): T[] {
  return [...items].sort((a, b) => {
    if (options.pinnedFirst && Boolean(a.isPinned) !== Boolean(b.isPinned)) {
      return a.isPinned ? -1 : 1;
    }
    const diff = time(b.updatedAt) - time(a.updatedAt);
    // -Infinity - -Infinity is NaN: treat two invalid dates as a tie
    return Number.isNaN(diff) ? 0 : diff;
  });
}
