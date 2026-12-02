import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Alert({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="status"
      className={cn("rounded-2xl border border-line bg-paper px-4 py-3 text-sm leading-6 text-ink", className)}
      {...props}
    />
  );
}
