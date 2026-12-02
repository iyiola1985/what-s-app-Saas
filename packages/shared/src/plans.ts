export const planCodes = ["FREE", "STARTER", "BUSINESS", "AGENCY"] as const;

export type PlanCode = (typeof planCodes)[number];

export type PlanLimits = {
  phoneNumbers: number;
  monthlyMessages: number;
  members: number;
  contacts: number;
};

export type PlanDefinition = {
  code: PlanCode;
  name: string;
  description: string;
  monthlyPriceCents: number;
  currency: "USD";
  limits: PlanLimits;
};

export const PLANS: readonly PlanDefinition[] = [
  {
    code: "FREE",
    name: "Free",
    description: "One workspace, one WhatsApp number, and the core contact tools.",
    monthlyPriceCents: 0,
    currency: "USD",
    limits: { phoneNumbers: 1, monthlyMessages: 1_000, members: 2, contacts: 500 },
  },
  {
    code: "STARTER",
    name: "Starter",
    description: "For a small team sending approved template campaigns.",
    monthlyPriceCents: 2_900,
    currency: "USD",
    limits: { phoneNumbers: 2, monthlyMessages: 10_000, members: 5, contacts: 5_000 },
  },
  {
    code: "BUSINESS",
    name: "Business",
    description: "Shared inbox, higher volume, and developer access for one brand.",
    monthlyPriceCents: 9_900,
    currency: "USD",
    limits: { phoneNumbers: 5, monthlyMessages: 50_000, members: 15, contacts: 25_000 },
  },
  {
    code: "AGENCY",
    name: "Agency",
    description: "Multiple numbers and a larger team across client workspaces.",
    monthlyPriceCents: 24_900,
    currency: "USD",
    limits: { phoneNumbers: 20, monthlyMessages: 200_000, members: 50, contacts: 100_000 },
  },
];

export type LimitMetric = keyof PlanLimits;

export function planByCode(code: PlanCode): PlanDefinition {
  const plan = PLANS.find((item) => item.code === code);
  if (!plan) {
    throw new Error(`Unknown plan: ${code}`);
  }
  return plan;
}

export function isPlanCode(value: string): value is PlanCode {
  return (planCodes as readonly string[]).includes(value);
}

export function evaluateLimit(
  code: PlanCode,
  metric: LimitMetric,
  used: number,
): { allowed: boolean; limit: number; remaining: number } {
  const limit = planByCode(code).limits[metric];
  const remaining = Math.max(limit - used, 0);
  return { allowed: used < limit, limit, remaining };
}

export type UpgradeDecision =
  | { type: "unchanged" }
  | { type: "switch_free" }
  | { type: "provider_missing" }
  | { type: "payment_required" };

export function decidePlanChange(input: {
  current: PlanCode;
  target: PlanCode;
  providerConfigured: boolean;
}): UpgradeDecision {
  if (input.current === input.target) {
    return { type: "unchanged" };
  }
  if (input.target === "FREE") {
    return { type: "switch_free" };
  }
  if (!input.providerConfigured) {
    return { type: "provider_missing" };
  }
  return { type: "payment_required" };
}

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}
