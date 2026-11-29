import { describe, it, expect } from 'vitest';
import { getTagColorIndex, getTagColor, TAG_COLOR_COUNT } from './tag-colors';

describe('getTagColorIndex', () => {
  it('returns the same index for the same tag every time', () => {
    expect(getTagColorIndex('react')).toBe(getTagColorIndex('react'));
  });

  it('ignores case and surrounding whitespace', () => {
    expect(getTagColorIndex('  React ')).toBe(getTagColorIndex('react'));
  });

  it('always stays within the palette range', () => {
    const names = ['', 'a', 'react', 'hooks', 'frontend', 'x'.repeat(500), 'تجربة', '🔥'];
    for (const name of names) {
      const index = getTagColorIndex(name);
      expect(Number.isInteger(index)).toBe(true);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(TAG_COLOR_COUNT);
    }
  });

  it('spreads common tags across more than one color', () => {
    const indexes = new Set(['react', 'hooks', 'frontend', 'docker', 'python', 'sql'].map(getTagColorIndex));
    expect(indexes.size).toBeGreaterThan(1);
  });
});

describe('getTagColor', () => {
  it('returns a CSS variable reference for the tag palette', () => {
    expect(getTagColor('react')).toBe(`var(--color-tag-${getTagColorIndex('react')})`);
  });
});
