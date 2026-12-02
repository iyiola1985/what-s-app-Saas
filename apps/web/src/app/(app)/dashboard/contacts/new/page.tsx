import { ContactForm } from "@/components/contacts/contact-form";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { roleHasPermission } from "@chatflow/shared";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "New contact" };

export default async function NewContactPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "contacts:write")) {
    return <ErrorState title="You cannot add contacts" description="Your role does not include contact editing." />;
  }
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title="New contact" crumbs={[{ href: "/dashboard/contacts", label: "Contacts" }, { label: "New" }]} />
      <ContactForm mode="create" />
      <Link href="/dashboard/contacts/import" className="text-sm text-forest-800">Import a CSV instead</Link>
    </div>
  );
}
