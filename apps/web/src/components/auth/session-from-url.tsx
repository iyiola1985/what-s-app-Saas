"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export function SessionFromUrl() {
  const router = useRouter();

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(window.location.search);
    const hasSession = hash.has("access_token") || query.has("code");
    if (!hasSession) {
      return;
    }
    const type = hash.get("type") ?? query.get("type");
    const supabase = createBrowserSupabase();
    if (!supabase) {
      return;
    }
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    const code = query.get("code");
    const establish = code
      ? supabase.auth.exchangeCodeForSession(code)
      : accessToken && refreshToken
        ? supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        : supabase.auth.getSession();
    void establish.then(({ data, error }) => {
      if (error || !data.session) {
        return;
      }
      router.replace(type === "recovery" ? "/reset-password" : "/dashboard");
      router.refresh();
    });
  }, [router]);

  return null;
}
