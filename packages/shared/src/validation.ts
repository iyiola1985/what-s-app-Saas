import { z } from "zod";
import { apiKeyScopes, webhookEvents } from "./api";
import { isCountry, isCurrency, isValidTimeZone } from "./catalog";
import { optInStatuses } from "./consent";
import { memberRoles } from "./permissions";
import { planCodes } from "./plans";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.email().max(254),
  password: z.string().min(10).max(128),
});

export const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.email().max(254),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(10).max(128),
});

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(48),
  country: z.string().refine(isCountry, "Choose a supported country."),
  timezone: z.string().refine(isValidTimeZone, "Enter a valid IANA timezone."),
  currency: z.string().refine(isCurrency, "Choose a supported currency."),
});

export const updateOrganizationSchema = createOrganizationSchema;

export const invitationSchema = z.object({
  email: z.email().max(254),
  role: z.enum(memberRoles).refine((role) => role !== "OWNER", "The owner role cannot be invited."),
});

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : undefined));

export const contactInputSchema = z
  .object({
    phone: z.string().trim().min(6).max(24),
    country: z.string().trim().length(2).optional(),
    firstName: optionalText(60),
    lastName: optionalText(60),
    email: z.union([z.literal(""), z.email().max(254)]).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(20),
    notes: optionalText(2000),
    optInStatus: z.enum(optInStatuses),
    consentSource: optionalText(120),
  })
  .superRefine((value, context) => {
    if (value.optInStatus !== "UNKNOWN" && !value.consentSource) {
      context.addIssue({
        code: "custom",
        path: ["consentSource"],
        message: "Consent source is required when the contact is opted in or opted out.",
      });
    }
  });

export const contactListSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: optionalText(280),
});

export const campaignInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  body: optionalText(4096),
  scheduledAt: z.string().trim().optional(),
});

export const campaignStatuses = [
  "DRAFT",
  "SCHEDULED",
  "RUNNING",
  "COMPLETED",
  "CANCELLED",
  "FAILED",
] as const;

export type CampaignStatus = (typeof campaignStatuses)[number];

const campaignTransitions: Record<CampaignStatus, readonly CampaignStatus[]> = {
  DRAFT: ["SCHEDULED", "CANCELLED"],
  SCHEDULED: ["DRAFT", "CANCELLED"],
  RUNNING: ["CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  FAILED: ["DRAFT"],
};

export function nextCampaignStatus(
  current: CampaignStatus,
  target: CampaignStatus,
): { ok: true } | { ok: false; message: string } {
  if (target === "RUNNING" || target === "COMPLETED") {
    return {
      ok: false,
      message: "Bulk WhatsApp sending is not enabled, so a campaign cannot be started or completed.",
    };
  }
  if (!campaignTransitions[current].includes(target)) {
    return {
      ok: false,
      message: `A ${current.toLowerCase()} campaign cannot move to ${target.toLowerCase()}.`,
    };
  }
  return { ok: true };
}

export const createApiKeySchema = z.object({
  name: z.string().trim().min(2).max(60),
  scopes: z.array(z.enum(apiKeyScopes)).min(1),
});

export const webhookEndpointSchema = z.object({
  url: z.url().max(500),
  description: optionalText(180),
  events: z.array(z.enum(webhookEvents)).min(1),
});

export const automationInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  trigger: z.enum(["message.received", "contact.created"]),
});

export const planChangeSchema = z.object({
  plan: z.enum(planCodes),
  provider: z.enum(["MPESA", "STRIPE"]),
});

export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "form";
    const existing = result[key] ?? [];
    existing.push(issue.message);
    result[key] = existing;
  }
  return result;
}

export function profileDraft(input: { id: string; email: string; fullName?: string }) {
  return {
    id: input.id,
    email: input.email.toLowerCase(),
    fullName: input.fullName?.trim() || null,
  };
}
