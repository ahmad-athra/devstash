// Pro plan prices in cents (Stripe format). Single source for the landing page and, later, checkout.
export const PRO_PRICING = {
  monthly: 8_00,
  yearly: 72_00,
} as const;

export type BillingPeriod = 'monthly' | 'yearly';

// "$8", "$72", "$7.50"
export function formatPrice(cents: number): string {
  const dollars = cents / 100;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
}

// Whole-number percentage saved by paying yearly instead of 12 monthly payments (0 if no saving)
export function yearlySavingsPercent(monthlyCents: number, yearlyCents: number): number {
  const fullYear = monthlyCents * 12;
  if (fullYear <= 0 || yearlyCents >= fullYear) return 0;
  return Math.round((1 - yearlyCents / fullYear) * 100);
}

// Yearly price spread over 12 months, in cents (rounded to the nearest cent)
export function monthlyEquivalent(yearlyCents: number): number {
  return Math.round(yearlyCents / 12);
}
