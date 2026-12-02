import { formatUsd, PLANS, roleHasPermission } from "@chatflow/shared";
import { getPrisma } from "@chatflow/database";
import { BoundForm } from "@/components/forms/bound-form";
import { SelectField } from "@/components/forms/fields";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";
import { changePlanAction } from "@/modules/billing/actions";
import { providerReadiness } from "@/modules/billing/providers";
import { currentPlanCode } from "@/modules/billing/service";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "billing:read")) {
    return <ErrorState title="Billing is unavailable" description="You need permission to view billing." />;
  }
  const organizationId = context.active.organizationId;
  const [plan, subscription, invoices, payments] = await Promise.all([
    currentPlanCode(organizationId),
    getPrisma().subscription.findUnique({ where: { organizationId }, include: { plan: true } }),
    getPrisma().invoice.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
    getPrisma().payment.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
  ]);
  const mpesa = providerReadiness("MPESA");
  const stripe = providerReadiness("STRIPE");
  const canManage = roleHasPermission(context.active.role, "billing:manage");
  return (
    <div className="space-y-8">
      <PageHeader title="Billing" description={`Current plan: ${plan}. Status ${subscription?.status ?? "missing"}. Period ends ${formatDate(subscription?.currentPeriodEnd)}.`} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((item) => (
          <article key={item.code} className="rounded-3xl border border-line bg-card p-5">
            <h2 className="font-display text-2xl">{item.name}</h2>
            <p className="mt-2 text-sm text-ink-soft">{formatUsd(item.monthlyPriceCents)} / month</p>
            <p className="mt-2 text-sm text-ink-soft">{item.limits.monthlyMessages.toLocaleString()} messages · {item.limits.contacts.toLocaleString()} contacts</p>
            {item.code === plan ? <p className="mt-3 text-sm text-forest-800">Current</p> : null}
          </article>
        ))}
      </div>
      <section className="rounded-3xl border border-line bg-card p-5 text-sm leading-6 text-ink-soft">
        <p>M-Pesa: {mpesa.message}</p>
        <p>Card payments: {stripe.message}</p>
      </section>
      {canManage ? (
        <BoundForm action={changePlanAction} submit="Request plan change">
          <SelectField label="Plan" name="plan" defaultValue={plan}>
            {PLANS.map((item) => (
              <option key={item.code} value={item.code}>{item.name}</option>
            ))}
          </SelectField>
          <SelectField label="Provider" name="provider" defaultValue="MPESA">
            <option value="MPESA">M-Pesa</option>
            <option value="STRIPE">International card provider</option>
          </SelectField>
        </BoundForm>
      ) : null}
      <section>
        <h2 className="font-display text-2xl">History</h2>
        {invoices.length === 0 && payments.length === 0 ? <p className="mt-2 text-sm text-ink-soft">No invoices or payments have been recorded.</p> : null}
        <ul className="mt-3 space-y-2 text-sm">
          {invoices.map((invoice) => (
            <li key={invoice.id} className="flex items-center justify-between">
              <span>{invoice.number} · {formatUsd(invoice.amountCents)}</span>
              <StatusBadge value={invoice.status} />
            </li>
          ))}
          {payments.map((payment) => (
            <li key={payment.id} className="flex items-center justify-between">
              <span>{payment.provider} · {formatUsd(payment.amountCents)}</span>
              <StatusBadge value={payment.status} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
