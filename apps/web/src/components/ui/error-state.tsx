export function ErrorState({ title, description }: { title: string; description: string }) {
  return (
    <div role="alert" className="rounded-3xl border border-danger/30 bg-white px-6 py-8">
      <p className="text-xs uppercase tracking-[0.16em] text-danger">Needs attention</p>
      <h2 className="mt-2 font-display text-3xl text-ink">{title}</h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft">{description}</p>
    </div>
  );
}
