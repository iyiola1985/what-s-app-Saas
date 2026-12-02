import { BoundForm } from "@/components/forms/bound-form";
import { TextField } from "@/components/forms/fields";
import { forgotPasswordAction } from "@/modules/auth/actions";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-5">
      <h1 className="font-display text-4xl">Reset password</h1>
      <p className="text-sm leading-6 text-ink-soft">Supabase sends the reset email. Chatflow does not see the previous password.</p>
      <BoundForm action={forgotPasswordAction} submit="Send reset link">
        <TextField label="Email" name="email" type="email" required />
      </BoundForm>
    </div>
  );
}
