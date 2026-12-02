import { getPrisma } from "@chatflow/database";
import { AppShell } from "@/components/layout/app-shell";
import { displayName, formatDate } from "@/lib/utils";
import { requireOrgContext } from "@/modules/organizations/context";
import { navigationForRole } from "@/modules/organizations/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const context = await requireOrgContext();
  const notices = context.active
    ? await getPrisma().auditLog.findMany({
        where: { organizationId: context.active.organizationId },
        orderBy: { createdAt: "desc" },
        take: 6,
      })
    : [];
  return (
    <AppShell
      nav={context.active ? navigationForRole(context.active.role) : [{ href: "/dashboard", label: "Overview", icon: "overview" }]}
      organizations={context.memberships.map((member) => ({ id: member.organizationId, name: member.organization.name }))}
      activeOrgId={context.active?.organizationId ?? null}
      userName={displayName(context.profile)}
      userEmail={context.profile.email}
      notices={notices.map((notice) => ({
        id: notice.id,
        label: notice.action,
        detail: formatDate(notice.createdAt),
      }))}
    >
      {children}
    </AppShell>
  );
}
