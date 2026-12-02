"use server";

import { automationInputSchema, fieldErrors } from "@chatflow/shared";
import { getPrisma } from "@chatflow/database";
import { revalidatePath } from "next/cache";
import { errorState, idleState, runAction, type ActionState } from "@/lib/action";
import { recordAudit } from "@/modules/audit/service";
import { authorized } from "@/modules/organizations/context";

export async function createAutomationAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("automations:write");
    const parsed = automationInputSchema.safeParse({ name: formData.get("name"), trigger: formData.get("trigger") });
    if (!parsed.success) {
      return errorState("Name the automation and choose a trigger.", fieldErrors(parsed.error));
    }
    const automation = await getPrisma().automation.create({
      data: {
        organizationId: ctx.organizationId,
        name: parsed.data.name,
        status: "DRAFT",
        trigger: { type: parsed.data.trigger },
        definition: { steps: [] },
      },
    });
    await recordAudit({
      organizationId: ctx.organizationId,
      actorId: ctx.userId,
      action: "automation.created",
      entityType: "automation",
      entityId: automation.id,
    });
    revalidatePath("/dashboard/automations");
    return { status: "success", message: "Draft saved. The automation runner is not enabled, so this will not execute." };
  });
}

export async function activateAutomationAction(): Promise<ActionState> {
  return errorState("The automation runner is not enabled in this stage. Drafts stay inactive.");
}
