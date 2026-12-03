import "server-only";
import { getAdminPrisma, getPrisma, type Prisma } from "@chatflow/database";
import { PLANS, isPlanCode, type PlanCode } from "@chatflow/shared";

type PlanWriter = {
  plan: {
    upsert(args: Prisma.PlanUpsertArgs): Promise<unknown>;
  };
};

export async function ensurePlans(client: PlanWriter = getAdminPrisma()): Promise<void> {
  for (const plan of PLANS) {
    await client.plan.upsert({
      where: { code: plan.code },
      update: {
        name: plan.name,
        description: plan.description,
        monthlyPriceCents: plan.monthlyPriceCents,
        currency: plan.currency,
        limits: plan.limits,
        active: true,
      },
      create: {
        code: plan.code,
        name: plan.name,
        description: plan.description,
        monthlyPriceCents: plan.monthlyPriceCents,
        currency: plan.currency,
        limits: plan.limits,
        active: true,
      },
    });
  }
}

export function currentUsageWindow(now = new Date()): { start: Date; end: Date } {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { start, end };
}

export async function currentPlanCode(organizationId: string): Promise<PlanCode> {
  const subscription = await getPrisma().subscription.findUnique({
    where: { organizationId },
    include: { plan: true },
  });
  const code = subscription?.plan.code;
  if (code && isPlanCode(code)) {
    return code;
  }
  return "FREE";
}

export async function incrementUsage(organizationId: string, metric: string): Promise<void> {
  const { start, end } = currentUsageWindow();
  await getPrisma().usageRecord.upsert({
    where: {
      organizationId_metric_periodStart: {
        organizationId,
        metric,
        periodStart: start,
      },
    },
    update: { quantity: { increment: 1 } },
    create: {
      organizationId,
      metric,
      quantity: 1,
      periodStart: start,
      periodEnd: end,
    },
  });
}
