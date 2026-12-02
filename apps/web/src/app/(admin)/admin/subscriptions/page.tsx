import { PageHeader } from "@/components/layout/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";
import { listSubscriptions } from "@/modules/admin/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Subscriptions" };

export default async function AdminSubscriptionsPage() {
  const subscriptions = await listSubscriptions();
  return (
    <div className="space-y-6">
      <PageHeader title="Subscriptions" description="Free plans can be active without a payment. Paid upgrades are not marked successful from this screen." />
      <ul className="space-y-3 text-sm">
        {subscriptions.map((subscription) => (
          <li key={subscription.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-card px-5 py-4">
            <span>{subscription.organization.name} · {subscription.plan.name} · ends {formatDate(subscription.currentPeriodEnd)}</span>
            <StatusBadge value={subscription.status} />
          </li>
        ))}
      </ul>
    </div>
  );
}
