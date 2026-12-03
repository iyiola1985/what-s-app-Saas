import "server-only";
import { getPrisma } from "@chatflow/database";
import { campaignInputSchema, contactLookupWhere, nextCampaignStatus, requireTenantRecord, type CampaignStatus } from "@chatflow/shared";
import { AppError } from "@/lib/action";
import { recordAudit } from "@/modules/audit/service";

export async function listCampaigns(organizationId: string, status?: string) {
  return getPrisma().campaign.findMany({
    where: {
      organizationId,
      deletedAt: null,
      ...(status ? { status: status as CampaignStatus } : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { recipients: true } } },
  });
}

export async function getCampaign(organizationId: string, id: string) {
  const campaign = await getPrisma().campaign.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: {
      recipients: { include: { contact: true }, orderBy: { createdAt: "desc" } },
      createdBy: { select: { fullName: true, email: true } },
    },
  });
  return requireTenantRecord(campaign, organizationId);
}

export async function createCampaign(organizationId: string, userId: string, formData: FormData) {
  const parsed = campaignInputSchema.safeParse({
    name: formData.get("name"),
    body: String(formData.get("body") ?? ""),
    scheduledAt: String(formData.get("scheduledAt") ?? "") || undefined,
  });
  if (!parsed.success) {
    throw new AppError("VALIDATION", "Give the campaign a name.");
  }
  let scheduledAt: Date | null = null;
  if (parsed.data.scheduledAt) {
    scheduledAt = new Date(parsed.data.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) {
      throw new AppError("SCHEDULE", "The schedule is not a valid date.");
    }
  }
  const campaign = await getPrisma().campaign.create({
    data: {
      organizationId,
      name: parsed.data.name,
      body: parsed.data.body,
      scheduledAt,
      status: "DRAFT",
      createdById: userId,
    },
  });
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "campaign.created",
    entityType: "campaign",
    entityId: campaign.id,
  });
  return campaign;
}

export async function changeCampaignStatus(
  organizationId: string,
  userId: string,
  id: string,
  target: CampaignStatus,
) {
  const campaign = await getCampaign(organizationId, id);
  if (!campaign) {
    throw new AppError("NOT_FOUND", "Campaign not found.");
  }
  const decision = nextCampaignStatus(campaign.status, target);
  if (!decision.ok) {
    throw new AppError("STATUS", decision.message);
  }
  if (target === "SCHEDULED" && (!campaign.scheduledAt || campaign.scheduledAt.getTime() < Date.now())) {
    throw new AppError("SCHEDULE", "Set a future send time before scheduling. Scheduling does not send messages.");
  }
  const result = await getPrisma().campaign.updateMany({
    where: { id, organizationId, deletedAt: null },
    data: { status: target },
  });
  if (result.count !== 1) {
    throw new AppError("NOT_FOUND", "Campaign not found.");
  }
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "campaign.status_changed",
    entityType: "campaign",
    entityId: id,
    metadata: { from: campaign.status, to: target },
  });
}

export async function addCampaignRecipient(organizationId: string, userId: string, campaignId: string, contactId: string) {
  const prisma = getPrisma();
  const campaign = await getCampaign(organizationId, campaignId);
  if (!campaign) {
    throw new AppError("NOT_FOUND", "Campaign not found.");
  }
  if (campaign.status !== "DRAFT" && campaign.status !== "SCHEDULED") {
    throw new AppError("STATUS", "Recipients can only be added to a draft or scheduled campaign.");
  }
  const contact = requireTenantRecord(
    await prisma.contact.findFirst({ where: contactLookupWhere(organizationId, contactId) }),
    organizationId,
  );
  if (!contact) {
    throw new AppError("NOT_FOUND", "Contact not found in this organisation.");
  }
  if (contact.optInStatus === "OPTED_OUT") {
    throw new AppError("OPT_OUT", "This contact has opted out and cannot be added to a campaign.");
  }
  await prisma.campaignRecipient.upsert({
    where: { campaignId_contactId: { campaignId, contactId } },
    update: {},
    create: { organizationId, campaignId, contactId, status: "PENDING" },
  });
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "campaign.recipient_added",
    entityType: "campaign",
    entityId: campaignId,
    metadata: { contactId, optInStatus: contact.optInStatus },
  });
}

export async function updateCampaign(organizationId: string, userId: string, id: string, formData: FormData) {
  const parsed = campaignInputSchema.safeParse({
    name: formData.get("name"),
    body: String(formData.get("body") ?? ""),
    scheduledAt: String(formData.get("scheduledAt") ?? "") || undefined,
  });
  if (!parsed.success) {
    throw new AppError("VALIDATION", "Give the campaign a name.");
  }
  const campaign = await getCampaign(organizationId, id);
  if (!campaign) {
    throw new AppError("NOT_FOUND", "Campaign not found.");
  }
  if (campaign.status !== "DRAFT") {
    throw new AppError("STATUS", "Only a draft can be edited.");
  }
  let scheduledAt: Date | null = null;
  if (parsed.data.scheduledAt) {
    scheduledAt = new Date(parsed.data.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) {
      throw new AppError("SCHEDULE", "The schedule is not a valid date.");
    }
  }
  const result = await getPrisma().campaign.updateMany({
    where: { id, organizationId, deletedAt: null, status: "DRAFT" },
    data: {
      name: parsed.data.name,
      body: parsed.data.body,
      scheduledAt,
    },
  });
  if (result.count !== 1) {
    throw new AppError("NOT_FOUND", "Campaign not found.");
  }
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "campaign.updated",
    entityType: "campaign",
    entityId: id,
  });
}

export async function deleteDraftCampaign(organizationId: string, userId: string, id: string) {
  const result = await getPrisma().campaign.updateMany({
    where: { id, organizationId, deletedAt: null, status: "DRAFT" },
    data: { deletedAt: new Date() },
  });
  if (result.count !== 1) {
    throw new AppError("STATUS", "Only a draft in this organisation can be deleted.");
  }
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "campaign.deleted",
    entityType: "campaign",
    entityId: id,
  });
}
