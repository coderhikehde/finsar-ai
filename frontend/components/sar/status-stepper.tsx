import { Check, Circle, FileCheck2, GitPullRequest, Scale, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STEPS = [
  { status: "DRAFT", label: "Draft", icon: Circle },
  { status: "UNDER_REVIEW", label: "Under review", icon: Send },
  { status: "APPROVED", label: "Approved", icon: Scale },
  { status: "FILED", label: "Filed", icon: FileCheck2 }
];

const ORDER: Record<string, number> = {
  DRAFT: 0,
  UNDER_REVIEW: 1,
  ESCALATED: 1,
  APPROVED: 2,
  FILED: 3,
  REJECTED: 1
};

export function StatusStepper({ status, className }: { status: string; className?: string }) {
  const normalised = status.toUpperCase();
  const current = ORDER[normalised] ?? 0;
  const terminalBranch = normalised === "REJECTED" || normalised === "ESCALATED";

  return (
    <div className={cn("space-y-2", className)}>
      <ol className="flex flex-wrap items-center gap-1.5" aria-label="SAR lifecycle status">
        {STEPS.map((step, index) => {
          const done = index < current || normalised === "FILED";
          const active = index === current && normalised !== "FILED";
          return (
            <li key={step.status} className="flex items-center gap-1.5">
              <span
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
                  done
                    ? "border-success/30 bg-success/10 text-success"
                    : active
                      ? "border-primary/30 bg-primary/5 text-primary"
                      : "border-border text-muted-foreground"
                )}
                aria-current={active ? "step" : undefined}
              >
                {done ? <Check className="size-3" aria-hidden="true" /> : <step.icon className="size-3" aria-hidden="true" />}
                {step.label}
              </span>
              {index < STEPS.length - 1 && <span className="h-px w-4 bg-border sm:w-6" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
      {terminalBranch && (
        <div className="flex items-center gap-2 text-xs">
          <Badge variant={normalised === "REJECTED" ? "danger" : "warning"} className="gap-1">
            <GitPullRequest className="size-3" aria-hidden="true" />
            {normalised === "REJECTED" ? "Rejected" : "Escalated"}
          </Badge>
          <span className="text-muted-foreground">
            {normalised === "REJECTED"
              ? "This SAR is closed. No further transitions are allowed."
              : "A senior analyst or compliance officer must review the escalation."}
          </span>
        </div>
      )}
    </div>
  );
}
