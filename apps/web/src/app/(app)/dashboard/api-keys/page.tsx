import { apiKeyScopes, roleHasPermission } from "@chatflow/shared";
import { BoundForm } from "@/components/forms/bound-form";
import { TextField } from "@/components/forms/fields";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { formatDate } from "@/lib/utils";
import { revokeApiKeyAction, createApiKeyAction } from "@/modules/developers/actions";
import { apiRequestCount, listApiKeys } from "@/modules/developers/service";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "API keys" };

export default async function ApiKeysPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "api_keys:manage")) {
    return <ErrorState title="API keys are restricted" description="Only roles with key management can open this page." />;
  }
  const [keys, requests] = await Promise.all([
    listApiKeys(context.active.organizationId),
    apiRequestCount(context.active.organizationId),
  ]);
  return (
    <div className="space-y-8">
      <PageHeader title="API keys" description={`Authenticated requests this month: ${requests}. The full key is shown once.`} />
      <ul className="space-y-3">
        {keys.map((key) => (
          <li key={key.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-card px-5 py-4 text-sm">
            <div>
              <p className="font-medium">{key.name}</p>
              <p className="text-ink-soft">{key.prefix}…{key.lastFour} · {key.scopes.join(", ")} · last used {formatDate(key.lastUsedAt)}</p>
            </div>
            {key.revokedAt ? <span>Revoked</span> : (
              <form action={revokeApiKeyAction}>
                <input type="hidden" name="id" value={key.id} />
                <button type="submit" className="text-danger">Revoke</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <BoundForm action={createApiKeyAction} submit="Create key">
        <TextField label="Name" name="name" required />
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Permissions</legend>
          {apiKeyScopes.map((scope) => (
            <label key={scope} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="scopes" value={scope} />
              {scope}
            </label>
          ))}
        </fieldset>
      </BoundForm>
    </div>
  );
}
