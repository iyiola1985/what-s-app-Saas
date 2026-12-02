import { getPrisma } from "@chatflow/database";
import { roleHasPermission } from "@chatflow/shared";
import { BoundForm } from "@/components/forms/bound-form";
import { SelectField, TextField } from "@/components/forms/fields";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { activateAutomationAction, createAutomationAction } from "@/modules/automations/actions";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Automations" };

export default async function AutomationsPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "automations:read")) {
    return <ErrorState title="Automations are unavailable" description="You need permission to view automations." />;
  }
  const automations = await getPrisma().automation.findMany({
    where: { organizationId: context.active.organizationId, deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
  const canWrite = roleHasPermission(context.active.role, "automations:write");
  return (
    <div className="space-y-8">
      <PageHeader title="Automations" description="Drafts can be saved. Activation is refused because the runner is not implemented." />
      <ul className="space-y-3">
        {automations.map((automation) => (
          <li key={automation.id} className="flex items-center justify-between rounded-3xl border border-line bg-card px-5 py-4">
            <span>{automation.name}</span>
            <StatusBadge value={automation.status} />
          </li>
        ))}
        {automations.length === 0 ? <li className="text-sm text-ink-soft">No automations yet.</li> : null}
      </ul>
      {canWrite ? (
        <div className="grid gap-8 lg:grid-cols-2">
          <BoundForm action={createAutomationAction} submit="Save draft">
            <TextField label="Name" name="name" required />
            <SelectField label="Trigger" name="trigger" defaultValue="message.received">
              <option value="message.received">Message received</option>
              <option value="contact.created">Contact created</option>
            </SelectField>
          </BoundForm>
          <BoundForm action={activateAutomationAction} submit="Activate">
            <p className="text-sm text-ink-soft">Activation does not change a draft to active.</p>
          </BoundForm>
        </div>
      ) : null}
    </div>
  );
}
