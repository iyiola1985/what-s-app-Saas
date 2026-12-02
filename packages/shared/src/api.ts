export type ApiSuccess<T> = {
  ok: true;
  data: T;
};

export type ApiFailure = {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export const apiKeyScopes = [
  "contacts:read",
  "contacts:write",
  "messages:read",
  "campaigns:read",
] as const;

export type ApiKeyScope = (typeof apiKeyScopes)[number];

export const webhookEvents = [
  "message.received",
  "message.status",
  "campaign.completed",
  "contact.created",
  "contact.opted_out",
] as const;

export type WebhookEvent = (typeof webhookEvents)[number];

export function apiFailure(
  code: string,
  message: string,
  details?: unknown,
): ApiFailure {
  return { ok: false, error: { code, message, details } };
}

export function apiSuccess<T>(data: T): ApiSuccess<T> {
  return { ok: true, data };
}
