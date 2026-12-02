import { roleHasPermission } from "@chatflow/shared";
import { BoundForm } from "@/components/forms/bound-form";
import { AreaField } from "@/components/forms/fields";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { importContactsAction } from "@/modules/contacts/actions";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Import contacts" };

const sample = `phone,first_name,last_name,opt_in_status,consent_source,consent_at
+254712000000,Amina,Otieno,OPTED_IN,checkout form,2026-02-01T00:00:00Z
+254733000000,David,Kimani,,,,`;

export default async function ImportContactsPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "contacts:write")) {
    return <ErrorState title="Import is unavailable" description="You need permission to write contacts." />;
  }
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Import CSV"
        description="Columns: phone, first_name, last_name, email, tags, country, opt_in_status, consent_source, consent_at. A missing opt-in status is stored as unknown."
      />
      <pre className="overflow-x-auto rounded-3xl bg-forest-950 p-4 text-xs text-paper">{sample}</pre>
      <BoundForm action={importContactsAction} submit="Import">
        <AreaField label="CSV" name="csv" required />
      </BoundForm>
    </div>
  );
}
