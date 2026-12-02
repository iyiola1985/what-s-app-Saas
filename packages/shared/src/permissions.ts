export const memberRoles = [
  "OWNER",
  "ADMIN",
  "MANAGER",
  "AGENT",
  "DEVELOPER",
  "VIEWER",
] as const;

export type MemberRole = (typeof memberRoles)[number];

export const permissions = [
  "org:read",
  "org:update",
  "org:delete",
  "members:read",
  "members:invite",
  "members:update",
  "members:remove",
  "billing:read",
  "billing:manage",
  "contacts:read",
  "contacts:write",
  "campaigns:read",
  "campaigns:write",
  "inbox:read",
  "inbox:reply",
  "automations:read",
  "automations:write",
  "whatsapp:read",
  "whatsapp:manage",
  "analytics:read",
  "developers:read",
  "api_keys:manage",
  "webhooks:manage",
  "audit:read",
] as const;

export type Permission = (typeof permissions)[number];

const ALL: readonly Permission[] = permissions;

const MANAGER: readonly Permission[] = [
  "org:read",
  "members:read",
  "contacts:read",
  "contacts:write",
  "campaigns:read",
  "campaigns:write",
  "inbox:read",
  "inbox:reply",
  "automations:read",
  "automations:write",
  "whatsapp:read",
  "analytics:read",
  "audit:read",
];

const AGENT: readonly Permission[] = [
  "org:read",
  "contacts:read",
  "inbox:read",
  "inbox:reply",
];

const DEVELOPER: readonly Permission[] = [
  "org:read",
  "whatsapp:read",
  "analytics:read",
  "developers:read",
  "api_keys:manage",
  "webhooks:manage",
];

const VIEWER: readonly Permission[] = [
  "org:read",
  "members:read",
  "billing:read",
  "contacts:read",
  "campaigns:read",
  "inbox:read",
  "automations:read",
  "whatsapp:read",
  "analytics:read",
  "developers:read",
  "audit:read",
];

export function permissionsForRole(role: MemberRole): ReadonlySet<Permission> {
  switch (role) {
    case "OWNER":
      return new Set(ALL);
    case "ADMIN":
      return new Set(ALL.filter((permission) => permission !== "org:delete"));
    case "MANAGER":
      return new Set(MANAGER);
    case "AGENT":
      return new Set(AGENT);
    case "DEVELOPER":
      return new Set(DEVELOPER);
    case "VIEWER":
      return new Set(VIEWER);
    default: {
      const unknown: never = role;
      throw new Error(`Unknown organisation role: ${String(unknown)}`);
    }
  }
}

export function roleHasPermission(role: MemberRole, permission: Permission): boolean {
  return permissionsForRole(role).has(permission);
}

export function isMemberRole(value: string): value is MemberRole {
  return (memberRoles as readonly string[]).includes(value);
}
