import { expect, test } from "@playwright/test";

test("public pages describe Chatflow without claiming a live WhatsApp connection", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("shared phone");
  await page.goto("/pricing");
  await expect(page.getByRole("heading", { name: "Free" })).toBeVisible();
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
});
