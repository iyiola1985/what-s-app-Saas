"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return <Sonner position="top-right" toastOptions={{ className: "rounded-2xl border border-line bg-card text-ink" }} />;
}
