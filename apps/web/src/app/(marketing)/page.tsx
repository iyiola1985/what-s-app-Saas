import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      <section className="mx-auto grid max-w-6xl gap-12 px-5 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-forest-700">WhatsApp Cloud API · Kenya and beyond</p>
          <h1 className="mt-4 max-w-xl font-display text-6xl leading-[0.95] text-forest-950 sm:text-7xl">
            The shared phone is not an operations desk.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-ink-soft">
            Chatflow is a multi-tenant workspace for WhatsApp Business accounts: consented contacts, campaign records, team roles, and a developer API. Messages move only through the official Cloud API.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="rounded-full bg-forest-800 px-5 py-3 text-sm text-paper">
              Start a workspace
            </Link>
            <Link href="/features" className="rounded-full border border-line bg-card px-5 py-3 text-sm">
              See the product
            </Link>
          </div>
        </div>
        <aside className="rounded-[2rem] border border-line bg-forest-950 p-4 text-paper shadow-sm">
          <p className="px-3 pt-2 text-xs uppercase tracking-[0.16em] text-forest-200">Product interface</p>
          <div className="mt-4 space-y-3 rounded-[1.5rem] bg-forest-900 p-4">
            {[
              ["Amina · Westlands", "Template approved. Waiting to schedule."],
              ["Harbour Books", "Opt-out recorded from the reply."],
              ["Field team", "Three numbers, one workspace."],
            ].map(([title, body]) => (
              <div key={title} className="rounded-2xl bg-white/5 px-4 py-3">
                <p className="text-sm">{title}</p>
                <p className="text-xs text-forest-200">{body}</p>
              </div>
            ))}
          </div>
        </aside>
      </section>
      <section className="mx-auto grid max-w-6xl gap-px overflow-hidden rounded-[2rem] border border-line bg-line px-0 md:grid-cols-3">
        {[
          ["Tenancy", "Every record belongs to an organisation. Roles are checked on the server."],
          ["Consent", "A phone number is not permission. Opt-in keeps its source and time."],
          ["Official API", "No QR pairing and no WhatsApp Web automation. Cloud API only."],
        ].map(([title, body]) => (
          <article key={title} className="bg-card px-6 py-8">
            <h2 className="font-display text-3xl text-forest-950">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-ink-soft">{body}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
