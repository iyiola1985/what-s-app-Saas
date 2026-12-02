import Link from "next/link";
import { requirePlatformAdmin } from "@/modules/auth/session";

export const dynamic = "force-dynamic";

const links: ReadonlyArray<readonly [string, string]> = [
  ["/admin", "Overview"],
  ["/admin/organizations", "Organisations"],
  ["/admin/users", "Users"],
  ["/admin/subscriptions", "Subscriptions"],
  ["/admin/usage", "Usage"],
  ["/admin/audit-logs", "Audit logs"],
  ["/admin/settings", "Settings"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePlatformAdmin();
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line px-6 py-4">
        <p className="text-xs uppercase tracking-[0.16em] text-forest-700">Platform administration</p>
        <p className="text-sm text-ink-soft">{session.profile.email}</p>
      </header>
      <div className="grid lg:grid-cols-[220px_1fr]">
        <nav className="flex gap-2 overflow-x-auto border-b border-line px-4 py-4 lg:block lg:space-y-2 lg:border-b-0 lg:border-r lg:px-4" aria-label="Administration">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="block rounded-full px-3 py-2 text-sm hover:bg-paper-2">
              {label}
            </Link>
          ))}
          <Link href="/dashboard" className="block px-3 py-2 text-sm text-ink-soft">
            Back to workspace
          </Link>
        </nav>
        <div className="px-6 py-8">{children}</div>
      </div>
    </div>
  );
}
