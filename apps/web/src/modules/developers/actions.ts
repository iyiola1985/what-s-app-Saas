"use server";

import { revalidatePath } from "next/cache";
import { idleState, runAction, type ActionState } from "@/lib/action";
import { createApiKey, createWebhook, revokeApiKey, setWebhookEnabled } from "@/modules/developers/service";
import { authorized } from "@/modules/organizations/context";

export async function createApiKeyAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("api_keys:manage");
    const secret = await createApiKey(ctx.organizationId, ctx.userId, formData);
    return {
      status: "success",
      message: "Copy this key now. Chatflow stores only a hash and cannot show it again.",
      secret,
    };
  });
}

export async function revokeApiKeyAction(formData: FormData): Promise<void> {
  const ctx = await authorized("api_keys:manage");
  await revokeApiKey(ctx.organizationId, ctx.userId, String(formData.get("id") ?? ""));
  revalidatePath("/dashboard/api-keys");
}

export async function createWebhookAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("webhooks:manage");
    const secret = await createWebhook(ctx.organizationId, ctx.userId, formData);
    return {
      status: "success",
      message: "Copy the signing secret now. Deliveries are not sent in this stage.",
      secret,
    };
  });
}

export async function toggleWebhookAction(formData: FormData): Promise<void> {
  const ctx = await authorized("webhooks:manage");
  await setWebhookEnabled(ctx.organizationId, String(formData.get("id") ?? ""), formData.get("enabled") === "true");
  revalidatePath("/dashboard/webhooks");
}
