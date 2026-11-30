'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PRO_PRICING, formatPrice, monthlyEquivalent, yearlySavingsPercent, type BillingPeriod } from '@/lib/pricing';
import { formatTierLimit, type Tier, type TierLimits } from '@/lib/tier-limits';

interface PricingPlansProps {
  limits: Record<Tier, TierLimits>;
}

interface FeatureRow {
  label: string;
  free: boolean | string;
  pro: boolean | string;
}

// Comparison rows; limits come from the database so they match the profile page
function featureRows(limits: Record<Tier, TierLimits>): FeatureRow[] {
  const { FREE, PRO } = limits;
  return [
    { label: 'Items', free: formatTierLimit(FREE.maxItems), pro: formatTierLimit(PRO.maxItems) },
    { label: 'Collections', free: formatTierLimit(FREE.maxCollections), pro: formatTierLimit(PRO.maxCollections) },
    { label: 'Snippets, prompts, commands, notes, links', free: true, pro: true },
    { label: 'Search, favorites & pins', free: true, pro: true },
    { label: 'File & image uploads', free: FREE.fileUpload, pro: PRO.fileUpload },
    { label: 'AI tags, summaries & code explanations', free: FREE.aiFeatures, pro: PRO.aiFeatures },
    { label: 'Export (JSON / ZIP)', free: FREE.exportData, pro: PRO.exportData },
    { label: 'Custom item types (coming soon)', free: FREE.customTypes, pro: PRO.customTypes },
  ];
}

function FeatureValue({ value }: { value: boolean | string }) {
  if (typeof value === 'string') return <span className="font-medium text-zinc-200">{value}</span>;
  return value ? (
    <span className="flex items-center gap-1 text-link">
      <Check className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only">Included</span>
    </span>
  ) : (
    <span className="flex items-center gap-1 text-zinc-600">
      <X className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only">Not included</span>
    </span>
  );
}

function PlanFeatures({ rows, plan }: { rows: FeatureRow[]; plan: 'free' | 'pro' }) {
  return (
    <ul className="mt-6 space-y-3 text-sm">
      {rows.map((row) => (
        <li key={row.label} className="flex items-center justify-between gap-4">
          <span className={cn(row[plan] === false ? 'text-zinc-600 line-through decoration-zinc-700' : 'text-zinc-300')}>{row.label}</span>
          <FeatureValue value={row[plan]} />
        </li>
      ))}
    </ul>
  );
}

export default function PricingPlans({ limits }: PricingPlansProps) {
  const [period, setPeriod] = useState<BillingPeriod>('monthly');
  const rows = featureRows(limits);
  const savings = yearlySavingsPercent(PRO_PRICING.monthly, PRO_PRICING.yearly);
  const proPrice = period === 'monthly' ? PRO_PRICING.monthly : PRO_PRICING.yearly;

  return (
    <div className="mt-12">
      <div className="flex justify-center">
        <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/60 p-1">
          {(['monthly', 'yearly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={period === p}
              onClick={() => setPeriod(p)}
              className={cn(
                'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium capitalize transition-colors',
                period === p ? 'bg-zinc-800 text-white shadow' : 'text-zinc-400 hover:text-zinc-200'
              )}
            >
              {p}
              {p === 'yearly' && savings > 0 && (
                <span className="rounded-full bg-link/15 px-2 py-0.5 text-[10px] font-bold text-link">Save {savings}%</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
        {/* Free */}
        <div className="flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 sm:p-8">
          <h3 className="text-lg font-semibold text-white">Free</h3>
          <p className="mt-1 text-sm text-zinc-400">Everything you need to get organized.</p>
          <p className="mt-6 flex items-baseline gap-1">
            <span className="text-4xl font-extrabold text-white">$0</span>
            <span className="text-sm text-zinc-500">forever</span>
          </p>
          <PlanFeatures rows={rows} plan="free" />
          <Link
            href="/register"
            className="mt-8 inline-flex items-center justify-center rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-100 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500"
          >
            Get started free
          </Link>
        </div>

        {/* Pro, with an animated gradient border */}
        <div className="landing-gradient-border rounded-2xl p-px shadow-2xl shadow-prompt/10">
          <div className="flex h-full flex-col rounded-[calc(1rem-1px)] bg-zinc-950 p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Pro</h3>
              <span className="rounded-full bg-prompt/15 px-2.5 py-1 text-[11px] font-bold text-prompt">Most popular</span>
            </div>
            <p className="mt-1 text-sm text-zinc-400">Unlimited stash, uploads and AI.</p>
            <p className="mt-6 flex items-baseline gap-1" aria-live="polite">
              <span className="text-4xl font-extrabold text-white">{formatPrice(proPrice)}</span>
              <span className="text-sm text-zinc-500">/ {period === 'monthly' ? 'month' : 'year'}</span>
            </p>
            <p className="mt-1 h-4 text-xs text-zinc-500">
              {period === 'yearly'
                ? `${formatPrice(monthlyEquivalent(PRO_PRICING.yearly))} / month, billed yearly`
                : `or ${formatPrice(PRO_PRICING.yearly)} / year`}
            </p>
            <PlanFeatures rows={rows} plan="pro" />
            <Link
              href={`/register?plan=pro&billing=${period}`}
              className="mt-8 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-colors hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              Start with Pro
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
