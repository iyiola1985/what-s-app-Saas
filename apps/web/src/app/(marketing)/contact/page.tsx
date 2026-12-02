import type { Metadata } from "next";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="font-display text-5xl text-forest-950">Contact</h1>
      <p className="mt-4 text-sm leading-6 text-ink-soft">
        Chatflow is being built for teams that operate from Kenya and serve customers elsewhere. Support hours for the hosted product are not open yet. Use your own deployment contact while the platform is in Stage 1.
      </p>
      <p className="mt-4 text-sm text-ink-soft">There is no contact form that pretends to file a ticket.</p>
    </section>
  );
}
