import { describe, it, expect } from 'vitest';
import { PRO_PRICING, formatPrice, yearlySavingsPercent, monthlyEquivalent } from './pricing';

describe('PRO_PRICING', () => {
  it('matches the published Pro prices ($8 / month, $72 / year)', () => {
    expect(PRO_PRICING).toEqual({ monthly: 800, yearly: 7200 });
  });
});

describe('formatPrice', () => {
  it('formats whole dollars without decimals', () => {
    expect(formatPrice(800)).toBe('$8');
    expect(formatPrice(7200)).toBe('$72');
    expect(formatPrice(0)).toBe('$0');
  });

  it('keeps two decimals for partial dollars', () => {
    expect(formatPrice(750)).toBe('$7.50');
    expect(formatPrice(599)).toBe('$5.99');
  });
});

describe('yearlySavingsPercent', () => {
  it('is 25% for the Pro plan ($72 vs $96)', () => {
    expect(yearlySavingsPercent(PRO_PRICING.monthly, PRO_PRICING.yearly)).toBe(25);
  });

  it('rounds to a whole percentage', () => {
    expect(yearlySavingsPercent(1000, 10000)).toBe(17); // 16.67%
  });

  it('is 0 when yearly is not cheaper or prices are zero', () => {
    expect(yearlySavingsPercent(800, 9600)).toBe(0);
    expect(yearlySavingsPercent(800, 12000)).toBe(0);
    expect(yearlySavingsPercent(0, 0)).toBe(0);
  });
});

describe('monthlyEquivalent', () => {
  it('spreads the yearly price over 12 months', () => {
    expect(monthlyEquivalent(7200)).toBe(600);
  });

  it('rounds to the nearest cent', () => {
    expect(monthlyEquivalent(1000)).toBe(83);
  });
});
