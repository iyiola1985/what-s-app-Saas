import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-5 py-16 text-sm leading-7 text-ink-soft">
      <h1 className="font-display text-5xl text-ink">Terms</h1>
      <p>Customers must use the WhatsApp Business Platform within Meta’s terms, including template approval and opt-in rules. Chatflow does not provide unofficial WhatsApp access.</p>
      <p>Paid plans are listed for planning. A subscription is not marked paid unless a real payment provider confirms it. That confirmation path is not implemented yet.</p>
      <p>Have counsel replace this notice before a commercial launch.</p>
    </article>
  );
}
