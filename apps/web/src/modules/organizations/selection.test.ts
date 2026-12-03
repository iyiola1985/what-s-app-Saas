import { describe, expect, it } from "vitest";
import { selectActiveMembership } from "./selection";

const memberships = [
  { organizationId: "org-a", role: "OWNER" },
  { organizationId: "org-b", role: "AGENT" },
];

describe("organisation selection", () => {
  it("ignores an organisation id the user does not belong to", () => {
    expect(selectActiveMembership(memberships, "org-c")?.organizationId).toBe("org-a");
  });

  it("uses a requested organisation only when the user is a member", () => {
    expect(selectActiveMembership(memberships, "org-b")?.organizationId).toBe("org-b");
  });

  it("returns nothing when the user has no memberships", () => {
    expect(selectActiveMembership([], "org-a")).toBeNull();
  });
});
