import { BoundForm } from "@/components/forms/bound-form";
import { TextField } from "@/components/forms/fields";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/paths";
import { loginAction } from "@/modules/auth/actions";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  return (
    <div className="space-y-5">
      <h1 className="font-display text-4xl">Log in</h1>
      {isSupabaseConfigured() ? null : (
        <p className="text-sm leading-6 text-ink-soft">
          Supabase is not configured, so login cannot succeed. Add the publishable project URL and key, then restart the app.
        </p>
      )}
      <BoundForm action={loginAction} submit="Log in">
        <input type="hidden" name="next" value={next} />
        <TextField label="Email" name="email" type="email" autoComplete="email" required />
        <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
      </BoundForm>
      <p className="text-sm text-ink-soft">
        <Link href="/forgot-password">Forgot password</Link>
        {" · "}
        <Link href="/register">Create an account</Link>
      </p>
    </div>
  );
}
