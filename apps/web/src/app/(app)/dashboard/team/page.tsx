import { memberRoles, roleHasPermission } from "@chatflow/shared";
import { getPrisma } from "@chatflow/database";
import { BoundForm } from "@/components/forms/bound-form";
import { SelectField, TextField } from "@/components/forms/fields";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { inviteMemberAction } from "@/modules/organizations/actions";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "members:read")) {
    return <ErrorState title="Team is unavailable" description="You cannot view members." />;
  }
  const organizationId = context.active.organizationId;
  const [members, invitations] = await Promise.all([
    getPrisma().organizationMember.findMany({
      where: { organizationId },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    }),
    getPrisma().invitation.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const canInvite = roleHasPermission(context.active.role, "members:invite");
  return (
    <div className="space-y-8">
      <PageHeader title="Team" description="Invitations create a membership when the invited email accepts. Mail delivery is not configured." />
      <ul className="space-y-2 text-sm">
        {members.map((member) => (
          <li key={member.id} className="flex justify-between rounded-2xl border border-line bg-card px-4 py-3">
            <span>{member.user.fullName || member.user.email}</span>
            <StatusBadge value={member.role} />
          </li>
        ))}
      </ul>
      <section>
        <h2 className="font-display text-2xl">Invitations</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {invitations.map((invitation) => (
            <li key={invitation.id}>{invitation.email} · {invitation.role} · {invitation.status}</li>
          ))}
          {invitations.length === 0 ? <li className="text-ink-soft">No invitations.</li> : null}
        </ul>
      </section>
      {canInvite ? (
        <BoundForm action={inviteMemberAction} submit="Create invitation">
          <TextField label="Email" name="email" type="email" required />
          <SelectField label="Role" name="role" defaultValue="AGENT">
            {memberRoles.filter((role) => role !== "OWNER").map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </SelectField>
        </BoundForm>
      ) : null}
    </div>
  );
}
