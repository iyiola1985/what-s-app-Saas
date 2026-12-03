"use server";

import { campaignStatuses, type CampaignStatus } from "@chatflow/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError, idleState, isNextControlFlow, runAction, type ActionState } from "@/lib/action";
import { addCampaignRecipient, changeCampaignStatus, createCampaign, deleteDraftCampaign, updateCampaign } from "@/modules/campaigns/service";
import { authorized } from "@/modules/organizations/context";

export async function createCampaignAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("campaigns:write");
    const campaign = await createCampaign(ctx.organizationId, ctx.userId, formData);
    redirect(`/dashboard/campaigns/${campaign.id}`);
  });
}

export async function campaignStatusAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const destination = `/dashboard/campaigns/${id}`;
  try {
    const ctx = await authorized("campaigns:write");
    const target = String(formData.get("status") ?? "");
    if (!(campaignStatuses as readonly string[]).includes(target)) {
      redirect(`${destination}?error=${encodeURIComponent("That status is not available.")}`);
    }
    await changeCampaignStatus(ctx.organizationId, ctx.userId, id, target as CampaignStatus);
  } catch (error) {
    if (isNextControlFlow(error)) {
      throw error;
    }
    const message = error instanceof AppError ? error.message : "The campaign status was not changed.";
    redirect(`${destination}?error=${encodeURIComponent(message)}`);
  }
  redirect(destination);
}

export async function updateCampaignAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("campaigns:write");
    const id = String(formData.get("id") ?? "");
    await updateCampaign(ctx.organizationId, ctx.userId, id, formData);
    revalidatePath(`/dashboard/campaigns/${id}`);
    revalidatePath("/dashboard/campaigns");
    return { status: "success", message: "Draft saved. No WhatsApp message was sent." };
  });
}

export async function deleteCampaignAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  try {
    const ctx = await authorized("campaigns:write");
    await deleteDraftCampaign(ctx.organizationId, ctx.userId, id);
  } catch (error) {
    if (isNextControlFlow(error)) {
      throw error;
    }
    const message = error instanceof AppError ? error.message : "The draft was not deleted.";
    redirect(`/dashboard/campaigns/${id}?error=${encodeURIComponent(message)}`);
  }
  redirect("/dashboard/campaigns");
}

export async function addRecipientAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("campaigns:write");
    await addCampaignRecipient(
      ctx.organizationId,
      ctx.userId,
      String(formData.get("campaignId") ?? ""),
      String(formData.get("contactId") ?? ""),
    );
    return { status: "success", message: "Recipient added. No WhatsApp message was sent." };
  });
}
