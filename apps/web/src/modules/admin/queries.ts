import "server-only";
import { getAdminPrisma } from "@chatflow/database";
import { requirePlatformAdmin } from "@/modules/auth/session";

async function privileged(action: string) {
  const session = await requirePlatformAdmin();
  await getAdminPrisma().auditLog.create({
    data: {
      actorId: session.profile.id,
      action,
      entityType: "platform",
      metadata: {},
    },
  });
  return getAdminPrisma();
}

export async function getPlatformOverview() {
  const prisma = await privileged("platform.overview_read");
  const [users, organizations, activeSubscriptions, numbers, messages, plans, subscriptions, audits] = await Promise.all([
    prisma.userProfile.count({ where: { deletedAt: null } }),
    prisma.organization.count({ where: { deletedAt: null } }),
    prisma.subscription.count({ where: { status: "ACTIVE" } }),
    prisma.whatsAppPhoneNumber.count(),
    prisma.message.count(),
    prisma.plan.findMany({ orderBy: { monthlyPriceCents: "asc" } }),
    prisma.subscription.findMany({ include: { plan: true } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { actor: { select: { email: true } }, organization: { select: { name: true, slug: true } } },
    }),
  ]);
  const distribution = plans.map((plan) => ({
    code: plan.code,
    name: plan.name,
    count: subscriptions.filter((subscription) => subscription.planId === plan.id).length,
  }));
  return { users, organizations, activeSubscriptions, numbers, messages, distribution, audits };
}

export async function listOrganizations() {
  return (await privileged("platform.organizations_read")).organization.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { members: true, contacts: true, phoneNumbers: true } },
      subscription: { include: { plan: true } },
    },
  });
}

export async function listUsers() {
  return (await privileged("platform.users_read")).userProfile.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { memberships: true } }, memberships: { include: { organization: true } } },
  });
}

export async function listSubscriptions() {
  return (await privileged("platform.subscriptions_read")).subscription.findMany({
    orderBy: { createdAt: "desc" },
    include: { plan: true, organization: true },
  });
}

export async function listUsage() {
  return (await privileged("platform.usage_read")).usageRecord.findMany({
    orderBy: { periodStart: "desc" },
    take: 50,
    include: { organization: { select: { name: true } } },
  });
}

export async function listAuditLogs() {
  return (await privileged("platform.audit_read")).auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { actor: { select: { email: true } }, organization: { select: { name: true } } },
  });
}
