import { BoundForm } from "@/components/forms/bound-form";
import { TextField } from "@/components/forms/fields";
import { isSupabaseConfigured } from "@/lib/env";
import { registerAction } from "@/modules/auth/actions";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <div className="space-y-5">
      <h1 className="font-display text-4xl">Create an account</h1>
      <p className="text-sm leading-6 text-ink-soft">Passwords are handled by Supabase and are not written to the Chatflow database.</p>
      {isSupabaseConfigured() ? null : <p className="text-sm text-danger">Supabase Auth is not configured.</p>}
      <BoundForm action={registerAction} submit="Create account">
        <TextField label="Full name" name="fullName" autoComplete="name" required />
        <TextField label="Email" name="email" type="email" autoComplete="email" required />
        <TextField label="Password" name="password" type="password" autoComplete="new-password" required />
      </BoundForm>
      <Link href="/login" className="text-sm text-ink-soft">
        Already registered
      </Link>
    </div>
  );
}
