import { roleHasPermission } from "@chatflow/shared";
import { OrganizationForm } from "@/components/organizations/organization-form";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const context = await requireOrgContext();
  if (!context.active) {
    return <ErrorState title="No organisation" description="Create an organisation from the overview before changing settings." />;
  }
  const canUpdate = roleHasPermission(context.active.role, "org:update");
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title="Settings" description={`Signed in as ${context.profile.email}. Profile names are stored on the Chatflow profile, not as a password.`} />
      {canUpdate ? (
        <OrganizationForm
          mode="update"
          defaults={{
            name: context.active.organization.name,
            slug: context.active.organization.slug,
            country: context.active.organization.country,
            timezone: context.active.organization.timezone,
            currency: context.active.organization.currency,
          }}
        />
      ) : (
        <p className="text-sm text-ink-soft">Your role can view the workspace but not change it.</p>
      )}
    </div>
  );
}
