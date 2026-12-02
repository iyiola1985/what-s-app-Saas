import Link from "next/link";
import type { ReactNode } from "react";
import { MarketingMenu } from "@/components/layout/marketing-menu";

const links: ReadonlyArray<readonly [string, string]> = [
  ["Features", "/features"],
  ["Pricing", "/pricing"],
  ["Developers", "/developers"],
  ["Documentation", "/documentation"],
  ["Contact", "/contact"],
];

export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="font-display text-3xl text-forest-900">
          Chatflow
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-ink-soft md:flex" aria-label="Primary">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="hover:text-forest-800">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <MarketingMenu />
          <Link href="/login" className="rounded-full px-3 py-2 text-sm hover:bg-paper-2">
            Log in
          </Link>
          <Link href="/register" className="rounded-full bg-forest-800 px-4 py-2 text-sm text-paper">
            Create workspace
          </Link>
        </div>
      </header>
      <main id="content">{children}</main>
      <footer className="mt-20 border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-ink-soft sm:flex-row sm:justify-between">
          <p>Chatflow. WhatsApp Cloud API operations for teams.</p>
          <div className="flex gap-4">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
