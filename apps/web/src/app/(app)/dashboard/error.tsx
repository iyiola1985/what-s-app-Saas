"use client";

export default function DashboardError({ error }: { error: Error }) {
  return (
    <div role="alert" className="rounded-3xl border border-danger/30 bg-card px-6 py-8">
      <h1 className="font-display text-3xl">This page could not be loaded</h1>
      <p className="mt-3 text-sm text-ink-soft">{error.message}</p>
    </div>
  );
}
