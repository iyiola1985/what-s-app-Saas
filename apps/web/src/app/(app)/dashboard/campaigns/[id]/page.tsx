import { getPrisma } from "@chatflow/database";
import { roleHasPermission } from "@chatflow/shared";
import { BoundForm } from "@/components/forms/bound-form";
import { AreaField, TextField } from "@/components/forms/fields";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { contactLabel, formatDate } from "@/lib/utils";
import { addRecipientAction, campaignStatusAction, deleteCampaignAction, updateCampaignAction } from "@/modules/campaigns/actions";
import { getCampaign } from "@/modules/campaigns/service";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Campaign" };

export default async function CampaignDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "campaigns:read")) {
    return <ErrorState title="Campaign unavailable" description="You cannot read campaigns." />;
  }
  const { id } = await params;
  const query = await searchParams;
  const campaign = await getCampaign(context.active.organizationId, id);
  if (!campaign) {
    notFound();
  }
  const contacts = await getPrisma().contact.findMany({
    where: { organizationId: context.active.organizationId, deletedAt: null, optInStatus: { not: "OPTED_OUT" } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const canWrite = roleHasPermission(context.active.role, "campaigns:write");
  const counts = { PENDING: 0, SENT: 0, FAILED: 0, SKIPPED: 0 };
  for (const recipient of campaign.recipients) {
    counts[recipient.status] += 1;
  }
  const scheduledValue = campaign.scheduledAt
    ? new Date(campaign.scheduledAt.getTime() - campaign.scheduledAt.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
    : "";
  return (
    <div className="space-y-8">
      <PageHeader
        title={campaign.name}
        description={campaign.body || "No message body yet."}
        crumbs={[{ href: "/dashboard/campaigns", label: "Campaigns" }, { label: campaign.name }]}
      />
      {query.error ? (
        <p role="alert" className="rounded-2xl border border-danger/30 bg-card px-4 py-3 text-sm text-danger">
          {query.error}
        </p>
      ) : null}
      <StatusBadge value={campaign.status} />
      <p className="text-sm text-ink-soft">Scheduled for {formatDate(campaign.scheduledAt)}. Created by {campaign.createdBy.fullName || campaign.createdBy.email}.</p>
      <section className="rounded-3xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl">Recipient status</h2>
        <p className="mt-2 text-sm text-ink-soft">These counts come from saved recipient rows. Nothing has been sent to WhatsApp.</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-4 text-sm">
          <div><dt className="text-ink-soft">Pending</dt><dd className="font-display text-3xl">{counts.PENDING}</dd></div>
          <div><dt className="text-ink-soft">Sent</dt><dd className="font-display text-3xl">{counts.SENT}</dd></div>
          <div><dt className="text-ink-soft">Failed</dt><dd className="font-display text-3xl">{counts.FAILED}</dd></div>
          <div><dt className="text-ink-soft">Skipped</dt><dd className="font-display text-3xl">{counts.SKIPPED}</dd></div>
        </dl>
      </section>
      {canWrite && campaign.status === "DRAFT" ? (
        <div className="space-y-4">
          <BoundForm action={updateCampaignAction} submit="Save draft">
            <input type="hidden" name="id" value={campaign.id} />
            <TextField label="Name" name="name" required defaultValue={campaign.name} />
            <AreaField label="Body" name="body" defaultValue={campaign.body ?? ""} />
            <TextField label="Schedule" name="scheduledAt" type="datetime-local" defaultValue={scheduledValue} />
          </BoundForm>
          <form action={deleteCampaignAction}>
            <input type="hidden" name="id" value={campaign.id} />
            <button type="submit" className="rounded-full border border-danger/40 px-4 py-2 text-sm text-danger">Delete draft</button>
          </form>
        </div>
      ) : null}
      {canWrite ? (
        <div className="flex flex-wrap gap-3">
          {["SCHEDULED", "DRAFT", "CANCELLED"].map((status) => (
            <form key={status} action={campaignStatusAction}>
              <input type="hidden" name="id" value={campaign.id} />
              <input type="hidden" name="status" value={status} />
              <button type="submit" className="rounded-full border border-line px-4 py-2 text-sm">Mark {status.toLowerCase()}</button>
            </form>
          ))}
        </div>
      ) : null}
      <section>
        <h2 className="font-display text-2xl">Recipients</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {campaign.recipients.map((recipient) => (
            <li key={recipient.id} className="flex justify-between">
              <span>{contactLabel(recipient.contact)}</span>
              <StatusBadge value={recipient.status} />
            </li>
          ))}
          {campaign.recipients.length === 0 ? <li className="text-ink-soft">No recipients yet.</li> : null}
        </ul>
      </section>
      {canWrite && contacts.length > 0 ? (
        <BoundForm action={addRecipientAction} submit="Add recipient">
          <input type="hidden" name="campaignId" value={campaign.id} />
          <label htmlFor="contactId" className="text-sm font-medium">Contact</label>
          <select id="contactId" name="contactId" className="h-11 w-full rounded-xl border border-line px-3">
            {contacts.map((contact) => (
              <option key={contact.id} value={contact.id}>
                {contactLabel(contact)} · {contact.optInStatus}
              </option>
            ))}
          </select>
        </BoundForm>
      ) : null}
    </div>
  );
}
