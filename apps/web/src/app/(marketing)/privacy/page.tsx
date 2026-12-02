import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-5 py-16 text-sm leading-7 text-ink-soft">
      <h1 className="font-display text-5xl text-ink">Privacy</h1>
      <p>Workspace data is scoped to an organisation. Passwords stay with Supabase Auth. API keys and webhook secrets are stored as hashes. Meta access tokens, when the integration exists, are encrypted with a server-side key and are not placed in browser code.</p>
      <p>This page is a product notice for the Stage 1 codebase. It is not a completed legal policy for a launched service. Have counsel review it before processing customer data in production.</p>
    </article>
  );
}
