import { acceptInvitationAction } from "@/modules/organizations/actions";
import { requireSession } from "@/modules/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Invitation" };
export const dynamic = "force-dynamic";

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireSession();
  const { token } = await params;
  const query = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
      <h1 className="font-display text-4xl text-forest-950">Join an organisation</h1>
      <p className="mt-3 text-sm leading-6 text-ink-soft">
        You are signed in as {session.profile.email}. The invitation is accepted only when that email matches.
      </p>
      {query.error ? <p className="mt-4 text-sm text-danger">{query.error}</p> : null}
      <form action={acceptInvitationAction} className="mt-6">
        <input type="hidden" name="token" value={token} />
        <button type="submit" className="rounded-full bg-forest-800 px-4 py-2 text-sm text-paper">
          Accept invitation
        </button>
      </form>
    </main>
  );
}
