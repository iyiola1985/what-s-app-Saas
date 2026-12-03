import "server-only";
import { Prisma, bindTenant, decryptString, encryptString, enterTenant, getPrisma, phoneRoute, runBound } from "@chatflow/database";
import { normalizePhone } from "@chatflow/shared";
import { AppError } from "@/lib/action";
import { recordAudit } from "@/modules/audit/service";
import { createGraphClient, inspectCloudNumber, postTextMessage, type GraphClient } from "@/modules/whatsapp/graph";
import {
  applyWebhookEvents,
  graphConfig,
  metaDigits,
  nextStoredStatus,
  parseWebhookPayload,
  sendRateDecision,
  serverTestCredentials,
  verifyMetaSignature,
  webhookConfig,
  type ConnectionMode,
  type WebhookEvent,
  type WebhookMessageEvent,
  type WebhookStatusEvent,
} from "@/modules/whatsapp/protocol";

function isUniqueConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function graphClient(): { client: GraphClient; version: string; encryptionKey: string } {
  const config = graphConfig();
  if (!config.ok) {
    throw new AppError("META_CONFIG", `WhatsApp Cloud API is not configured. Missing ${config.missing.join(", ")}.`);
  }
  return { client: createGraphClient(config.version), version: config.version, encryptionKey: config.encryptionKey };
}

async function tokenForAccount(organizationId: string, oauthConnectionId: string | null): Promise<string> {
  const config = graphConfig();
  if (!config.ok) {
    throw new AppError("META_CONFIG", `WhatsApp Cloud API is not configured. Missing ${config.missing.join(", ")}.`);
  }
  if (!oauthConnectionId) {
    throw new AppError("NOT_CONNECTED", "This account has no stored credential. Connect it again.");
  }
  const connection = await getPrisma().oAuthConnection.findFirst({
    where: { id: oauthConnectionId, organizationId, provider: "META" },
  });
  if (!connection?.accessTokenCiphertext || !connection.accessTokenIv || !connection.accessTokenTag) {
    throw new AppError("NOT_CONNECTED", "The stored WhatsApp credential is empty. Connect the number again.");
  }
  try {
    return decryptString(
      {
        ciphertext: connection.accessTokenCiphertext,
        iv: connection.accessTokenIv,
        tag: connection.accessTokenTag,
        keyVersion: connection.keyVersion,
      },
      config.encryptionKey,
    );
  } catch {
    throw new AppError("NOT_CONNECTED", "The stored WhatsApp credential could not be decrypted. Check CREDENTIAL_ENCRYPTION_KEY and connect again.");
  }
}

export async function connectCloudAccount(input: {
  organizationId: string;
  userId: string;
  accessToken: string;
  wabaId: string;
  phoneNumberId: string;
  connectionMode: ConnectionMode;
  client?: GraphClient;
}) {
  const runtime = graphClient();
  const client = input.client ?? runtime.client;
  const inspected = await inspectCloudNumber(client, input.accessToken, input.wabaId, input.phoneNumberId);
  if (!inspected.ok) {
    throw new AppError("META_REJECTED", inspected.message);
  }
  const route = await phoneRoute(input.phoneNumberId);
  if (route && route.organization_id !== input.organizationId) {
    throw new AppError("NUMBER_TAKEN", "That phone number is already linked to another organisation.");
  }
  const taken = route
    ? await getPrisma().whatsAppPhoneNumber.findFirst({
        where: { id: route.phone_row_id, organizationId: input.organizationId },
      })
    : null;
  const encrypted = encryptString(input.accessToken, runtime.encryptionKey);
  const checkedAt = new Date();
  const account = await getPrisma().$transaction((tx) => runBound(async () => {
    await bindTenant(tx, input.organizationId, input.userId);
    const oauth = await tx.oAuthConnection.upsert({
      where: {
        organizationId_provider_externalId: {
          organizationId: input.organizationId,
          provider: "META",
          externalId: input.wabaId,
        },
      },
      update: {
        accessTokenCiphertext: encrypted.ciphertext,
        accessTokenIv: encrypted.iv,
        accessTokenTag: encrypted.tag,
        keyVersion: encrypted.keyVersion,
        scopes: ["whatsapp_business_messaging"],
      },
      create: {
        organizationId: input.organizationId,
        provider: "META",
        externalId: input.wabaId,
        accessTokenCiphertext: encrypted.ciphertext,
        accessTokenIv: encrypted.iv,
        accessTokenTag: encrypted.tag,
        keyVersion: encrypted.keyVersion,
        scopes: ["whatsapp_business_messaging"],
      },
    });
    const existingAccount = await tx.whatsAppAccount.findFirst({
      where: { organizationId: input.organizationId, wabaId: input.wabaId, deletedAt: null },
    });
    const savedAccount = existingAccount
      ? await tx.whatsAppAccount.update({
          where: { id: existingAccount.id },
          data: {
            oauthConnectionId: oauth.id,
            name: inspected.account.name,
            businessName: inspected.account.name,
            status: "CONNECTED",
            lastCheckedAt: checkedAt,
            metadata: { connectionMode: input.connectionMode, graphApiVersion: runtime.version },
          },
        })
      : await tx.whatsAppAccount.create({
          data: {
            organizationId: input.organizationId,
            oauthConnectionId: oauth.id,
            wabaId: input.wabaId,
            name: inspected.account.name,
            businessName: inspected.account.name,
            status: "CONNECTED",
            lastCheckedAt: checkedAt,
            metadata: { connectionMode: input.connectionMode, graphApiVersion: runtime.version },
          },
        });
    if (taken) {
      await tx.whatsAppPhoneNumber.update({
        where: { id: taken.id },
        data: {
          whatsAppAccountId: savedAccount.id,
          displayNumber: inspected.phone.displayNumber,
          verifiedName: inspected.phone.verifiedName,
          qualityRating: inspected.phone.qualityRating,
          status: "CONNECTED",
        },
      });
    } else {
      await tx.whatsAppPhoneNumber.create({
        data: {
          organizationId: input.organizationId,
          whatsAppAccountId: savedAccount.id,
          phoneNumberId: inspected.phone.id,
          displayNumber: inspected.phone.displayNumber,
          verifiedName: inspected.phone.verifiedName,
          qualityRating: inspected.phone.qualityRating,
          status: "CONNECTED",
        },
      });
    }
    return savedAccount;
  }));
  await recordAudit({
    organizationId: input.organizationId,
    actorId: input.userId,
    action: "whatsapp.connected",
    entityType: "whatsapp_account",
    entityId: account.id,
    metadata: { wabaId: input.wabaId, phoneNumberId: input.phoneNumberId, connectionMode: input.connectionMode },
  });
  return account;
}

export async function connectServerTestAccount(organizationId: string, userId: string) {
  const credentials = serverTestCredentials();
  if (!credentials.configured) {
    throw new AppError("META_CONFIG", `Server test credentials are missing: ${credentials.missing.join(", ")}.`);
  }
  return connectCloudAccount({
    organizationId,
    userId,
    accessToken: credentials.accessToken,
    wabaId: credentials.wabaId,
    phoneNumberId: credentials.phoneNumberId,
    connectionMode: "test",
  });
}

export async function recheckCloudAccount(organizationId: string, userId: string, accountId: string) {
  const account = await getPrisma().whatsAppAccount.findFirst({
    where: { id: accountId, organizationId, deletedAt: null },
    include: { phoneNumbers: true },
  });
  if (!account?.wabaId) {
    throw new AppError("NOT_FOUND", "WhatsApp account not found in this organisation.");
  }
  const phone = account.phoneNumbers.find((item) => item.phoneNumberId);
  if (!phone?.phoneNumberId) {
    throw new AppError("NOT_CONNECTED", "This account has no phone number id to check.");
  }
  const token = await tokenForAccount(organizationId, account.oauthConnectionId);
  const runtime = graphClient();
  const inspected = await inspectCloudNumber(runtime.client, token, account.wabaId, phone.phoneNumberId);
  if (!inspected.ok) {
    await getPrisma().whatsAppAccount.updateMany({
      where: { id: account.id, organizationId },
      data: { status: "ERROR" },
    });
    throw new AppError("META_REJECTED", inspected.message);
  }
  const checkedAt = new Date();
  await getPrisma().$transaction((tx) => runBound(async () => {
    await bindTenant(tx, organizationId, userId);
    await tx.whatsAppAccount.updateMany({
      where: { id: account.id, organizationId },
      data: {
        status: "CONNECTED",
        name: inspected.account.name,
        businessName: inspected.account.name,
        lastCheckedAt: checkedAt,
        metadata: { connectionMode: account.metadata && typeof account.metadata === "object" && "connectionMode" in account.metadata ? (account.metadata as { connectionMode: ConnectionMode }).connectionMode : "test", graphApiVersion: runtime.version },
      },
    });
    await tx.whatsAppPhoneNumber.updateMany({
      where: { id: phone.id, organizationId },
      data: {
        status: "CONNECTED",
        displayNumber: inspected.phone.displayNumber,
        verifiedName: inspected.phone.verifiedName,
        qualityRating: inspected.phone.qualityRating,
      },
    });
  }));
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "whatsapp.checked",
    entityType: "whatsapp_account",
    entityId: account.id,
  });
}

export async function sendCloudText(input: {
  organizationId: string;
  userId: string;
  phoneNumberRecordId: string;
  to: string;
  body: string;
  country?: string;
  conversationId?: string;
}) {
  const runtime = graphClient();
  const phone = normalizePhone(input.to, input.country);
  if (!phone) {
    throw new AppError("PHONE", "Enter a valid recipient phone number in international format.");
  }
  const body = input.body.trim();
  if (body.length < 1 || body.length > 4096) {
    throw new AppError("VALIDATION", "The message must be between 1 and 4096 characters.");
  }
  const number = await getPrisma().whatsAppPhoneNumber.findFirst({
    where: {
      id: input.phoneNumberRecordId,
      organizationId: input.organizationId,
      status: "CONNECTED",
      whatsAppAccount: { organizationId: input.organizationId, status: "CONNECTED", deletedAt: null },
    },
    include: { whatsAppAccount: true },
  });
  if (!number?.phoneNumberId || !number.whatsAppAccount.oauthConnectionId) {
    throw new AppError("NOT_CONNECTED", "Choose a WhatsApp number that Meta has confirmed for this organisation.");
  }
  const since = new Date(Date.now() - 60_000);
  const recent = await getPrisma().message.count({
    where: { organizationId: input.organizationId, direction: "OUTBOUND", createdAt: { gte: since } },
  });
  if (sendRateDecision(recent) === "blocked") {
    throw new AppError("RATE_LIMIT", "This organisation has reached the test send limit of 10 messages per minute.");
  }
  const token = await tokenForAccount(input.organizationId, number.whatsAppAccount.oauthConnectionId);
  const queued = await getPrisma().$transaction((tx) => runBound(async () => {
    await bindTenant(tx, input.organizationId, input.userId);
    const contact = await tx.contact.upsert({
      where: { organizationId_phoneE164: { organizationId: input.organizationId, phoneE164: phone.e164 } },
      update: {},
      create: {
        organizationId: input.organizationId,
        phoneE164: phone.e164,
        countryCode: phone.countryCallingCode,
        optInStatus: "UNKNOWN",
      },
    });
    let conversationId = input.conversationId;
    if (conversationId) {
      const conversation = await tx.conversation.findFirst({
        where: { id: conversationId, organizationId: input.organizationId, contactId: contact.id },
      });
      if (!conversation) {
        throw new AppError("NOT_FOUND", "That conversation is not in this organisation.");
      }
    } else {
      const existing = await tx.conversation.findFirst({
        where: { organizationId: input.organizationId, contactId: contact.id, whatsAppPhoneNumberId: number.id },
        orderBy: { createdAt: "desc" },
      });
      conversationId = existing
        ? existing.id
        : (
            await tx.conversation.create({
              data: {
                organizationId: input.organizationId,
                contactId: contact.id,
                whatsAppPhoneNumberId: number.id,
                lastMessageAt: new Date(),
              },
            })
          ).id;
    }
    return tx.message.create({
      data: {
        organizationId: input.organizationId,
        conversationId,
        direction: "OUTBOUND",
        status: "QUEUED",
        body,
      },
    });
  }));
  const sent = await postTextMessage(runtime.client, token, number.phoneNumberId, metaDigits(phone.e164), body);
  if (!sent.ok) {
    await getPrisma().message.updateMany({
      where: { id: queued.id, organizationId: input.organizationId },
      data: { status: "FAILED", failureReason: sent.message },
    });
    throw new AppError("META_REJECTED", sent.message);
  }
  await getPrisma().message.updateMany({
    where: { id: queued.id, organizationId: input.organizationId },
    data: { status: "SENT", providerMessageId: sent.providerMessageId, sentAt: new Date() },
  });
  await getPrisma().conversation.updateMany({
    where: { id: queued.conversationId, organizationId: input.organizationId },
    data: { lastMessageAt: new Date(), whatsAppPhoneNumberId: number.id },
  });
  await recordAudit({
    organizationId: input.organizationId,
    actorId: input.userId,
    action: "whatsapp.message_sent",
    entityType: "message",
    entityId: queued.id,
    metadata: { providerMessageId: sent.providerMessageId },
  });
  return { messageId: queued.id, providerMessageId: sent.providerMessageId };
}

async function claimAndApply(organizationId: string, event: WebhookEvent): Promise<"ok" | "duplicate" | "retry"> {
  try {
    await getPrisma().$transaction((tx) => runBound(async () => {
      await bindTenant(tx, organizationId, "");
      await tx.metaWebhookReceipt.create({
        data: { organizationId, dedupeKey: event.dedupeKey },
      });
      if (event.kind === "message") {
        await storeInbound(tx as Prisma.TransactionClient, organizationId, event);
      } else {
        const applied = await storeStatus(tx as Prisma.TransactionClient, organizationId, event);
        if (!applied) {
          throw new Error("RETRY_STATUS");
        }
      }
    }));
    return "ok";
  } catch (error) {
    if (isUniqueConflict(error)) {
      return "duplicate";
    }
    if (error instanceof Error && error.message === "RETRY_STATUS") {
      return "retry";
    }
    throw error;
  }
}

async function storeInbound(tx: Prisma.TransactionClient, organizationId: string, event: WebhookMessageEvent) {
  const phone = normalizePhone(event.from.startsWith("+") ? event.from : `+${event.from}`);
  const e164 = phone?.e164 ?? `+${event.from.replace(/\D/g, "")}`;
  const contact = await tx.contact.upsert({
    where: { organizationId_phoneE164: { organizationId, phoneE164: e164 } },
    update: {},
    create: {
      organizationId,
      phoneE164: e164,
      countryCode: phone?.countryCallingCode,
      optInStatus: "UNKNOWN",
    },
  });
  const number = await tx.whatsAppPhoneNumber.findFirst({
    where: { organizationId, phoneNumberId: event.phoneNumberId },
  });
  const existingConversation = await tx.conversation.findFirst({
    where: { organizationId, contactId: contact.id, whatsAppPhoneNumberId: number?.id },
    orderBy: { createdAt: "desc" },
  });
  const conversation = existingConversation
    ? existingConversation
    : await tx.conversation.create({
        data: {
          organizationId,
          contactId: contact.id,
          whatsAppPhoneNumberId: number?.id,
          lastMessageAt: event.timestamp,
        },
      });
  try {
    await tx.message.create({
      data: {
        organizationId,
        conversationId: conversation.id,
        direction: "INBOUND",
        status: "DELIVERED",
        body: event.body,
        providerMessageId: event.wamid,
        deliveredAt: event.timestamp,
        createdAt: event.timestamp,
      },
    });
  } catch (error) {
    if (!isUniqueConflict(error)) {
      throw error;
    }
  }
  await tx.conversation.updateMany({
    where: { id: conversation.id, organizationId },
    data: { lastMessageAt: event.timestamp },
  });
}

async function storeStatus(tx: Prisma.TransactionClient, organizationId: string, event: WebhookStatusEvent): Promise<boolean> {
  const message = await tx.message.findFirst({
    where: { organizationId, providerMessageId: event.wamid },
  });
  if (!message) {
    return false;
  }
  const next = nextStoredStatus(message.status, event.status);
  if (!next) {
    return true;
  }
  await tx.message.updateMany({
    where: { id: message.id, organizationId },
    data: {
      status: next,
      sentAt: next === "SENT" ? event.timestamp : message.sentAt,
      deliveredAt: next === "DELIVERED" || next === "READ" ? (message.deliveredAt ?? event.timestamp) : message.deliveredAt,
      readAt: next === "READ" ? event.timestamp : message.readAt,
      failureReason: next === "FAILED" ? event.error : message.failureReason,
    },
  });
  return true;
}

export async function receiveMetaWebhook(rawBody: string, signature: string | null): Promise<{ status: number; body: string }> {
  const config = webhookConfig();
  if (!config.ok) {
    console.info(JSON.stringify({ scope: "whatsapp.webhook", result: "unconfigured" }));
    return { status: 503, body: "Webhook verification is not configured." };
  }
  if (!verifyMetaSignature(rawBody, signature, config.appSecret)) {
    console.info(JSON.stringify({ scope: "whatsapp.webhook", result: "invalid_signature" }));
    return { status: 401, body: "Invalid signature." };
  }
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody) as unknown;
  } catch {
    return { status: 400, body: "Invalid JSON." };
  }
  const events = parseWebhookPayload(payload);
  let retry = false;
  await applyWebhookEvents(events, {
    async claim(event) {
      const number = await phoneRoute(event.phoneNumberId);
      if (!number) {
        console.info(JSON.stringify({ scope: "whatsapp.webhook", result: "unknown_number" }));
        return "duplicate";
      }
      enterTenant({ userId: "", organizationId: number.organization_id });
      const result = await claimAndApply(number.organization_id, event);
      if (result === "retry") {
        retry = true;
        return "duplicate";
      }
      return result === "duplicate" ? "duplicate" : "new";
    },
    async saveMessage() {
      return undefined;
    },
    async saveStatus() {
      return undefined;
    },
  });
  if (retry) {
    return { status: 500, body: "A status update arrived before its message. Meta should retry." };
  }
  return { status: 200, body: "EVENT_RECEIVED" };
}
