import "server-only";
import { enterTenant, getPrisma } from "@chatflow/database";
import { profileDraft } from "@chatflow/shared";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type AuthUser = { id: string; email: string };

export async function getAuthUser(): Promise<AuthUser | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    return null;
  }
  const claims = data.claims;
  const id = typeof claims.sub === "string" ? claims.sub : null;
  if (!id) {
    return null;
  }
  const email = typeof claims.email === "string" ? claims.email : "";
  enterTenant({ userId: id, organizationId: null });
  return { id, email };
}

export async function ensureProfile(input: { id: string; email: string; fullName?: string }) {
  const draft = profileDraft(input);
  enterTenant({ userId: draft.id, organizationId: null });
  return getPrisma().userProfile.upsert({
    where: { id: draft.id },
    update: {
      email: draft.email,
      ...(draft.fullName ? { fullName: draft.fullName } : {}),
    },
    create: draft,
  });
}

export async function requireSession() {
  const auth = await getAuthUser();
  if (!auth) {
    redirect("/login");
  }
  enterTenant({ userId: auth.id, organizationId: null });
  let profile = await getPrisma().userProfile.findUnique({ where: { id: auth.id } });
  if (!profile) {
    profile = await ensureProfile(auth);
  }
  if (profile.deletedAt) {
    redirect("/login");
  }
  return { auth, profile };
}

export async function requirePlatformAdmin() {
  const session = await requireSession();
  if (session.profile.platformRole !== "PLATFORM_ADMIN") {
    redirect("/dashboard");
  }
  return session;
}
