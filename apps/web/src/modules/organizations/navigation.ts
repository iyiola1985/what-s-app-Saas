import { roleHasPermission, type MemberRole, type Permission } from "@chatflow/shared";
import type { ShellNavItem } from "@/components/layout/app-shell";

const items: (ShellNavItem & { permission: Permission })[] = [
  { href: "/dashboard", label: "Overview", icon: "overview", permission: "org:read" },
  { href: "/dashboard/inbox", label: "Inbox", icon: "inbox", permission: "inbox:read" },
  { href: "/dashboard/campaigns", label: "Campaigns", icon: "campaigns", permission: "campaigns:read" },
  { href: "/dashboard/contacts", label: "Contacts", icon: "contacts", permission: "contacts:read" },
  { href: "/dashboard/automations", label: "Automations", icon: "automations", permission: "automations:read" },
  { href: "/dashboard/whatsapp", label: "WhatsApp", icon: "whatsapp", permission: "whatsapp:read" },
  { href: "/dashboard/analytics", label: "Analytics", icon: "analytics", permission: "analytics:read" },
  { href: "/dashboard/developers", label: "Developers", icon: "developers", permission: "developers:read" },
  { href: "/dashboard/api-keys", label: "API keys", icon: "keys", permission: "api_keys:manage" },
  { href: "/dashboard/webhooks", label: "Webhooks", icon: "webhooks", permission: "webhooks:manage" },
  { href: "/dashboard/billing", label: "Billing", icon: "billing", permission: "billing:read" },
  { href: "/dashboard/team", label: "Team", icon: "team", permission: "members:read" },
  { href: "/dashboard/settings", label: "Settings", icon: "settings", permission: "org:read" },
];

export function navigationForRole(role: MemberRole): ShellNavItem[] {
  return items
    .filter((item) => roleHasPermission(role, item.permission))
    .map(({ href, label, icon }) => ({ href, label, icon }));
}
