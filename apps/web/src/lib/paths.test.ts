import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/paths";

describe("safeNextPath", () => {
  it("allows in-app paths and rejects prefix tricks", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/dashboard/contacts")).toBe("/dashboard/contacts");
    expect(safeNextPath("/admin/users")).toBe("/admin/users");
    expect(safeNextPath("/invite/token")).toBe("/invite/token");
    expect(safeNextPath("/dashboard-evil")).toBe("/dashboard");
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("/login")).toBe("/dashboard");
  });
});
