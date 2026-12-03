export function selectActiveMembership<T extends { organizationId: string }>(
  memberships: readonly T[],
  requestedOrganizationId: string | undefined,
): T | null {
  if (memberships.length === 0) {
    return null;
  }
  return memberships.find((member) => member.organizationId === requestedOrganizationId) ?? memberships[0] ?? null;
}
