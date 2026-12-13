"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bell, CheckCheck, FileText, Snowflake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { listFreezeRequests } from "@/lib/api";
import { getCases, subscribeToCases } from "@/lib/journal";
import { formatRelative } from "@/lib/format";
import type { CaseRecord } from "@/types/aml";

const EMPTY: CaseRecord[] = [];

interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  href: string;
  kind: "freeze" | "sar";
}

export function NotificationsMenu() {
  const [open, setOpen] = React.useState(false);
  const cases = React.useSyncExternalStore(subscribeToCases, getCases, () => EMPTY);
  const freezeQuery = useQuery({
    queryKey: ["freeze-requests"],
    queryFn: listFreezeRequests,
    staleTime: 60_000
  });

  const items = React.useMemo<NotificationItem[]>(() => {
    const pendingFreezes = (freezeQuery.data ?? [])
      .filter((request) => request.status === "PENDING")
      .map<NotificationItem>((request) => ({
        id: `freeze:${request.id}`,
        title: `Freeze approval pending · #${request.accountNumber}`,
        detail: `Requested by ${request.requestedBy}`,
        time: request.requestedAt,
        href: "/reports?tab=freeze",
        kind: "freeze"
      }));
    const pendingSars = cases
      .filter((entry) => entry.result.sarReport.status !== "FILED")
      .map<NotificationItem>((entry) => ({
        id: `sar:${entry.result.sarReport.id}`,
        title: `${entry.result.sarReport.referenceNumber} awaiting action`,
        detail: `Account #${entry.result.accountNumber} · ${entry.result.sarReport.status.replaceAll("_", " ")}`,
        time: entry.result.sarReport.createdAt,
        href: `/reports/${entry.result.sarReport.id}`,
        kind: "sar"
      }));
    return [...pendingFreezes, ...pendingSars].sort((a, b) => b.time.localeCompare(a.time));
  }, [cases, freezeQuery.data]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications${items.length ? `, ${items.length} pending` : ""}`}>
          <Bell className="size-4" />
          {items.length > 0 && (
            <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">
              {items.length > 9 ? "9+" : items.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <span className="text-xs text-muted-foreground">{items.length} pending</span>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
            <CheckCheck className="size-5 text-success" aria-hidden="true" />
            <p className="text-sm font-medium">You are all caught up</p>
            <p className="text-xs text-muted-foreground">
              Pending freeze approvals and SARs saved in this browser will appear here.
            </p>
          </div>
        ) : (
          <ul className="max-h-80 divide-y divide-border overflow-y-auto scrollbar-thin">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/60"
                >
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted">
                    {item.kind === "freeze" ? (
                      <Snowflake className="size-3.5 text-info" aria-hidden="true" />
                    ) : (
                      <FileText className="size-3.5 text-warning" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium leading-snug">{item.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{item.detail}</span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{formatRelative(item.time)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-border px-4 py-2 text-[11px] leading-relaxed text-muted-foreground">
          Derived from the freeze-approval API and SARs saved in this browser.
        </div>
      </PopoverContent>
    </Popover>
  );
}
