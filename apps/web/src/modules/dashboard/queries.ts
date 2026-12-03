import "server-only";
import { getPrisma } from "@chatflow/database";
import { planByCode } from "@chatflow/shared";
import { currentPlanCode, currentUsageWindow } from "@/modules/billing/service";

const sent = ["SENT", "DELIVERED", "READ"] as const;

export async function getDashboardSummary(organizationId: string) {
  const prisma = getPrisma();
  const { start, end } = currentUsageWindow();
  const [total, sentCount, delivered, read, failed, numbers, accounts, contacts, conversationCount, campaignCount, activeCampaigns, conversations, campaigns, plan, monthlyMessages] =
    await Promise.all([
      prisma.message.count({ where: { organizationId } }),
      prisma.message.count({ where: { organizationId, direction: "OUTBOUND", status: { in: [...sent] } } }),
      prisma.message.count({ where: { organizationId, status: { in: ["DELIVERED", "READ"] } } }),
      prisma.message.count({ where: { organizationId, status: "READ" } }),
      prisma.message.count({ where: { organizationId, status: "FAILED" } }),
      prisma.whatsAppPhoneNumber.count({ where: { organizationId, status: "CONNECTED" } }),
      prisma.whatsAppAccount.count({ where: { organizationId, deletedAt: null, status: "CONNECTED" } }),
      prisma.contact.count({ where: { organizationId, deletedAt: null } }),
      prisma.conversation.count({ where: { organizationId } }),
      prisma.campaign.count({ where: { organizationId, deletedAt: null } }),
      prisma.campaign.count({ where: { organizationId, deletedAt: null, status: { in: ["SCHEDULED", "RUNNING"] } } }),
      prisma.conversation.findMany({
        where: { organizationId },
        orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
        take: 5,
        include: { contact: true, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
      }),
      prisma.campaign.findMany({
        where: { organizationId, deletedAt: null },
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: { _count: { select: { recipients: true } } },
      }),
      currentPlanCode(organizationId),
      prisma.message.count({
        where: { organizationId, direction: "OUTBOUND", createdAt: { gte: start, lt: end } },
      }),
    ]);
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    include: { plan: true },
  });
  const limits = planByCode(plan).limits;
  return {
    total,
    sent: sentCount,
    delivered,
    read,
    failed,
    numbers,
    accounts,
    contacts,
    conversationCount,
    campaignCount,
    activeCampaigns,
    conversations,
    campaigns,
    plan,
    limits,
    monthlyMessages,
    periodStart: start,
    periodEnd: end,
    subscription,
    hasRecords: total + contacts + conversationCount + campaignCount > 0,
  };
}
