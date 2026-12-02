import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";

export function StatCard({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <article className="rounded-3xl border border-line bg-card px-5 py-5">
      <p className="text-[11px] uppercase tracking-[0.18em] text-ink-soft">Live · {label}</p>
      <p className="mt-3 font-display text-4xl text-forest-950">{value}</p>
      <p className="mt-2 text-sm text-ink-soft">{hint}</p>
    </article>
  );
}

export function SamplePreview() {
  const rows = [
    ["Messages sent", "12,480"],
    ["Delivered", "12,103"],
    ["Read", "9,441"],
    ["Failed", "86"],
  ];
  return (
    <section className="rounded-3xl border border-dashed border-forest-700/40 bg-forest-50 px-6 py-6">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-forest-800">Sample preview</p>
      <h2 className="mt-2 font-display text-3xl text-forest-950">These figures are not live WhatsApp statistics.</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">
        They show how the overview will read after the Cloud API sender is connected. The live cards above stay at zero until messages exist in this workspace.
      </p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-4">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs uppercase tracking-wide text-ink-soft">{label}</dt>
            <dd className="font-display text-3xl text-forest-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function RecentConversations({
  items,
}: {
  items: { id: string; name: string; preview: string; when: Date | null }[];
}) {
  if (items.length === 0) {
    return <p className="text-sm text-ink-soft">No conversations have been stored for this organisation.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <li key={item.id} className="flex items-start justify-between gap-4 py-3">
          <div>
            <p className="font-medium">{item.name}</p>
            <p className="text-sm text-ink-soft">{item.preview}</p>
          </div>
          <time className="text-xs text-ink-soft">{formatDate(item.when)}</time>
        </li>
      ))}
    </ul>
  );
}

export function RecentCampaigns({
  items,
}: {
  items: { id: string; name: string; status: string; recipients: number }[];
}) {
  if (items.length === 0) {
    return <p className="text-sm text-ink-soft">No campaigns yet.</p>;
  }
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id} className="flex items-center justify-between gap-3">
          <Link href={`/dashboard/campaigns/${item.id}`} className="font-medium hover:text-forest-800">
            {item.name}
          </Link>
          <span className="flex items-center gap-2 text-sm text-ink-soft">
            {item.recipients} recipients
            <StatusBadge value={item.status} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function UsageCard({
  plan,
  contacts,
  contactLimit,
  messages,
  messageLimit,
  renewal,
}: {
  plan: string;
  contacts: number;
  contactLimit: number;
  messages: number;
  messageLimit: number;
  renewal: Date | null;
}) {
  return (
    <Card>
      <CardContent>
        <p className="text-xs uppercase tracking-[0.16em] text-ink-soft">Subscription</p>
        <h2 className="mt-2 font-display text-3xl">{plan}</h2>
        <p className="mt-4 text-sm text-ink-soft">Contacts {contacts} / {contactLimit}</p>
        <p className="text-sm text-ink-soft">Outbound messages this month {messages} / {messageLimit}</p>
        <p className="mt-2 text-sm text-ink-soft">Period ends {formatDate(renewal)}</p>
        <Link href="/dashboard/billing" className="mt-4 inline-block text-sm text-forest-800">
          Review billing
        </Link>
      </CardContent>
    </Card>
  );
}
