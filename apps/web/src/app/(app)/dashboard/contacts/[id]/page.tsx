import { roleHasPermission } from "@chatflow/shared";
import { ContactForm } from "@/components/contacts/contact-form";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { getContact, listContacts } from "@/modules/contacts/service";
import { addToListAction } from "@/modules/contacts/actions";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Edit contact" };

export default async function EditContactPage({ params }: { params: Promise<{ id: string }> }) {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "contacts:read")) {
    return <ErrorState title="Contact unavailable" description="You cannot read contacts in this workspace." />;
  }
  const { id } = await params;
  const contact = await getContact(context.active.organizationId, id);
  if (!contact) {
    notFound();
  }
  const lists = await listContacts({ organizationId: context.active.organizationId, page: 1 });
  const canWrite = roleHasPermission(context.active.role, "contacts:write");
  return (
    <div className="mx-auto max-w-xl space-y-8">
      <PageHeader title={contact.phoneE164} crumbs={[{ href: "/dashboard/contacts", label: "Contacts" }, { label: "Edit" }]} />
      {canWrite ? (
        <ContactForm
          mode="update"
          defaults={{
            id: contact.id,
            phone: contact.phoneE164,
            country: "KE",
            firstName: contact.firstName ?? "",
            lastName: contact.lastName ?? "",
            email: contact.email ?? "",
            tags: contact.tags.join(", "),
            notes: contact.notes ?? "",
            optInStatus: contact.optInStatus,
            consentSource: contact.consentSource ?? "",
          }}
        />
      ) : (
        <p className="text-sm text-ink-soft">You can view this contact but not edit it.</p>
      )}
      {canWrite && lists.lists.length > 0 ? (
        <form action={addToListAction} className="space-y-3 rounded-3xl border border-line bg-card p-5">
          <input type="hidden" name="contactId" value={contact.id} />
          <label htmlFor="listId" className="text-sm font-medium">Add to group</label>
          <select id="listId" name="listId" className="h-11 w-full rounded-xl border border-line px-3">
            {lists.lists.map((list) => (
              <option key={list.id} value={list.id}>{list.name}</option>
            ))}
          </select>
          <button type="submit" className="text-sm text-forest-800">Add</button>
        </form>
      ) : null}
    </div>
  );
}
