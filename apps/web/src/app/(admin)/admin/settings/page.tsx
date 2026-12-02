import { PageHeader } from "@/components/layout/page-header";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { databaseUrl, isEncryptionConfigured, isSupabaseConfigured } from "@/lib/env";
import { providerReadiness } from "@/modules/billing/providers";
import { getEmbeddedSignupReadiness } from "@/modules/whatsapp/config";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Platform settings" };

export default function AdminSettingsPage() {
  const checks = [
    ["Database", Boolean(databaseUrl())],
    ["Supabase Auth", isSupabaseConfigured()],
    ["Supabase service role", Boolean(createServiceRoleClient())],
    ["Credential encryption key", isEncryptionConfigured()],
    ["Redis", Boolean(process.env.REDIS_URL)],
    ["Meta Embedded Signup", getEmbeddedSignupReadiness().ready],
    ["M-Pesa", providerReadiness("MPESA").configured],
    ["Card provider", providerReadiness("STRIPE").configured],
  ] as const;
  return (
    <div className="space-y-6">
      <PageHeader title="Platform settings" description="This list shows whether a setting is present. Secret values are not rendered. Promote an administrator with npm run admin:promote -- person@example.com after they have registered." />
      <ul className="space-y-2 text-sm">
        {checks.map(([label, ready]) => (
          <li key={label} className="flex justify-between rounded-2xl border border-line bg-card px-4 py-3">
            <span>{label}</span>
            <span>{ready ? "Configured" : "Missing"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
