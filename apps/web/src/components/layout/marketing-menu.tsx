"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const links = [
  ["Features", "/features"],
  ["Pricing", "/pricing"],
  ["Developers", "/developers"],
  ["Documentation", "/documentation"],
  ["Contact", "/contact"],
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
] as const;

export function MarketingMenu() {
  return (
    <Dialog>
      <DialogTrigger className="rounded-full p-2 hover:bg-paper-2 md:hidden" aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Menu</DialogTitle>
        <nav className="mt-4 flex flex-col gap-2" aria-label="Mobile">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="rounded-2xl px-3 py-2 text-sm hover:bg-paper">
              {label}
            </Link>
          ))}
        </nav>
      </DialogContent>
    </Dialog>
  );
}
