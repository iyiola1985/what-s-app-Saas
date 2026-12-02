import type { Metadata } from "next";

export const metadata: Metadata = { title: "Features" };

const features = [
  ["Organisations", "A person can belong to more than one workspace. Slugs, country, timezone, and currency are stored with the organisation."],
  ["Roles", "Owner, admin, manager, agent, developer, and viewer. Permissions are enforced on the server, not by hiding a button."],
  ["Contacts", "Search, filters, groups, tags, and CSV import. Consent is a separate field with a source and a timestamp."],
  ["Campaigns", "Draft, schedule, and cancel. Starting a send is refused until the Cloud API sender exists."],
  ["Developers", "API keys are shown once and stored as hashes. Webhook endpoints keep a hashed signing secret."],
  ["Administration", "Platform administrators are a database role, distinct from an organisation owner."],
];

export default function FeaturesPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="font-display text-5xl text-forest-950">What Stage 1 actually does</h1>
      <div className="mt-10 space-y-8">
        {features.map(([title, body]) => (
          <article key={title}>
            <h2 className="font-display text-3xl">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
