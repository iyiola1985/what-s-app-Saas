import { requireTenantRecord } from "@chatflow/shared";

export async function readContactForOrg<T extends { organizationId: string }>(
  repo: { findById(id: string): Promise<T | null> },
  organizationId: string,
  id: string,
): Promise<T | null> {
  const record = await repo.findById(id);
  return requireTenantRecord(record, organizationId);
}
