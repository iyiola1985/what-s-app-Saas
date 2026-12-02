import { roleHasPermission } from "@chatflow/shared";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { firstParam } from "@/lib/utils";
import { listCampaigns } from "@/modules/campaigns/service";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Campaigns" };

const filters = ["", "DRAFT", "SCHEDULED", "RUNNING", "COMPLETED", "CANCELLED", "FAILED"];

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "campaigns:read")) {
    return <ErrorState title="Campaigns are unavailable" description="You need permission to read campaigns." />;
  }
  const status = firstParam((await searchParams).status);
  const campaigns = await listCampaigns(context.active.organizationId, filters.includes(status) && status ? status : undefined);
  const canWrite = roleHasPermission(context.active.role, "campaigns:write");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaigns"
        description="Drafts and schedules are saved. Chatflow will not send them."
        action={canWrite ? <Link href="/dashboard/campaigns/new" className="rounded-full bg-forest-800 px-4 py-2 text-sm text-paper">New campaign</Link> : null}
      />
      <nav className="flex flex-wrap gap-3 text-sm" aria-label="Campaign status">
        {filters.map((filter) => (
          <Link key={filter || "all"} href={filter ? `/dashboard/campaigns?status=${filter}` : "/dashboard/campaigns"} className="rounded-full border border-line px-3 py-1">
            {filter || "All"}
          </Link>
        ))}
      </nav>
      {campaigns.length === 0 ? (
        <EmptyState title="No campaigns" description="Create a draft when you are ready. Nothing is sent from this page." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Recipients</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((campaign) => (
              <TableRow key={campaign.id}>
                <TableCell><Link href={`/dashboard/campaigns/${campaign.id}`} className="text-forest-800">{campaign.name}</Link></TableCell>
                <TableCell><StatusBadge value={campaign.status} /></TableCell>
                <TableCell>{campaign._count.recipients}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
