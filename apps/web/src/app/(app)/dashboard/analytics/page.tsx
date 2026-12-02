import { getPrisma } from "@chatflow/database";
import { roleHasPermission } from "@chatflow/shared";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "analytics:read")) {
    return <ErrorState title="Analytics is unavailable" description="You need permission to view analytics." />;
  }
  const organizationId = context.active.organizationId;
  const [messages, campaigns] = await Promise.all([
    getPrisma().message.groupBy({ by: ["status"], where: { organizationId }, _count: { _all: true } }),
    getPrisma().campaign.groupBy({ by: ["status"], where: { organizationId, deletedAt: null }, _count: { _all: true } }),
  ]);
  const empty = messages.length === 0 && campaigns.length === 0;
  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" description="Counts come from rows stored for this organisation. There is no sample chart on this page." />
      {empty ? <EmptyState title="No activity to chart" description="Message and campaign counts will appear after real records exist." /> : null}
      <section className="grid gap-4 md:grid-cols-2">
        <BarList title="Messages by status" rows={messages.map((row) => ({ label: row.status, value: row._count._all }))} />
        <BarList title="Campaigns by status" rows={campaigns.map((row) => ({ label: row.status, value: row._count._all }))} />
      </section>
    </div>
  );
}

function BarList({ title, rows }: { title: string; rows: { label: string; value: number }[] }) {
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <section className="rounded-3xl border border-line bg-card p-5">
      <h2 className="font-display text-2xl">{title}</h2>
      <ul className="mt-4 space-y-3">
        {rows.map((row) => (
          <li key={row.label}>
            <div className="flex justify-between text-sm">
              <span>{row.label}</span>
              <span>{row.value}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-paper-2">
              <div className="h-2 rounded-full bg-forest-700" style={{ width: `${(row.value / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
