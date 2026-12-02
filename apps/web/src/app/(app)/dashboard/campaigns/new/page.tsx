import { roleHasPermission } from "@chatflow/shared";
import { BoundForm } from "@/components/forms/bound-form";
import { AreaField, TextField } from "@/components/forms/fields";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { createCampaignAction } from "@/modules/campaigns/actions";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New campaign" };

export default async function NewCampaignPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "campaigns:write")) {
    return <ErrorState title="You cannot create campaigns" description="Your role is limited to reading, or you have no workspace." />;
  }
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title="New campaign" description="This saves a draft. It does not contact WhatsApp." />
      <BoundForm action={createCampaignAction} submit="Save draft">
        <TextField label="Name" name="name" required />
        <AreaField label="Body" name="body" />
        <TextField label="Schedule" name="scheduledAt" type="datetime-local" />
      </BoundForm>
    </div>
  );
}
