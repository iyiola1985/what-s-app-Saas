import { getPrisma } from "@chatflow/database";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { contactLabel, formatDate } from "@/lib/utils";
import { requireOrgContext } from "@/modules/organizations/context";
import { roleHasPermission } from "@chatflow/shared";
import type { Metadata } from "next";
import { RealtimeNote } from "@/components/messaging/realtime-note";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "inbox:read")) {
    return <ErrorState title="Inbox is unavailable" description="Create an organisation or ask an owner for inbox access." />;
  }
  const conversations = await getPrisma().conversation.findMany({
    where: { organizationId: context.active.organizationId },
    orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
    include: { contact: true, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  return (
    <div className="space-y-6">
      <PageHeader title="Inbox" description="Conversations appear here after the WhatsApp Cloud API webhook stores them. Sending from this screen is not enabled." />
      <RealtimeNote />
      {conversations.length === 0 ? (
        <EmptyState title="No conversations" description="Chatflow will not invent a thread. Connect the Cloud API in a later stage to receive messages." />
      ) : (
        <ul className="divide-y divide-line rounded-3xl border border-line bg-card">
          {conversations.map((conversation) => (
            <li key={conversation.id} className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="font-medium">{contactLabel(conversation.contact)}</p>
                <p className="text-sm text-ink-soft">{conversation.messages[0]?.body ?? "No message"}</p>
              </div>
              <time className="text-xs text-ink-soft">{formatDate(conversation.lastMessageAt)}</time>
            </li>
          ))}
        </ul>
      )}
      <form className="rounded-3xl border border-line bg-card p-5 opacity-70">
        <label htmlFor="reply" className="text-sm font-medium">Reply</label>
        <textarea id="reply" disabled className="mt-2 min-h-24 w-full rounded-xl border border-line bg-paper px-3 py-2" placeholder="Outbound replies are disabled until the Cloud API sender exists." />
      </form>
    </div>
  );
}
