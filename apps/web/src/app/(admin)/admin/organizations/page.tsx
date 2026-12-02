import { PageHeader } from "@/components/layout/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listOrganizations } from "@/modules/admin/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Organisations" };

export default async function AdminOrganizationsPage() {
  const organizations = await listOrganizations();
  return (
    <div className="space-y-6">
      <PageHeader title="Organisations" description="Read-only inspection. This screen does not edit another tenant's records." />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead>Members</TableHead>
            <TableHead>Contacts</TableHead>
            <TableHead>Numbers</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {organizations.map((organization) => (
            <TableRow key={organization.id}>
              <TableCell>{organization.name}</TableCell>
              <TableCell>{organization.subscription?.plan.code ?? "—"}</TableCell>
              <TableCell>{organization._count.members}</TableCell>
              <TableCell>{organization._count.contacts}</TableCell>
              <TableCell>{organization._count.phoneNumbers}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
