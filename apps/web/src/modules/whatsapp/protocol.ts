import { createHmac, timingSafeEqual } from "node:crypto";
import { roleHasPermission, type MemberRole } from "@chatflow/shared";

export const TEST_SEND_LIMIT_PER_MINUTE = 10;

export type ConnectionMode = "test" | "production";

export type CloudMessageStatus = "QUEUED" | "SENT" | "DELIVERED" | "READ" | "FAILED";

export type WebhookMessageEvent = {
  kind: "message";
  phoneNumberId: string;
  wamid: string;
  from: string;
  timestamp: Date;
  body: string;
  dedupeKey: string;
};

export type WebhookStatusEvent = {
  kind: "status";
  phoneNumberId: string;
  wamid: string;
  status: "sent" | "delivered" | "read" | "failed";
  timestamp: Date;
  error: string | null;
  dedupeKey: string;
};

export type WebhookEvent = WebhookMessageEvent | WebhookStatusEvent;

const REQUIRED_GRAPH = ["META_APP_SECRET", "META_GRAPH_API_VERSION", "CREDENTIAL_ENCRYPTION_KEY"] as const;
const TEST_ENV = ["META_TEST_ACCESS_TOKEN", "META_TEST_WABA_ID", "META_TEST_PHONE_NUMBER_ID"] as const;

export function missingNames(names: readonly string[]): string[] {
  return names.filter((name) => !process.env[name]?.trim());
}

export function graphConfig():
  | { ok: true; version: string; appSecret: string; encryptionKey: string }
  | { ok: false; missing: string[] } {
  const version = process.env.META_GRAPH_API_VERSION?.trim() ?? "";
  const appSecret = process.env.META_APP_SECRET?.trim() ?? "";
  const encryptionKey = process.env.CREDENTIAL_ENCRYPTION_KEY?.trim() ?? "";
  const missing = REQUIRED_GRAPH.filter((name) => {
    if (name === "META_GRAPH_API_VERSION") return version.length === 0;
    if (name === "META_APP_SECRET") return appSecret.length === 0;
    return encryptionKey.length === 0;
  });
  if (missing.length > 0) {
    return { ok: false, missing };
  }
  return { ok: true, version, appSecret, encryptionKey };
}

export function webhookConfig():
  | { ok: true; appSecret: string; verifyToken: string }
  | { ok: false; missing: string[] } {
  const appSecret = process.env.META_APP_SECRET?.trim() ?? "";
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN?.trim() ?? "";
  const missing = [
    ...(appSecret ? [] : ["META_APP_SECRET"]),
    ...(verifyToken ? [] : ["META_WEBHOOK_VERIFY_TOKEN"]),
  ];
  if (missing.length > 0) {
    return { ok: false, missing };
  }
  return { ok: true, appSecret, verifyToken };
}

export function serverTestCredentials():
  | { configured: false; missing: string[] }
  | { configured: true; accessToken: string; wabaId: string; phoneNumberId: string } {
  const accessToken = process.env.META_TEST_ACCESS_TOKEN?.trim() ?? "";
  const wabaId = process.env.META_TEST_WABA_ID?.trim() ?? "";
  const phoneNumberId = process.env.META_TEST_PHONE_NUMBER_ID?.trim() ?? "";
  const missing = TEST_ENV.filter((name) => {
    if (name === "META_TEST_ACCESS_TOKEN") return accessToken.length === 0;
    if (name === "META_TEST_WABA_ID") return wabaId.length === 0;
    return phoneNumberId.length === 0;
  });
  if (missing.length > 0) {
    return { configured: false, missing };
  }
  return { configured: true, accessToken, wabaId, phoneNumberId };
}

export function canManageWhatsApp(role: MemberRole): boolean {
  return roleHasPermission(role, "whatsapp:manage");
}

export function canReplyInInbox(role: MemberRole): boolean {
  return roleHasPermission(role, "inbox:reply");
}

export function sendRateDecision(recentOutboundCount: number, limit = TEST_SEND_LIMIT_PER_MINUTE): "allowed" | "blocked" {
  return recentOutboundCount >= limit ? "blocked" : "allowed";
}

export function verifyMetaSignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header?.startsWith("sha256=")) {
    return false;
  }
  const provided = header.slice("sha256=".length);
  if (!/^[0-9a-f]{64}$/i.test(provided)) {
    return false;
  }
  const expected = createHmac("sha256", appSecret).update(rawBody).digest("hex");
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(provided, "hex"));
}

export function verifyWebhookSubscription(mode: string | null, token: string | null, expected: string): boolean {
  if (mode !== "subscribe" || !token) {
    return false;
  }
  const left = Buffer.from(token);
  const right = Buffer.from(expected);
  if (left.length === 0 || left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}

export function safeChallenge(value: string | null): string | null {
  if (!value || value.length > 256 || /[\r\n]/.test(value)) {
    return null;
  }
  return value;
}

export function redactSecrets(message: string, secrets: readonly string[]): string {
  let output = message;
  for (const secret of secrets) {
    if (secret.trim().length >= 8) {
      output = output.split(secret).join("[redacted]");
    }
  }
  return output.replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, "Bearer [redacted]");
}

export function readGraphError(payload: unknown): string | null {
  if (!payload || typeof payload !== "object" || !("error" in payload)) {
    return null;
  }
  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== "object") {
    return "Meta returned an error without details.";
  }
  const record = error as { message?: unknown; code?: unknown; error_subcode?: unknown };
  const message = typeof record.message === "string" ? record.message : "Meta request failed.";
  const code = typeof record.code === "number" ? ` (${record.code}` : "";
  const sub = typeof record.error_subcode === "number" ? `/${record.error_subcode}` : "";
  return `${message}${code}${sub}${code ? ")" : ""}`;
}

export function readSendMessageId(payload: unknown): string | null {
  if (!payload || typeof payload !== "object" || !("messages" in payload)) {
    return null;
  }
  const messages = (payload as { messages?: unknown }).messages;
  const first = Array.isArray(messages) ? messages[0] : null;
  if (!first || typeof first !== "object" || !("id" in first)) {
    return null;
  }
  const id = (first as { id?: unknown }).id;
  return typeof id === "string" && id.length > 0 ? id : null;
}

export function readPhoneProfile(payload: unknown): {
  id: string;
  displayNumber: string;
  verifiedName: string | null;
  qualityRating: string | null;
} | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const record = payload as {
    id?: unknown;
    display_phone_number?: unknown;
    verified_name?: unknown;
    quality_rating?: unknown;
  };
  if (typeof record.id !== "string" || typeof record.display_phone_number !== "string") {
    return null;
  }
  return {
    id: record.id,
    displayNumber: record.display_phone_number,
    verifiedName: typeof record.verified_name === "string" ? record.verified_name : null,
    qualityRating: typeof record.quality_rating === "string" ? record.quality_rating : null,
  };
}

export function readBusinessAccount(payload: unknown): { id: string; name: string } | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const record = payload as { id?: unknown; name?: unknown };
  if (typeof record.id !== "string") {
    return null;
  }
  return { id: record.id, name: typeof record.name === "string" ? record.name : "WhatsApp Business account" };
}

export function metaDigits(e164: string): string {
  return e164.replace(/^\+/, "");
}

export function readConnectionMode(metadata: unknown): ConnectionMode {
  if (metadata && typeof metadata === "object" && "connectionMode" in metadata) {
    return (metadata as { connectionMode?: unknown }).connectionMode === "production" ? "production" : "test";
  }
  return "test";
}

export function readStoredGraphVersion(metadata: unknown): string | null {
  if (metadata && typeof metadata === "object" && "graphApiVersion" in metadata) {
    const version = (metadata as { graphApiVersion?: unknown }).graphApiVersion;
    return typeof version === "string" && version.length > 0 ? version : null;
  }
  return null;
}

export function nextStoredStatus(
  current: CloudMessageStatus,
  incoming: WebhookStatusEvent["status"],
): CloudMessageStatus | null {
  if (incoming === "failed") {
    return current === "READ" || current === "DELIVERED" ? null : "FAILED";
  }
  const mapped = incoming === "sent" ? "SENT" : incoming === "delivered" ? "DELIVERED" : "READ";
  const rank: Record<CloudMessageStatus, number> = { QUEUED: 0, FAILED: 1, SENT: 2, DELIVERED: 3, READ: 4 };
  return rank[mapped] > rank[current] ? mapped : null;
}

export function parseWebhookPayload(payload: unknown): WebhookEvent[] {
  if (!payload || typeof payload !== "object" || !("entry" in payload)) {
    return [];
  }
  const entries = (payload as { entry?: unknown }).entry;
  if (!Array.isArray(entries)) {
    return [];
  }
  const events: WebhookEvent[] = [];
  for (const entry of entries) {
    if (!entry || typeof entry !== "object" || !("changes" in entry) || !Array.isArray(entry.changes)) {
      continue;
    }
    for (const change of entry.changes) {
      if (!change || typeof change !== "object" || !("value" in change) || !change.value || typeof change.value !== "object") {
        continue;
      }
      const value = change.value as {
        metadata?: { phone_number_id?: unknown };
        messages?: unknown;
        statuses?: unknown;
      };
      const phoneNumberId = typeof value.metadata?.phone_number_id === "string" ? value.metadata.phone_number_id : "";
      if (!phoneNumberId) {
        continue;
      }
      if (Array.isArray(value.messages)) {
        for (const message of value.messages) {
          const parsed = parseInboundMessage(phoneNumberId, message);
          if (parsed) {
            events.push(parsed);
          }
        }
      }
      if (Array.isArray(value.statuses)) {
        for (const status of value.statuses) {
          const parsed = parseStatus(phoneNumberId, status);
          if (parsed) {
            events.push(parsed);
          }
        }
      }
    }
  }
  return events;
}

function parseInboundMessage(phoneNumberId: string, message: unknown): WebhookMessageEvent | null {
  if (!message || typeof message !== "object") {
    return null;
  }
  const record = message as { from?: unknown; id?: unknown; timestamp?: unknown; type?: unknown; text?: { body?: unknown } };
  if (typeof record.from !== "string" || typeof record.id !== "string") {
    return null;
  }
  const type = typeof record.type === "string" ? record.type : "unknown";
  const text = typeof record.text?.body === "string" ? record.text.body : "";
  return {
    kind: "message",
    phoneNumberId,
    wamid: record.id,
    from: record.from,
    timestamp: unixTime(record.timestamp),
    body: text || `[${type} message]`,
    dedupeKey: `wa:${phoneNumberId}:message:${record.id}`,
  };
}

function parseStatus(phoneNumberId: string, status: unknown): WebhookStatusEvent | null {
  if (!status || typeof status !== "object") {
    return null;
  }
  const record = status as { id?: unknown; status?: unknown; timestamp?: unknown; errors?: unknown };
  if (typeof record.id !== "string" || typeof record.status !== "string") {
    return null;
  }
  if (record.status !== "sent" && record.status !== "delivered" && record.status !== "read" && record.status !== "failed") {
    return null;
  }
  return {
    kind: "status",
    phoneNumberId,
    wamid: record.id,
    status: record.status,
    timestamp: unixTime(record.timestamp),
    error: statusError(record.errors),
    dedupeKey: `wa:${phoneNumberId}:status:${record.id}:${record.status}`,
  };
}

function statusError(errors: unknown): string | null {
  const first = Array.isArray(errors) ? errors[0] : null;
  if (!first || typeof first !== "object") {
    return null;
  }
  const record = first as { title?: unknown; message?: unknown };
  const title = typeof record.title === "string" ? record.title : "";
  const message = typeof record.message === "string" ? record.message : "";
  const combined = [title, message].filter(Boolean).join(": ");
  return combined || null;
}

function unixTime(value: unknown): Date {
  const seconds = typeof value === "string" || typeof value === "number" ? Number(value) : Number.NaN;
  if (!Number.isFinite(seconds)) {
    return new Date();
  }
  return new Date(seconds * 1000);
}

export async function applyWebhookEvents(
  events: readonly WebhookEvent[],
  handlers: {
    claim(event: WebhookEvent): Promise<"new" | "duplicate">;
    saveMessage(event: WebhookMessageEvent): Promise<void>;
    saveStatus(event: WebhookStatusEvent): Promise<void>;
  },
): Promise<{ accepted: number; duplicates: number }> {
  let accepted = 0;
  let duplicates = 0;
  for (const event of events) {
    const claim = await handlers.claim(event);
    if (claim === "duplicate") {
      duplicates += 1;
      continue;
    }
    if (event.kind === "message") {
      await handlers.saveMessage(event);
    } else {
      await handlers.saveStatus(event);
    }
    accepted += 1;
  }
  return { accepted, duplicates };
}
