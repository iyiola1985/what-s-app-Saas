import { formatUsd, PLANS } from "@chatflow/shared";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Pricing" };

export default function PricingPage() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-16">
      <p className="text-xs uppercase tracking-[0.18em] text-forest-700">Pricing</p>
      <h1 className="mt-3 max-w-2xl font-display text-5xl text-forest-950">Simple plans. No invented checkout.</h1>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-ink-soft">
        Prices are listed in USD. M-Pesa and international card checkout are prepared as provider interfaces and do not take payment until those integrations are implemented. The Free plan can be used without a payment provider.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => (
          <article key={plan.code} className="flex flex-col rounded-3xl border border-line bg-card p-6">
            <h2 className="font-display text-3xl">{plan.name}</h2>
            <p className="mt-3 text-sm leading-6 text-ink-soft">{plan.description}</p>
            <p className="mt-6 font-display text-4xl">{plan.monthlyPriceCents === 0 ? "USD 0" : formatUsd(plan.monthlyPriceCents)}</p>
            <ul className="mt-4 space-y-2 text-sm text-ink-soft">
              <li>{plan.limits.phoneNumbers} WhatsApp numbers</li>
              <li>{plan.limits.monthlyMessages.toLocaleString()} outbound messages / month</li>
              <li>{plan.limits.members} members</li>
              <li>{plan.limits.contacts.toLocaleString()} contacts</li>
            </ul>
          </article>
        ))}
      </div>
      <Link href="/register" className="mt-8 inline-block text-sm text-forest-800">
        Create a workspace on the Free plan
      </Link>
    </section>
  );
}
