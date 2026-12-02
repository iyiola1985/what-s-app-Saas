import { PageHeader } from "@/components/layout/page-header";
import { formatDate } from "@/lib/utils";
import { listAuditLogs } from "@/modules/admin/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Audit logs" };

export default async function AdminAuditPage() {
  const logs = await listAuditLogs();
  return (
    <div className="space-y-6">
      <PageHeader title="Audit logs" />
      <ul className="space-y-2 text-sm">
        {logs.map((log) => (
          <li key={log.id}>
            {formatDate(log.createdAt)} · {log.action} · {log.organization?.name ?? "platform"} · {log.actor?.email ?? "system"}
          </li>
        ))}
        {logs.length === 0 ? <li className="text-ink-soft">No audit events.</li> : null}
      </ul>
    </div>
  );
}
