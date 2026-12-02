import { roleHasPermission } from "@chatflow/shared";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { BoundForm } from "@/components/forms/bound-form";
import { TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { firstParam, pageNumber } from "@/lib/utils";
import { createListAction, deleteContactAction } from "@/modules/contacts/actions";
import { contactPageSize, listContacts } from "@/modules/contacts/service";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Contacts" };

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "contacts:read")) {
    return <ErrorState title="Contacts are unavailable" description="You need a workspace and permission to read contacts." />;
  }
  const params = await searchParams;
  const q = firstParam(params.q);
  const optIn = firstParam(params.optIn);
  const tag = firstParam(params.tag);
  const listId = firstParam(params.list);
  const page = pageNumber(firstParam(params.page));
  const canWrite = roleHasPermission(context.active.role, "contacts:write");
  const data = await listContacts({
    organizationId: context.active.organizationId,
    q,
    optIn,
    tag,
    listId,
    page,
  });
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (optIn) query.set("optIn", optIn);
  if (tag) query.set("tag", tag);
  if (listId) query.set("list", listId);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Contacts"
        description="Consent is stored separately from the phone number. Importing a row does not opt anyone in."
        action={canWrite ? <Link href="/dashboard/contacts/new" className="rounded-full bg-forest-800 px-4 py-2 text-sm text-paper">Add contact</Link> : null}
      />
      <form className="grid gap-3 rounded-3xl border border-line bg-card p-4 md:grid-cols-4" action="/dashboard/contacts">
        <input name="q" defaultValue={q} placeholder="Search name, email, phone" className="h-11 rounded-xl border border-line px-3" aria-label="Search contacts" />
        <select name="optIn" defaultValue={optIn} className="h-11 rounded-xl border border-line px-3" aria-label="Consent filter">
          <option value="">Any consent</option>
          <option value="UNKNOWN">Unknown</option>
          <option value="OPTED_IN">Opted in</option>
          <option value="OPTED_OUT">Opted out</option>
        </select>
        <input name="tag" defaultValue={tag} placeholder="Tag" className="h-11 rounded-xl border border-line px-3" aria-label="Tag" />
        <Button type="submit" variant="secondary">Filter</Button>
      </form>
      {data.items.length === 0 ? (
        <EmptyState title="No contacts in this view" description="Add a contact or clear the filters. An empty result is not sample data." />
      ) : (
        <Table>
          <caption className="sr-only">Organisation contacts</caption>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Consent</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((contact) => (
              <TableRow key={contact.id}>
                <TableCell>{[contact.firstName, contact.lastName].filter(Boolean).join(" ") || "—"}</TableCell>
                <TableCell>{contact.phoneE164}</TableCell>
                <TableCell><StatusBadge value={contact.optInStatus} /></TableCell>
                <TableCell>{contact.tags.join(", ") || "—"}</TableCell>
                <TableCell className="space-x-3">
                  <Link href={`/dashboard/contacts/${contact.id}`} className="text-forest-800">Edit</Link>
                  {canWrite ? (
                    <form action={deleteContactAction} className="inline">
                      <input type="hidden" name="id" value={contact.id} />
                      <button type="submit" className="text-danger">Delete</button>
                    </form>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <nav className="flex gap-4 text-sm" aria-label="Pagination">
        {page > 1 ? <Link href={`/dashboard/contacts?${new URLSearchParams({ ...Object.fromEntries(query), page: String(page - 1) })}`}>Previous</Link> : null}
        <span>Page {page} of {pages}</span>
        {page < pages ? <Link href={`/dashboard/contacts?${new URLSearchParams({ ...Object.fromEntries(query), page: String(page + 1) })}`}>Next</Link> : null}
      </nav>
      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl">Groups</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {data.lists.map((list) => (
              <li key={list.id}>
                <Link href={`/dashboard/contacts?list=${list.id}`} className="text-forest-800">{list.name}</Link>
                <span className="text-ink-soft"> · {list._count.members}</span>
              </li>
            ))}
            {data.lists.length === 0 ? <li className="text-ink-soft">No groups yet.</li> : null}
          </ul>
        </div>
        {canWrite ? (
          <BoundForm action={createListAction} submit="Create group">
            <TextField label="Group name" name="name" required />
            <TextField label="Description" name="description" />
          </BoundForm>
        ) : null}
      </section>
      <p className="text-sm text-ink-soft">Page size {contactPageSize()}.</p>
    </div>
  );
}
