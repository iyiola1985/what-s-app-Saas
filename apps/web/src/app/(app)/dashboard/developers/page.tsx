import { roleHasPermission } from "@chatflow/shared";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { appUrl } from "@/lib/env";
import { apiRequestCount, listApiKeys } from "@/modules/developers/service";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Developers" };

export default async function DevelopersDashboardPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "developers:read")) {
    return <ErrorState title="Developer tools are unavailable" description="Your role cannot view the developer area." />;
  }
  const [keys, requests] = await Promise.all([
    listApiKeys(context.active.organizationId),
    apiRequestCount(context.active.organizationId),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader title="Developers" description="Keys authenticate as this organisation. Do not put a key in frontend code." />
      <p className="text-sm text-ink-soft">API requests recorded this month: {requests}</p>
      <pre className="overflow-x-auto rounded-3xl bg-forest-950 p-5 text-sm text-paper">{`curl ${appUrl()}/api/v1/me \\
  -H "Authorization: Bearer cf_live_your_key"`}</pre>
      <ul className="space-y-2 text-sm">
        {keys.map((key) => (
          <li key={key.id}>{key.name} · {key.prefix}…{key.lastFour} · {key.revokedAt ? "revoked" : "active"}</li>
        ))}
      </ul>
      <div className="flex gap-4 text-sm">
        <Link href="/dashboard/api-keys" className="text-forest-800">Manage keys</Link>
        <Link href="/dashboard/webhooks" className="text-forest-800">Webhooks</Link>
        <Link href="/documentation" className="text-forest-800">Public docs</Link>
      </div>
    </div>
  );
}
