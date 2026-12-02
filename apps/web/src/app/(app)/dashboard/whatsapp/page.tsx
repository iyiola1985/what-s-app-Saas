import { roleHasPermission } from "@chatflow/shared";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { disconnectWhatsAppAction } from "@/modules/whatsapp/actions";
import { getEmbeddedSignupReadiness } from "@/modules/whatsapp/config";
import { listWhatsAppAccounts } from "@/modules/whatsapp/service";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "WhatsApp" };

export default async function WhatsAppPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "whatsapp:read")) {
    return <ErrorState title="WhatsApp is unavailable" description="You need permission to view WhatsApp accounts." />;
  }
  const readiness = getEmbeddedSignupReadiness();
  const accounts = await listWhatsAppAccounts(context.active.organizationId);
  const canManage = roleHasPermission(context.active.role, "whatsapp:manage");
  return (
    <div className="space-y-8">
      <PageHeader title="WhatsApp" description="Connections use the official Cloud API and Embedded Signup. QR pairing is not supported." />
      <section className="rounded-3xl border border-line bg-card p-6">
        <h2 className="font-display text-2xl">Add a WhatsApp Business account</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">{readiness.message}</p>
        {readiness.missing.length > 0 ? (
          <ul className="mt-4 list-disc pl-5 text-sm text-ink-soft">
            {readiness.missing.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-ink-soft">App id {readiness.appId}. Config id {readiness.configId}. The browser SDK is not loaded because the code exchange is not implemented.</p>
        )}
        <button type="button" disabled className="mt-5 rounded-full bg-forest-800 px-4 py-2 text-sm text-paper opacity-50">
          Launch Embedded Signup
        </button>
      </section>
      {accounts.length === 0 ? (
        <EmptyState title="No WhatsApp account is connected" description="Chatflow has not created a placeholder connection. Accounts appear only after a real Cloud API link is stored." />
      ) : (
        <ul className="space-y-4">
          {accounts.map((account) => (
            <li key={account.id} className="rounded-3xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl">{account.name}</h2>
                  <p className="text-sm text-ink-soft">{account.businessName || "No business name stored"} · WABA {account.wabaId || "not set"}</p>
                </div>
                <StatusBadge value={account.status} />
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {account.phoneNumbers.map((number) => (
                  <li key={number.id} className="flex justify-between">
                    <span>{number.displayNumber} · {number.verifiedName || "Unverified"}</span>
                    <StatusBadge value={number.status} />
                  </li>
                ))}
                {account.phoneNumbers.length === 0 ? <li className="text-ink-soft">No phone numbers stored.</li> : null}
              </ul>
              {canManage ? (
                <form action={disconnectWhatsAppAction} className="mt-4">
                  <input type="hidden" name="accountId" value={account.id} />
                  <button type="submit" className="text-sm text-danger">Disconnect inside Chatflow</button>
                  <p className="mt-1 text-xs text-ink-soft">This does not call Meta to revoke the token.</p>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
