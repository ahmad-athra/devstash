import { describe, it, expect } from 'vitest';
import { formatTierLimit, isUnlimited, DEFAULT_TIER_LIMITS } from './tier-limits';

describe('formatTierLimit', () => {
  it('shows "Unlimited" for -1', () => {
    expect(formatTierLimit(-1)).toBe('Unlimited');
  });

  it('treats any negative value as unlimited', () => {
    expect(formatTierLimit(-5)).toBe('Unlimited');
  });

  it('formats finite limits as numbers with separators', () => {
    expect(formatTierLimit(0)).toBe('0');
    expect(formatTierLimit(50)).toBe('50');
    expect(formatTierLimit(1000)).toBe('1,000');
  });
});

describe('isUnlimited', () => {
  it('is true only for negative limits', () => {
    expect(isUnlimited(-1)).toBe(true);
    expect(isUnlimited(0)).toBe(false);
    expect(isUnlimited(3)).toBe(false);
  });
});

describe('DEFAULT_TIER_LIMITS', () => {
  it('matches the documented Free and Pro limits', () => {
    expect(DEFAULT_TIER_LIMITS.FREE.maxItems).toBe(50);
    expect(DEFAULT_TIER_LIMITS.FREE.maxCollections).toBe(3);
    expect(DEFAULT_TIER_LIMITS.PRO.maxItems).toBe(-1);
    expect(DEFAULT_TIER_LIMITS.PRO.aiFeatures).toBe(true);
    expect(DEFAULT_TIER_LIMITS.FREE.aiFeatures).toBe(false);
  });
});
