"use server";

import { decidePlanChange, fieldErrors, isPlanCode, planChangeSchema } from "@chatflow/shared";
import { getPrisma } from "@chatflow/database";
import { revalidatePath } from "next/cache";
import { errorState, idleState, runAction, type ActionState } from "@/lib/action";
import { recordAudit } from "@/modules/audit/service";
import { ensurePlans } from "@/modules/billing/service";
import { providerReadiness } from "@/modules/billing/providers";
import { authorized } from "@/modules/organizations/context";

export async function changePlanAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("billing:manage");
    const parsed = planChangeSchema.safeParse({ plan: formData.get("plan"), provider: formData.get("provider") });
    if (!parsed.success) {
      return errorState("Choose a plan and a payment provider.", fieldErrors(parsed.error));
    }
    const subscription = await getPrisma().subscription.findUnique({
      where: { organizationId: ctx.organizationId },
      include: { plan: true },
    });
    if (!subscription || !isPlanCode(subscription.plan.code)) {
      return errorState("This organisation does not have a subscription yet.");
    }
    const readiness = providerReadiness(parsed.data.provider);
    const decision = decidePlanChange({
      current: subscription.plan.code,
      target: parsed.data.plan,
      providerConfigured: readiness.configured,
    });
    if (decision.type === "unchanged") {
      return { status: "success", message: "That is already the current plan." };
    }
    if (decision.type === "provider_missing" || decision.type === "payment_required") {
      await recordAudit({
        organizationId: ctx.organizationId,
        actorId: ctx.userId,
        action: "billing.upgrade_blocked",
        entityType: "subscription",
        entityId: subscription.id,
        metadata: { target: parsed.data.plan, provider: parsed.data.provider, decision: decision.type },
      });
      return errorState(readiness.message);
    }
    await ensurePlans();
    const free = await getPrisma().plan.findUnique({ where: { code: "FREE" } });
    if (!free) {
      return errorState("The Free plan is not available.");
    }
    await getPrisma().subscription.update({
      where: { id: subscription.id },
      data: { planId: free.id, status: "ACTIVE", provider: null, providerCustomerId: null, providerSubscriptionId: null },
    });
    await recordAudit({
      organizationId: ctx.organizationId,
      actorId: ctx.userId,
      action: "billing.downgraded",
      entityType: "subscription",
      entityId: subscription.id,
      metadata: { from: subscription.plan.code, to: "FREE" },
    });
    revalidatePath("/dashboard/billing");
    return { status: "success", message: "The workspace is on the Free plan. No payment was taken." };
  });
}
