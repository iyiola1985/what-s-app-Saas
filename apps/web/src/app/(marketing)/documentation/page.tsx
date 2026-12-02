import type { Metadata } from "next";

export const metadata: Metadata = { title: "Documentation" };

export default function DocumentationPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-8 px-5 py-16 text-sm leading-7 text-ink-soft">
      <h1 className="font-display text-5xl text-ink">Documentation</h1>
      <section>
        <h2 className="font-display text-3xl text-ink">Authentication</h2>
        <p>People sign in with Supabase email and password. Chatflow stores a profile keyed by the Supabase user id and does not store passwords. API clients use a workspace key instead of a user session.</p>
      </section>
      <section>
        <h2 className="font-display text-3xl text-ink">Contacts</h2>
        <p><code>GET /api/v1/contacts</code> requires <code>contacts:read</code>. <code>POST /api/v1/contacts</code> requires <code>contacts:write</code>. An opted-in contact must include <code>consentSource</code>. Omitting consent stores <code>UNKNOWN</code>.</p>
      </section>
      <section>
        <h2 className="font-display text-3xl text-ink">Webhooks</h2>
        <p>Endpoints and event subscriptions can be saved. Chatflow does not deliver webhook events in this stage, and it does not mark deliveries as successful.</p>
      </section>
      <section>
        <h2 className="font-display text-3xl text-ink">Errors</h2>
        <p>API responses are <code>{`{ ok: true, data }`}</code> or <code>{`{ ok: false, error: { code, message } }`}</code>.</p>
      </section>
      <section>
        <h2 className="font-display text-3xl text-ink">Not in this stage</h2>
        <p>Embedded Signup token exchange, outbound WhatsApp sending, inbound webhook processing, payment capture, and automation execution.</p>
      </section>
    </article>
  );
}
