"use server";

import { revalidatePath } from "next/cache";
import { authorized } from "@/modules/organizations/context";
import { disconnectWhatsAppAccount } from "@/modules/whatsapp/service";

export async function disconnectWhatsAppAction(formData: FormData): Promise<void> {
  const ctx = await authorized("whatsapp:manage");
  await disconnectWhatsAppAccount(ctx.organizationId, ctx.userId, String(formData.get("accountId") ?? ""));
  revalidatePath("/dashboard/whatsapp");
}
