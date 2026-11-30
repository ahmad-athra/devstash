import { describe, it, expect, vi, beforeEach } from 'vitest';

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock('../prisma', () => ({ prisma: { systemTierLimit: { findMany } } }));

import { getTierLimits } from './tierLimits';
import { DEFAULT_TIER_LIMITS } from '../tier-limits';

const row = (tier: string, overrides: Record<string, unknown> = {}) => ({
  id: `id-${tier}`,
  tier,
  maxItems: 50,
  maxCollections: 3,
  fileUpload: false,
  aiFeatures: false,
  customTypes: false,
  exportData: false,
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

beforeEach(() => {
  findMany.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('getTierLimits', () => {
  it('queries only the FREE and PRO tiers', async () => {
    findMany.mockResolvedValue([]);
    await getTierLimits();
    expect(findMany).toHaveBeenCalledWith({ where: { tier: { in: ['FREE', 'PRO'] } } });
  });

  it('maps database rows to limits, without ids or timestamps', async () => {
    findMany.mockResolvedValue([
      row('FREE', { maxItems: 100, maxCollections: 5 }),
      row('PRO', { maxItems: -1, maxCollections: -1, fileUpload: true, aiFeatures: true, customTypes: true, exportData: true }),
    ]);

    const limits = await getTierLimits();

    expect(limits.FREE).toEqual({
      maxItems: 100,
      maxCollections: 5,
      fileUpload: false,
      aiFeatures: false,
      customTypes: false,
      exportData: false,
    });
    expect(limits.PRO.maxItems).toBe(-1);
    expect(limits.PRO.aiFeatures).toBe(true);
  });

  it('falls back to the default for a tier missing from the table', async () => {
    findMany.mockResolvedValue([row('FREE', { maxItems: 10 })]);
    const limits = await getTierLimits();
    expect(limits.FREE.maxItems).toBe(10);
    expect(limits.PRO).toEqual(DEFAULT_TIER_LIMITS.PRO);
  });

  it('returns all defaults when the table is empty', async () => {
    findMany.mockResolvedValue([]);
    await expect(getTierLimits()).resolves.toEqual(DEFAULT_TIER_LIMITS);
  });

  it('returns the defaults and logs when the database fails', async () => {
    findMany.mockRejectedValue(new Error('connection refused'));
    await expect(getTierLimits()).resolves.toEqual(DEFAULT_TIER_LIMITS);
    expect(console.error).toHaveBeenCalled();
  });

  it('does not mutate the shared defaults', async () => {
    findMany.mockResolvedValue([row('FREE', { maxItems: 999 })]);
    await getTierLimits();
    expect(DEFAULT_TIER_LIMITS.FREE.maxItems).toBe(50);
  });
});
