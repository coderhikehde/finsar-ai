import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function RiskBadge({ score, className }: { score: number; className?: string }) {
  const variant = score >= 90 ? "danger" : score >= 70 ? "warning" : score >= 40 ? "info" : "success";
  const label = score >= 90 ? "Critical" : score >= 70 ? "High" : score >= 40 ? "Medium" : "Low";
  return (
    <Badge variant={variant} className={cn("tabular", className)}>
      {label} · {score}
    </Badge>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const normalised = status.toUpperCase();
  const variant =
    normalised === "FILED" || normalised === "APPROVED" || normalised === "NORMAL"
      ? "success"
      : normalised === "REJECTED"
        ? "danger"
        : normalised === "FROZEN" || normalised === "UNDER_INVESTIGATION"
          ? "danger"
          : normalised === "PENDING" || normalised === "DRAFT"
            ? "warning"
            : "info";
  return (
    <Badge variant={variant} className={cn("uppercase tracking-wide", className)}>
      {status.replaceAll("_", " ")}
    </Badge>
  );
}
