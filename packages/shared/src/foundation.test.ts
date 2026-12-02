import { describe, expect, it } from "vitest";
import {
  assertCanAddMember,
  contactInputSchema,
  contactLookupWhere,
  decidePlanChange,
  evaluateLimit,
  fieldErrors,
  nextCampaignStatus,
  parseCsv,
  permissionsForRole,
  profileDraft,
  registerSchema,
  requireTenantRecord,
  resolveImportConsent,
  roleHasPermission,
  slugify,
  tenantIdFromAuth,
} from "./index";

describe("registration", () => {
  it("rejects short passwords and does not keep a password on the profile draft", () => {
    const parsed = registerSchema.safeParse({
      fullName: "Amina Otieno",
      email: "amina@example.com",
      password: "short",
    });
    expect(parsed.success).toBe(false);

    const draft = profileDraft({
      id: "11111111-1111-4111-8111-111111111111",
      email: "Amina@Example.com",
      fullName: "Amina Otieno",
    });
    expect(draft.email).toBe("amina@example.com");
    expect(Object.keys(draft).sort()).toEqual(["email", "fullName", "id"]);
    expect(draft).not.toHaveProperty("password");
  });
});

describe("organisation membership", () => {
  it("rejects a duplicate member", () => {
    expect(() => assertCanAddMember(["user-1"], "user-1")).toThrow("ALREADY_MEMBER");
    expect(() => assertCanAddMember(["user-1"], "user-2")).not.toThrow();
  });

  it("builds a unique slug", () => {
    expect(slugify("Acme Nairobi Ltd.")).toBe("acme-nairobi-ltd");
  });
});

describe("role permissions", () => {
  it("gives the owner every permission and keeps billing away from viewers and agents", () => {
    expect(roleHasPermission("OWNER", "org:delete")).toBe(true);
    expect(roleHasPermission("ADMIN", "org:delete")).toBe(false);
    expect(roleHasPermission("ADMIN", "billing:manage")).toBe(true);
    expect(roleHasPermission("VIEWER", "billing:manage")).toBe(false);
    expect(roleHasPermission("VIEWER", "contacts:write")).toBe(false);
    expect(roleHasPermission("AGENT", "campaigns:write")).toBe(false);
    expect(roleHasPermission("DEVELOPER", "api_keys:manage")).toBe(true);
    expect(roleHasPermission("DEVELOPER", "contacts:write")).toBe(false);
    expect(roleHasPermission("MANAGER", "contacts:write")).toBe(true);
    expect(permissionsForRole("VIEWER").has("billing:read")).toBe(true);
  });
});

describe("tenant isolation", () => {
  it("does not return another organisation's contact", () => {
    const foreign = {
      id: "contact-b",
      organizationId: "org-b",
      phoneE164: "+254712000000",
    };
    const own = { ...foreign, id: "contact-a", organizationId: "org-a" };

    expect(requireTenantRecord(foreign, "org-a")).toBeNull();
    expect(requireTenantRecord(own, "org-a")?.id).toBe("contact-a");
    expect(requireTenantRecord(null, "org-a")).toBeNull();
  });

  it("scopes database lookups to the authenticated organisation", () => {
    expect(contactLookupWhere("org-a", "contact-b")).toEqual({
      id: "contact-b",
      organizationId: "org-a",
      deletedAt: null,
    });
    expect(tenantIdFromAuth("org-a")).toBe("org-a");
  });

  it("strips an organisation id supplied with contact input", () => {
    const parsed = contactInputSchema.parse({
      phone: "+254712000111",
      tags: [],
      optInStatus: "UNKNOWN",
      organizationId: "org-b",
    });
    expect(parsed).not.toHaveProperty("organizationId");
  });
});

describe("contacts and consent", () => {
  it("does not treat an imported phone number as opted in", () => {
    const resolved = resolveImportConsent({ phone: "+254700000000" } as { optInStatus?: string }, new Date("2026-01-01T00:00:00Z"));
    expect(resolved).toEqual({
      ok: true,
      consent: { status: "UNKNOWN", source: null, at: null },
    });
  });

  it("requires a consent source before an import can opt a contact in", () => {
    const missing = resolveImportConsent({ optInStatus: "OPTED_IN" }, new Date());
    expect(missing.ok).toBe(false);

    const present = resolveImportConsent(
      { optInStatus: "OPTED_IN", consentSource: "checkout form", consentAt: "2026-02-01T00:00:00Z" },
      new Date(),
    );
    expect(present.ok).toBe(true);
    if (present.ok) {
      expect(present.consent.source).toBe("checkout form");
      expect(present.consent.at?.toISOString()).toBe("2026-02-01T00:00:00.000Z");
    }
  });

  it("parses quoted CSV cells", () => {
    const rows = parseCsv('phone,name\n"+254712000000","Ada, Ltd"\n');
    expect(rows).toEqual([{ phone: "+254712000000", name: "Ada, Ltd" }]);
  });
});

describe("subscription access", () => {
  it("blocks the free plan once the contact limit is reached", () => {
    expect(evaluateLimit("FREE", "contacts", 499).allowed).toBe(true);
    expect(evaluateLimit("FREE", "contacts", 500).allowed).toBe(false);
    expect(evaluateLimit("AGENCY", "members", 3).limit).toBe(50);
  });

  it("does not upgrade a paid plan when no payment provider is configured", () => {
    expect(decidePlanChange({ current: "FREE", target: "STARTER", providerConfigured: false })).toEqual({
      type: "provider_missing",
    });
    expect(decidePlanChange({ current: "STARTER", target: "FREE", providerConfigured: false })).toEqual({
      type: "switch_free",
    });
    expect(decidePlanChange({ current: "FREE", target: "BUSINESS", providerConfigured: true })).toEqual({
      type: "payment_required",
    });
  });
});

describe("campaigns", () => {
  it("refuses to mark a draft as running", () => {
    expect(nextCampaignStatus("DRAFT", "RUNNING").ok).toBe(false);
    expect(nextCampaignStatus("DRAFT", "SCHEDULED").ok).toBe(true);
    expect(nextCampaignStatus("SCHEDULED", "CANCELLED").ok).toBe(true);
  });
});

describe("validation errors", () => {
  it("groups Zod issues by field", () => {
    const parsed = registerSchema.safeParse({ fullName: "A", email: "nope", password: "short" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const errors = fieldErrors(parsed.error);
      expect(errors.fullName?.length).toBeGreaterThan(0);
      expect(errors.email?.length).toBeGreaterThan(0);
    }
  });
});
