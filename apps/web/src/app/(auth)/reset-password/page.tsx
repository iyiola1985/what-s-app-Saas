"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ResetPasswordPage() {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    const password = String(formData.get("password") ?? "");
    const supabase = createBrowserSupabase();
    if (!supabase) {
      setMessage("Supabase is not configured.");
      setPending(false);
      return;
    }
    if (password.length < 10) {
      setMessage("Use at least 10 characters.");
      setPending(false);
      return;
    }
    const { error } = await supabase.auth.updateUser({ password });
    setMessage(error ? error.message : "Password updated. You can return to the workspace.");
    setPending(false);
  }

  return (
    <form action={onSubmit} className="space-y-4">
      <h1 className="font-display text-4xl">Choose a new password</h1>
      <p className="text-sm leading-6 text-ink-soft">
        Open this page from the Supabase recovery link so the browser has a recovery session. This form does not accept the old password.
      </p>
      {message ? <p className="text-sm">{message}</p> : null}
      <div className="space-y-2">
        <Label htmlFor="password">New password</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Working…" : "Update password"}
      </Button>
    </form>
  );
}
