export type TenantOwned = {
  organizationId: string;
};

export function requireTenantRecord<T extends TenantOwned>(
  record: T | null | undefined,
  organizationId: string,
): T | null {
  if (!record) {
    return null;
  }
  if (record.organizationId !== organizationId) {
    return null;
  }
  return record;
}

export function contactLookupWhere(organizationId: string, id: string) {
  return { id, organizationId, deletedAt: null as null };
}

export function tenantListWhere(organizationId: string) {
  return { organizationId, deletedAt: null as null };
}

export function assertCanAddMember(
  existingUserIds: readonly string[],
  userId: string,
): void {
  if (existingUserIds.includes(userId)) {
    throw new Error("ALREADY_MEMBER");
  }
}

export function tenantIdFromAuth(authenticatedOrganizationId: string): string {
  return authenticatedOrganizationId;
}
