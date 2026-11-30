export type Tier = 'FREE' | 'PRO';

export interface TierLimits {
  maxItems: number; // -1 means unlimited
  maxCollections: number; // -1 means unlimited
  fileUpload: boolean;
  aiFeatures: boolean;
  customTypes: boolean;
  exportData: boolean;
}

// Used when the system_tier_limits table has no row (or can't be reached), matching the seed data
export const DEFAULT_TIER_LIMITS: Record<Tier, TierLimits> = {
  FREE: { maxItems: 50, maxCollections: 3, fileUpload: false, aiFeatures: false, customTypes: false, exportData: false },
  PRO: { maxItems: -1, maxCollections: -1, fileUpload: true, aiFeatures: true, customTypes: true, exportData: true },
};

export function isUnlimited(limit: number): boolean {
  return limit < 0;
}

// "Unlimited" for negative limits (-1 in the database), otherwise "1,000"-style numbers
export function formatTierLimit(limit: number): string {
  return isUnlimited(limit) ? 'Unlimited' : limit.toLocaleString('en-US');
}
