import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Developers" };

export default function DevelopersPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="font-display text-5xl text-forest-950">An API that belongs to the organisation</h1>
      <p className="mt-4 text-sm leading-6 text-ink-soft">
        Keys use the prefix <code>cf_live_</code>. Send one as <code>Authorization: Bearer</code>. The organisation is taken from the key, never from the request body. Available routes in this stage are health, the key identity, and contacts.
      </p>
      <pre className="mt-8 overflow-x-auto rounded-3xl bg-forest-950 p-5 text-sm text-paper">{`curl -H "Authorization: Bearer cf_live_..." \\
  http://localhost:3000/api/v1/contacts`}</pre>
      <p className="mt-6 text-sm text-ink-soft">
        The example key is not a credential. Create one inside the workspace after you sign in.
      </p>
      <Link href="/documentation" className="mt-4 inline-block text-sm text-forest-800">
        Read the documentation
      </Link>
    </section>
  );
}
