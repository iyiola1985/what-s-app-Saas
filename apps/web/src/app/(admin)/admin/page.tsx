import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/dashboard/summary";
import { formatDate } from "@/lib/utils";
import { getPlatformOverview } from "@/modules/admin/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Administration" };

export default async function AdminHomePage() {
  const overview = await getPlatformOverview();
  return (
    <div className="space-y-8">
      <PageHeader title="Platform" description="Counts are read from the application database. They are not WhatsApp account statistics." />
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Users" value={overview.users} hint="Profiles" />
        <StatCard label="Organisations" value={overview.organizations} hint="Not deleted" />
        <StatCard label="Active subscriptions" value={overview.activeSubscriptions} hint="Status active" />
        <StatCard label="Phone numbers" value={overview.numbers} hint="Stored numbers" />
        <StatCard label="Messages" value={overview.messages} hint="Stored messages" />
      </section>
      <section>
        <h2 className="font-display text-2xl">Subscription distribution</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {overview.distribution.map((item) => (
            <li key={item.code}>{item.name}: {item.count}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="font-display text-2xl">Recent activity</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {overview.audits.map((audit) => (
            <li key={audit.id}>
              {formatDate(audit.createdAt)} · {audit.action} · {audit.organization?.name ?? "platform"} · {audit.actor?.email ?? "system"}
            </li>
          ))}
          {overview.audits.length === 0 ? <li className="text-ink-soft">No audit events.</li> : null}
        </ul>
      </section>
    </div>
  );
}
