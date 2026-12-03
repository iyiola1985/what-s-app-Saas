import "server-only";
import { enterTenant, getPrisma } from "@chatflow/database";
import { roleHasPermission, type Permission } from "@chatflow/shared";
import { cookies } from "next/headers";
import { AppError } from "@/lib/action";
import { requireSession } from "@/modules/auth/session";
import { selectActiveMembership } from "@/modules/organizations/selection";

export const ORG_COOKIE = "chatflow_org";

export async function requireOrgContext() {
  const session = await requireSession();
  enterTenant({ userId: session.profile.id, organizationId: null });
  const memberships = await getPrisma().organizationMember.findMany({
    where: { userId: session.profile.id, organization: { deletedAt: null } },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });
  const cookieStore = await cookies();
  const requested = cookieStore.get(ORG_COOKIE)?.value;
  const active = selectActiveMembership(memberships, requested);
  if (active) {
    enterTenant({ userId: session.profile.id, organizationId: active.organizationId });
  }
  return { ...session, memberships, active };
}

export async function authorized(permission: Permission) {
  const context = await requireOrgContext();
  if (!context.active) {
    throw new AppError("NO_ORG", "Create an organisation before using this part of Chatflow.");
  }
  if (!roleHasPermission(context.active.role, permission)) {
    throw new AppError("FORBIDDEN", "Your role does not allow that change.");
  }
  return {
    organizationId: context.active.organizationId,
    userId: context.profile.id,
    role: context.active.role,
    organization: context.active.organization,
  };
}
