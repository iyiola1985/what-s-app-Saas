import { getPrisma } from "@chatflow/database";
import { PageHeader } from "@/components/layout/page-header";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Usage" };

export default async function AdminUsagePage() {
  const records = await getPrisma().usageRecord.findMany({
    orderBy: { periodStart: "desc" },
    take: 50,
    include: { organization: { select: { name: true } } },
  });
  return (
    <div className="space-y-6">
      <PageHeader title="Usage" description="These are application counters, such as API requests. They are not Meta delivery reports." />
      <ul className="space-y-2 text-sm">
        {records.map((record) => (
          <li key={record.id}>{record.organization.name} · {record.metric} · {record.quantity}</li>
        ))}
        {records.length === 0 ? <li className="text-ink-soft">No usage rows.</li> : null}
      </ul>
    </div>
  );
}
