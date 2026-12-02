import { roleHasPermission, webhookEvents } from "@chatflow/shared";
import { BoundForm } from "@/components/forms/bound-form";
import { TextField } from "@/components/forms/fields";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { createWebhookAction, toggleWebhookAction } from "@/modules/developers/actions";
import { listWebhooks } from "@/modules/developers/service";
import { requireOrgContext } from "@/modules/organizations/context";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Webhooks" };

export default async function WebhooksPage() {
  const context = await requireOrgContext();
  if (!context.active || !roleHasPermission(context.active.role, "webhooks:manage")) {
    return <ErrorState title="Webhooks are restricted" description="Your role cannot manage webhook endpoints." />;
  }
  const endpoints = await listWebhooks(context.active.organizationId);
  return (
    <div className="space-y-8">
      <PageHeader title="Webhooks" description="Endpoints are stored. Chatflow does not deliver events yet, and it does not record fake successes." />
      <ul className="space-y-3">
        {endpoints.map((endpoint) => (
          <li key={endpoint.id} className="rounded-3xl border border-line bg-card px-5 py-4 text-sm">
            <p className="font-medium">{endpoint.url}</p>
            <p className="text-ink-soft">{endpoint.events.join(", ")} · secret {endpoint.secretPrefix}… · {endpoint.enabled ? "enabled" : "disabled"}</p>
            <form action={toggleWebhookAction} className="mt-2">
              <input type="hidden" name="id" value={endpoint.id} />
              <input type="hidden" name="enabled" value={endpoint.enabled ? "false" : "true"} />
              <button type="submit">{endpoint.enabled ? "Disable" : "Enable"}</button>
            </form>
          </li>
        ))}
        {endpoints.length === 0 ? <li className="text-sm text-ink-soft">No endpoints.</li> : null}
      </ul>
      <BoundForm action={createWebhookAction} submit="Save endpoint">
        <TextField label="URL" name="url" type="url" required placeholder="https://example.com/chatflow" />
        <TextField label="Description" name="description" />
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Events</legend>
          {webhookEvents.map((event) => (
            <label key={event} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="events" value={event} />
              {event}
            </label>
          ))}
        </fieldset>
      </BoundForm>
    </div>
  );
}
