"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

const STATIC_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  alerts: "Alerts",
  cases: "Cases",
  accounts: "Accounts",
  transactions: "Transactions",
  network: "Network Graph",
  regulations: "Regulations",
  reports: "Reports",
  audit: "Audit Log",
  settings: "Settings"
};

function labelForSegment(segment: string, index: number, segments: string[]): string {
  const decoded = decodeURIComponent(segment);
  if (STATIC_LABELS[decoded]) return STATIC_LABELS[decoded];
  const parent = segments[index - 1];
  if (parent === "accounts") return `Account #${decoded}`;
  if (parent === "reports") return `Report #${decoded}`;
  if (parent === "cases") return decoded;
  return decoded;
}

export function Breadcrumbs({ className }: { className?: string }) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0", className)}>
      <ol className="flex items-center gap-1 text-[13px] text-muted-foreground">
        <li>
          <Link href="/dashboard" className="flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground" aria-label="Dashboard">
            <Home className="size-3.5" aria-hidden="true" />
          </Link>
        </li>
        {segments.map((segment, index) => {
          const href = `/${segments.slice(0, index + 1).join("/")}`;
          const last = index === segments.length - 1;
          const label = labelForSegment(segment, index, segments);
          return (
            <li key={href} className="flex min-w-0 items-center gap-1">
              <ChevronRight className="size-3 shrink-0 text-muted-foreground/60" aria-hidden="true" />
              {last ? (
                <span className="truncate font-medium text-foreground" aria-current="page">
                  {label}
                </span>
              ) : (
                <Link href={href} className="truncate rounded px-0.5 py-0.5 hover:text-foreground">
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
