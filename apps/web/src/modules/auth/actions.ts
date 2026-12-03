"use server";

import {
  fieldErrors,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@chatflow/shared";
import { redirect } from "next/navigation";
import { errorState, idleState, runAction, type ActionState } from "@/lib/action";
import { safeNextPath } from "@/lib/paths";
import { appUrl, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/modules/auth/session";

function authUnavailable(): ActionState {
  return errorState(
    "Supabase Auth is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY on the server.",
  );
}

export async function loginAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    if (!isSupabaseConfigured()) {
      return authUnavailable();
    }
    const parsed = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });
    if (!parsed.success) {
      return errorState("Check the form and try again.", fieldErrors(parsed.error));
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error || !data.user) {
      return errorState(error?.message ?? "Login failed.");
    }
    await ensureProfile({ id: data.user.id, email: data.user.email ?? parsed.data.email });
    redirect(safeNextPath(String(formData.get("next") ?? "")));
  });
}

export async function registerAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    if (!isSupabaseConfigured()) {
      return authUnavailable();
    }
    const parsed = registerSchema.safeParse({
      fullName: formData.get("fullName"),
      email: formData.get("email"),
      password: formData.get("password"),
    });
    if (!parsed.success) {
      return errorState("Check the form and try again.", fieldErrors(parsed.error));
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.fullName },
        emailRedirectTo: appUrl(),
      },
    });
    if (error || !data.user) {
      return errorState(error?.message ?? "Registration failed.");
    }
    await ensureProfile({
      id: data.user.id,
      email: data.user.email ?? parsed.data.email,
      fullName: parsed.data.fullName,
    });
    if (!data.session) {
      redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`);
    }
    redirect("/dashboard");
  });
}

export async function forgotPasswordAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    if (!isSupabaseConfigured()) {
      return authUnavailable();
    }
    const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
    if (!parsed.success) {
      return errorState("Enter the email address on the account.", fieldErrors(parsed.error));
    }
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: appUrl(),
    });
    if (error) {
      return errorState(error.message);
    }
    return {
      status: "success",
      message: "If that email can receive mail from Supabase, a reset link is on its way. Chatflow does not confirm whether the account exists.",
    };
  });
}

export async function resendVerificationAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    if (!isSupabaseConfigured()) {
      return authUnavailable();
    }
    const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
    if (!parsed.success) {
      return errorState("Enter a valid email address.", fieldErrors(parsed.error));
    }
    const supabase = await createClient();
    const { error } = await supabase.auth.resend({ type: "signup", email: parsed.data.email });
    if (error) {
      return errorState(error.message);
    }
    return { status: "success", message: "Verification email requested." };
  });
}

export async function updatePasswordAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    if (!isSupabaseConfigured()) {
      return authUnavailable();
    }
    const parsed = resetPasswordSchema.safeParse({ password: formData.get("password") });
    if (!parsed.success) {
      return errorState("Use at least 10 characters.", fieldErrors(parsed.error));
    }
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) {
      return errorState(error.message);
    }
    redirect("/dashboard");
  });
}

export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
