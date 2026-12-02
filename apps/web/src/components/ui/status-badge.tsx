import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  CONNECTED: "border-forest-200 bg-forest-50 text-forest-800",
  ACTIVE: "border-forest-200 bg-forest-50 text-forest-800",
  OPTED_IN: "border-forest-200 bg-forest-50 text-forest-800",
  APPROVED: "border-forest-200 bg-forest-50 text-forest-800",
  COMPLETED: "border-forest-200 bg-forest-50 text-forest-800",
  SUCCESS: "border-forest-200 bg-forest-50 text-forest-800",
  PAID: "border-forest-200 bg-forest-50 text-forest-800",
  PENDING: "border-amber-200 bg-amber-50 text-warning",
  SCHEDULED: "border-amber-200 bg-amber-50 text-warning",
  DRAFT: "border-line bg-paper text-ink-soft",
  PAUSED: "border-line bg-paper text-ink-soft",
  UNKNOWN: "border-line bg-paper text-ink-soft",
  DISCONNECTED: "border-line bg-paper text-ink-soft",
  CANCELLED: "border-line bg-paper text-ink-soft",
  OPTED_OUT: "border-red-200 bg-red-50 text-danger",
  FAILED: "border-red-200 bg-red-50 text-danger",
  ERROR: "border-red-200 bg-red-50 text-danger",
  REVOKED: "border-red-200 bg-red-50 text-danger",
};

export function StatusBadge({ value }: { value: string }) {
  return <Badge className={cn("uppercase tracking-wide", tones[value] ?? "border-line bg-paper text-ink")}>{value.replaceAll("_", " ")}</Badge>;
}
