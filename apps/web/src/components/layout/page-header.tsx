import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/ui/breadcrumb";

export function PageHeader({
  title,
  description,
  action,
  crumbs,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  crumbs?: Crumb[];
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {crumbs ? (
          <div className="mb-3">
            <Breadcrumbs items={crumbs} />
          </div>
        ) : null}
        <h1 className="font-display text-4xl text-forest-950">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}
