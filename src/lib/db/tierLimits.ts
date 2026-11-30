import { prisma } from '../prisma';
import { DEFAULT_TIER_LIMITS, Tier, TierLimits } from '../tier-limits';

// Free and Pro limits from the system_tier_limits table (admin-editable). A missing row falls back
// to its default, and a database error falls back to all defaults so public pages still render.
export async function getTierLimits(): Promise<Record<Tier, TierLimits>> {
  try {
    const rows = await prisma.systemTierLimit.findMany({ where: { tier: { in: ['FREE', 'PRO'] } } });
    const result: Record<Tier, TierLimits> = { ...DEFAULT_TIER_LIMITS };

    for (const row of rows) {
      result[row.tier as Tier] = {
        maxItems: row.maxItems,
        maxCollections: row.maxCollections,
        fileUpload: row.fileUpload,
        aiFeatures: row.aiFeatures,
        customTypes: row.customTypes,
        exportData: row.exportData,
      };
    }
    return result;
  } catch (error) {
    console.error('[TIER_LIMITS]', error);
    return DEFAULT_TIER_LIMITS;
  }
}
