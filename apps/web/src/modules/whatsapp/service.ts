import "server-only";
import { getPrisma } from "@chatflow/database";
import { AppError } from "@/lib/action";
import { recordAudit } from "@/modules/audit/service";

export async function listWhatsAppAccounts(organizationId: string) {
  return getPrisma().whatsAppAccount.findMany({
    where: { organizationId, deletedAt: null },
    include: { phoneNumbers: { orderBy: { createdAt: "asc" } }, oauthConnection: { select: { expiresAt: true, scopes: true, keyVersion: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function disconnectWhatsAppAccount(organizationId: string, userId: string, accountId: string) {
  const result = await getPrisma().whatsAppAccount.updateMany({
    where: { id: accountId, organizationId, deletedAt: null },
    data: { status: "DISCONNECTED" },
  });
  if (result.count !== 1) {
    throw new AppError("NOT_FOUND", "That WhatsApp account is not in this organisation.");
  }
  await getPrisma().whatsAppPhoneNumber.updateMany({
    where: { whatsAppAccountId: accountId, organizationId },
    data: { status: "DISCONNECTED" },
  });
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "whatsapp.disconnected",
    entityType: "whatsapp_account",
    entityId: accountId,
    metadata: { metaRevoke: false },
  });
}
