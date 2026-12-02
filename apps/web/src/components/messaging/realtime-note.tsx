"use client";

export function RealtimeNote() {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  return (
    <p className="text-sm text-ink-soft">
      {configured
        ? "Supabase is configured. Realtime subscriptions are not attached in this stage, so this inbox does not pretend to update live."
        : "Supabase Realtime is not configured."}
    </p>
  );
}
