import { BoundForm } from "@/components/forms/bound-form";
import { TextField } from "@/components/forms/fields";
import { resendVerificationAction } from "@/modules/auth/actions";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Verify email" };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const params = await searchParams;
  return (
    <div className="space-y-5">
      <h1 className="font-display text-4xl">Check your email</h1>
      <p className="text-sm leading-6 text-ink-soft">
        Confirm the address before signing in if your Supabase project requires verification. Chatflow cannot mark the address verified by itself.
      </p>
      <BoundForm action={resendVerificationAction} submit="Resend email">
        <TextField label="Email" name="email" type="email" defaultValue={params.email ?? ""} required />
      </BoundForm>
    </div>
  );
}
