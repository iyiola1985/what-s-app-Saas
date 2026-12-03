import "server-only";
import { enterTenant, generateInvitationToken, getPrisma, hashSecret, invitationByTokenHash, profileIdForEmail, slugIsTaken } from "@chatflow/database";
import { createOrganizationSchema, evaluateLimit, invitationSchema, isPlanCode } from "@chatflow/shared";
import { AppError } from "@/lib/action";
import { appUrl } from "@/lib/env";
import { recordAudit } from "@/modules/audit/service";
import { ensurePlans } from "@/modules/billing/service";
import type { z } from "zod";

type OrganizationInput = z.infer<typeof createOrganizationSchema>;

export async function createOrganization(input: OrganizationInput, userId: string) {
  const prisma = getPrisma();
  await ensurePlans();
  const free = await prisma.plan.findUnique({ where: { code: "FREE" } });
  if (!free) {
    throw new AppError("PLAN_MISSING", "The Free plan is not available. Seed the database and try again.");
  }
  if (await slugIsTaken(input.slug)) {
    throw new AppError("SLUG_TAKEN", "That organisation slug is already in use.");
  }
  const start = new Date();
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const id = crypto.randomUUID();
  enterTenant({ userId, organizationId: id });

  const organization = await prisma.organization.create({
    data: {
      id,
      name: input.name,
      slug: input.slug,
      country: input.country,
      timezone: input.timezone,
      currency: input.currency,
      members: { create: { userId, role: "OWNER" } },
      subscription: {
        create: {
          planId: free.id,
          status: "ACTIVE",
          currentPeriodStart: start,
          currentPeriodEnd: end,
        },
      },
    },
  });

  await recordAudit({
    organizationId: organization.id,
    actorId: userId,
    action: "organization.created",
    entityType: "organization",
    entityId: organization.id,
  });
  return organization;
}

export async function updateOrganization(organizationId: string, userId: string, input: OrganizationInput) {
  const prisma = getPrisma();
  const existing = await prisma.organization.findFirst({ where: { id: organizationId, deletedAt: null } });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Organisation not found.");
  }
  if (existing.slug !== input.slug && (await slugIsTaken(input.slug))) {
    throw new AppError("SLUG_TAKEN", "That organisation slug is already in use.");
  }
  const organization = await prisma.organization.update({
    where: { id: organizationId },
    data: input,
  });
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "organization.updated",
    entityType: "organization",
    entityId: organizationId,
  });
  return organization;
}

export async function inviteMember(input: {
  organizationId: string;
  actorId: string;
  email: string;
  role: z.infer<typeof invitationSchema>["role"];
}) {
  const parsed = invitationSchema.parse(input);
  const prisma = getPrisma();
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId: input.organizationId },
    include: { plan: true },
  });
  const planCode = subscription && isPlanCode(subscription.plan.code) ? subscription.plan.code : "FREE";
  const members = await prisma.organizationMember.count({ where: { organizationId: input.organizationId } });
  const pending = await prisma.invitation.count({
    where: { organizationId: input.organizationId, status: "PENDING", expiresAt: { gt: new Date() } },
  });
  const limit = evaluateLimit(planCode, "members", members + pending);
  if (!limit.allowed) {
    throw new AppError("LIMIT", `The ${planCode} plan allows ${limit.limit} members, including pending invitations.`);
  }
  const email = parsed.email.toLowerCase();
  const existingUserId = await profileIdForEmail(email);
  if (existingUserId) {
    const already = await prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: input.organizationId, userId: existingUserId } },
    });
    if (already) {
      throw new AppError("ALREADY_MEMBER", "That person is already in the organisation.");
    }
  }
  const token = generateInvitationToken();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
  await prisma.invitation.create({
    data: {
      organizationId: input.organizationId,
      email,
      role: parsed.role,
      tokenHash: token.hash,
      expiresAt,
      invitedById: input.actorId,
    },
  });
  await recordAudit({
    organizationId: input.organizationId,
    actorId: input.actorId,
    action: "member.invited",
    entityType: "invitation",
    metadata: { email, role: parsed.role },
  });
  return {
    link: `${appUrl()}/invite/${token.raw}`,
    emailDelivery: "Email delivery is not configured. Share this invitation link directly. It is shown once.",
  };
}

export async function acceptInvitation(rawToken: string, userId: string, email: string) {
  const invitation = await invitationByTokenHash(hashSecret(rawToken));
  if (!invitation || invitation.status !== "PENDING" || invitation.expires_at < new Date()) {
    throw new AppError("INVITE_INVALID", "This invitation is no longer valid.");
  }
  if (invitation.email.toLowerCase() !== email.toLowerCase()) {
    throw new AppError("INVITE_EMAIL", "Sign in with the email address that received the invitation.");
  }
  enterTenant({ userId, organizationId: invitation.organization_id });
  const prisma = getPrisma();
  const existing = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId: invitation.organization_id, userId } },
  });
  if (!existing) {
    await prisma.organizationMember.create({
      data: { organizationId: invitation.organization_id, userId, role: invitation.role },
    });
  }
  await prisma.invitation.update({
    where: { id: invitation.id },
    data: { status: "ACCEPTED", acceptedById: userId },
  });
  await recordAudit({
    organizationId: invitation.organization_id,
    actorId: userId,
    action: "member.joined",
    entityType: "organization_member",
    entityId: userId,
  });
  return invitation.organization_id;
}
