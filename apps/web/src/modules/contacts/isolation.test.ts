import { describe, expect, it } from "vitest";
import { contactLookupWhere } from "@chatflow/shared";
import { readContactForOrg } from "@/modules/contacts/access";

describe("tenant data isolation", () => {
  it("does not return another organisation's contact", async () => {
    const rows = new Map([
      ["contact-a", { id: "contact-a", organizationId: "org-a", phoneE164: "+254700000001" }],
      ["contact-b", { id: "contact-b", organizationId: "org-b", phoneE164: "+254700000002" }],
    ]);
    const repo = {
      findById: async (id: string) => rows.get(id) ?? null,
    };

    expect(await readContactForOrg(repo, "org-a", "contact-b")).toBeNull();
    expect((await readContactForOrg(repo, "org-a", "contact-a"))?.phoneE164).toBe("+254700000001");
    expect(await readContactForOrg(repo, "org-b", "contact-a")).toBeNull();
  });

  it("builds a lookup that cannot match a foreign organisation", () => {
    expect(contactLookupWhere("org-a", "contact-b").organizationId).toBe("org-a");
  });
});
