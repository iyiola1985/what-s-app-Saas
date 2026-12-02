"use server";

import { getPrisma } from "@chatflow/database";
import { createOrganizationSchema, fieldErrors, invitationSchema, slugify } from "@chatflow/shared";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppError, errorState, idleState, isNextControlFlow, runAction, type ActionState } from "@/lib/action";
import { ORG_COOKIE, authorized } from "@/modules/organizations/context";
import { acceptInvitation, createOrganization, inviteMember, updateOrganization } from "@/modules/organizations/service";
import { requireSession } from "@/modules/auth/session";

export async function createOrganizationAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const session = await requireSession();
    const name = String(formData.get("name") ?? "");
    const parsed = createOrganizationSchema.safeParse({
      name,
      slug: String(formData.get("slug") ?? "") || slugify(name),
      country: formData.get("country"),
      timezone: formData.get("timezone"),
      currency: formData.get("currency"),
    });
    if (!parsed.success) {
      return errorState("Check the organisation details.", fieldErrors(parsed.error));
    }
    const organization = await createOrganization(parsed.data, session.profile.id);
    const cookieStore = await cookies();
    cookieStore.set(ORG_COOKIE, organization.id, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });
    redirect("/dashboard");
  });
}

export async function switchOrganizationAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const organizationId = String(formData.get("organizationId") ?? "");
  const membership = await getPrisma().organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId: session.profile.id } },
  });
  if (!membership) {
    redirect("/dashboard");
  }
  const cookieStore = await cookies();
  cookieStore.set(ORG_COOKIE, organizationId, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });
  redirect("/dashboard");
}

export async function updateOrganizationAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("org:update");
    const parsed = createOrganizationSchema.safeParse({
      name: formData.get("name"),
      slug: formData.get("slug"),
      country: formData.get("country"),
      timezone: formData.get("timezone"),
      currency: formData.get("currency"),
    });
    if (!parsed.success) {
      return errorState("Check the organisation details.", fieldErrors(parsed.error));
    }
    await updateOrganization(ctx.organizationId, ctx.userId, parsed.data);
    return { status: "success", message: "Organisation settings saved." };
  });
}

export async function inviteMemberAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("members:invite");
    const parsed = invitationSchema.safeParse({ email: formData.get("email"), role: formData.get("role") });
    if (!parsed.success) {
      return errorState("Check the invitation.", fieldErrors(parsed.error));
    }
    const invitation = await inviteMember({ ...parsed.data, organizationId: ctx.organizationId, actorId: ctx.userId });
    return { status: "success", message: invitation.emailDelivery, link: invitation.link };
  });
}

export async function acceptInvitationAction(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  try {
    const session = await requireSession();
    const organizationId = await acceptInvitation(token, session.profile.id, session.profile.email);
    const cookieStore = await cookies();
    cookieStore.set(ORG_COOKIE, organizationId, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });
  } catch (error) {
    if (isNextControlFlow(error)) {
      throw error;
    }
    const message = error instanceof AppError ? error.message : "Could not accept the invitation.";
    redirect(`/invite/${encodeURIComponent(token)}?error=${encodeURIComponent(message)}`);
  }
  redirect("/dashboard/team");
}
