import "server-only";
import { apiKeyByHash, enterTenant, generateApiKey, generateWebhookSecret, getPrisma, hashSecret } from "@chatflow/database";
import { createApiKeySchema, webhookEndpointSchema, type ApiKeyScope } from "@chatflow/shared";
import { AppError } from "@/lib/action";
import { recordAudit } from "@/modules/audit/service";
import { currentUsageWindow, incrementUsage } from "@/modules/billing/service";

export async function listApiKeys(organizationId: string) {
  return getPrisma().apiKey.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      prefix: true,
      lastFour: true,
      scopes: true,
      lastUsedAt: true,
      revokedAt: true,
      createdAt: true,
    },
  });
}

export async function createApiKey(organizationId: string, userId: string, formData: FormData) {
  const scopes = formData.getAll("scopes").map(String);
  const parsed = createApiKeySchema.safeParse({ name: formData.get("name"), scopes });
  if (!parsed.success) {
    throw new AppError("VALIDATION", "Name the key and choose at least one permission.");
  }
  const generated = generateApiKey();
  const key = await getPrisma().apiKey.create({
    data: {
      organizationId,
      name: parsed.data.name,
      prefix: generated.prefix,
      lastFour: generated.lastFour,
      keyHash: generated.hash,
      scopes: parsed.data.scopes,
      createdById: userId,
    },
  });
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "api_key.created",
    entityType: "api_key",
    entityId: key.id,
    metadata: { prefix: generated.prefix, scopes: parsed.data.scopes },
  });
  return generated.raw;
}

export async function revokeApiKey(organizationId: string, userId: string, id: string) {
  const result = await getPrisma().apiKey.updateMany({
    where: { id, organizationId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (result.count !== 1) {
    throw new AppError("NOT_FOUND", "Active API key not found in this organisation.");
  }
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "api_key.revoked",
    entityType: "api_key",
    entityId: id,
  });
}

export async function listWebhooks(organizationId: string) {
  return getPrisma().webhookEndpoint.findMany({
    where: { organizationId, deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      url: true,
      description: true,
      events: true,
      secretPrefix: true,
      enabled: true,
      createdAt: true,
    },
  });
}

export async function createWebhook(organizationId: string, userId: string, formData: FormData) {
  const parsed = webhookEndpointSchema.safeParse({
    url: formData.get("url"),
    description: String(formData.get("description") ?? ""),
    events: formData.getAll("events").map(String),
  });
  if (!parsed.success) {
    throw new AppError("VALIDATION", "Enter an https URL and choose at least one event.");
  }
  const secret = generateWebhookSecret();
  const endpoint = await getPrisma().webhookEndpoint.create({
    data: {
      organizationId,
      url: parsed.data.url,
      description: parsed.data.description,
      events: parsed.data.events,
      secretHash: secret.hash,
      secretPrefix: secret.prefix,
    },
  });
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "webhook.created",
    entityType: "webhook_endpoint",
    entityId: endpoint.id,
  });
  return secret.raw;
}

export async function setWebhookEnabled(organizationId: string, id: string, enabled: boolean) {
  const result = await getPrisma().webhookEndpoint.updateMany({
    where: { id, organizationId, deletedAt: null },
    data: { enabled },
  });
  if (result.count !== 1) {
    throw new AppError("NOT_FOUND", "Webhook not found in this organisation.");
  }
}

export async function apiRequestCount(organizationId: string): Promise<number> {
  const { start } = currentUsageWindow();
  const record = await getPrisma().usageRecord.findUnique({
    where: { organizationId_metric_periodStart: { organizationId, metric: "api_requests", periodStart: start } },
  });
  return record?.quantity ?? 0;
}

export async function authenticateApiKey(request: Request, scope: ApiKeyScope) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  if (!token.startsWith("cf_live_")) {
    return null;
  }
  const key = await apiKeyByHash(hashSecret(token));
  if (!key || key.revoked_at || !key.scopes.includes(scope)) {
    return null;
  }
  enterTenant({ userId: key.created_by_id, organizationId: key.organization_id });
  const organization = await getPrisma().organization.findFirst({
    where: { id: key.organization_id, deletedAt: null },
  });
  if (!organization) {
    return null;
  }
  await getPrisma().apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } });
  await incrementUsage(key.organization_id, "api_requests");
  return { organizationId: key.organization_id, scopes: key.scopes, actorId: key.created_by_id };
}
