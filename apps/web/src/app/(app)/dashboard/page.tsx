import { OrganizationForm } from "@/components/organizations/organization-form";
import { RecentCampaigns, RecentConversations, SamplePreview, StatCard, UsageCard } from "@/components/dashboard/summary";
import { PageHeader } from "@/components/layout/page-header";
import { contactLabel } from "@/lib/utils";
import { getDashboardSummary } from "@/modules/dashboard/queries";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage() {
  const context = await requireOrgContext();
  if (!context.active) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <PageHeader title="Create your organisation" description="Chatflow keeps messages, contacts, and keys inside a workspace. You can belong to more than one." />
        <OrganizationForm mode="create" />
      </div>
    );
  }
  const summary = await getDashboardSummary(context.active.organizationId);
  return (
    <div className="space-y-8">
      <PageHeader
        title={context.active.organization.name}
        description={`${context.active.organization.country} · ${context.active.organization.timezone} · ${context.active.role}`}
      />
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Messages" value={summary.total} hint="All stored messages" />
        <StatCard label="Sent" value={summary.sent} hint="Outbound sent, delivered, or read" />
        <StatCard label="Delivered" value={summary.delivered} hint="Delivered or read" />
        <StatCard label="Read" value={summary.read} hint="Marked read" />
        <StatCard label="Failed" value={summary.failed} hint="Provider or local failure" />
        <StatCard label="Numbers" value={summary.numbers} hint="Connected WhatsApp numbers" />
        <StatCard label="Contacts" value={summary.contacts} hint="Not deleted" />
        <StatCard label="Campaigns" value={summary.activeCampaigns} hint="Scheduled or running" />
      </section>
      {summary.hasRecords ? null : <SamplePreview />}
      <section className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="rounded-3xl border border-line bg-card px-6 py-5">
          <h2 className="font-display text-2xl">Recent conversations</h2>
          <RecentConversations
            items={summary.conversations.map((conversation) => ({
              id: conversation.id,
              name: contactLabel(conversation.contact),
              preview: conversation.messages[0]?.body ?? "No message body stored.",
              when: conversation.lastMessageAt,
            }))}
          />
        </div>
        <UsageCard
          plan={summary.plan}
          contacts={summary.contacts}
          contactLimit={summary.limits.contacts}
          messages={summary.monthlyMessages}
          messageLimit={summary.limits.monthlyMessages}
          renewal={summary.subscription?.currentPeriodEnd ?? null}
        />
      </section>
      <section className="rounded-3xl border border-line bg-card px-6 py-5">
        <h2 className="font-display text-2xl">Recent campaigns</h2>
        <RecentCampaigns
          items={summary.campaigns.map((campaign) => ({
            id: campaign.id,
            name: campaign.name,
            status: campaign.status,
            recipients: campaign._count.recipients,
          }))}
        />
      </section>
    </div>
  );
}
