"use client";

import {
  BarChart3,
  Bell,
  Code2,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageCircle,
  Settings,
  Users,
  Webhook,
  Workflow,
  Inbox,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/modules/auth/actions";
import { switchOrganizationAction } from "@/modules/organizations/actions";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  inbox: Inbox,
  campaigns: Megaphone,
  contacts: Users,
  automations: Workflow,
  whatsapp: MessageCircle,
  analytics: BarChart3,
  developers: Code2,
  keys: KeyRound,
  webhooks: Webhook,
  billing: CreditCard,
  team: Users,
  settings: Settings,
};

export type ShellNavItem = { href: string; label: string; icon: string };
export type ShellOrg = { id: string; name: string };
export type ShellNotice = { id: string; label: string; detail: string };

export function AppShell({
  children,
  nav,
  organizations,
  activeOrgId,
  userName,
  userEmail,
  notices,
}: {
  children: React.ReactNode;
  nav: ShellNavItem[];
  organizations: ShellOrg[];
  activeOrgId: string | null;
  userName: string;
  userEmail: string;
  notices: ShellNotice[];
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/dashboard" className="px-4 py-5 font-display text-2xl text-paper">
        Chatflow
      </Link>
      <nav className="flex-1 space-y-1 px-3" aria-label="Workspace">
        {nav.map((item) => {
          const Icon = icons[item.icon] ?? LayoutDashboard;
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3 py-2 text-sm text-forest-100 hover:bg-white/10",
                active && "bg-white/15 text-white",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {collapsed ? <span className="sr-only">{item.label}</span> : item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[auto_1fr]">
      <aside className={cn("hidden bg-forest-950 text-paper lg:block", collapsed ? "w-20" : "w-64")}>{sidebar}</aside>
      <div>
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur">
          <button type="button" className="rounded-full p-2 hover:bg-paper-2 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu className="h-5 w-5" />
          </button>
          <button type="button" className="hidden rounded-full px-3 py-2 text-sm text-ink-soft hover:bg-paper-2 lg:inline" onClick={() => setCollapsed((value) => !value)}>
            {collapsed ? "Expand" : "Collapse"}
          </button>
          <form action={switchOrganizationAction} className="min-w-0 flex-1">
            <label className="sr-only" htmlFor="organizationId">
              Workspace
            </label>
            <select
              id="organizationId"
              name="organizationId"
              defaultValue={activeOrgId ?? ""}
              onChange={(event) => event.currentTarget.form?.requestSubmit()}
              className="h-10 max-w-xs rounded-full border border-line bg-card px-3 text-sm"
            >
              {organizations.length === 0 ? <option value="">No organisation</option> : null}
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
                </option>
              ))}
            </select>
          </form>
          <Dialog>
            <DialogTrigger asChild>
              <button type="button" className="rounded-full p-2 hover:bg-paper-2" aria-label="Notifications">
                <Bell className="h-5 w-5" />
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Activity</DialogTitle>
              <ul className="mt-4 space-y-3">
                {notices.length === 0 ? <li className="text-sm text-ink-soft">No organisation activity yet.</li> : null}
                {notices.map((notice) => (
                  <li key={notice.id} className="rounded-2xl bg-paper px-3 py-2 text-sm">
                    <span className="block font-medium">{notice.label}</span>
                    <span className="text-ink-soft">{notice.detail}</span>
                  </li>
                ))}
              </ul>
            </DialogContent>
          </Dialog>
          <DropdownMenu>
            <DropdownMenuTrigger className="rounded-full border border-line bg-card px-3 py-2 text-sm">
              {userName}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem disabled>{userEmail}</DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <form action={logoutAction}>
                  <button type="submit">Log out</button>
                </form>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <div className="px-4 py-8 sm:px-8">{children}</div>
      </div>
      {mobileOpen ? (
        <div className="fixed inset-0 z-30 bg-forest-950 lg:hidden">
          <button type="button" className="absolute right-4 top-4 text-sm text-paper" onClick={() => setMobileOpen(false)}>
            Close
          </button>
          {sidebar}
        </div>
      ) : null}
    </div>
  );
}
