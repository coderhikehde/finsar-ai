"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, ArrowRightLeft, ShieldAlert } from "lucide-react";
import type { Transaction } from "@/types/aml";
import { formatDateTimeIst, formatInr, formatTimeIst, formatRelative } from "@/lib/format";
import { burstGroups } from "@/lib/derive";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function isStructured(transaction: Transaction): boolean {
  const amount = Number(transaction.amount);
  return amount >= 45_000 && amount < 50_000;
}

export function TransactionList({
  transactions,
  accountNumber,
  highlightBursts = false,
  emptyHint = "No transactions in this window.",
  className
}: {
  transactions: Transaction[];
  accountNumber?: string;
  highlightBursts?: boolean;
  emptyHint?: string;
  className?: string;
}) {
  const burstMembership = React.useMemo(() => {
    if (!highlightBursts) return new Map<number, { size: number; total: number }>();
    const map = new Map<number, { size: number; total: number }>();
    for (const group of burstGroups(transactions)) {
      const total = group.reduce((sum, entry) => sum + Number(entry.amount), 0);
      for (const entry of group) {
        map.set(entry.id, { size: group.length, total });
      }
    }
    return map;
  }, [transactions, highlightBursts]);

  const sorted = React.useMemo(
    () => [...transactions].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [transactions]
  );

  if (sorted.length === 0) {
    return <p className="px-4 py-8 text-center text-sm text-muted-foreground">{emptyHint}</p>;
  }

  return (
    <ul className={cn("divide-y divide-border", className)} aria-label="Transaction timeline">
      {sorted.map((transaction) => {
        const incoming = accountNumber ? transaction.toAccount === accountNumber : false;
        const outgoing = accountNumber ? transaction.fromAccount === accountNumber : false;
        const structured = isStructured(transaction);
        const burst = burstMembership.get(transaction.id);
        return (
          <li
            key={transaction.id}
            className={cn(
              "flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-3",
              burst && "border-l-2 border-l-warning bg-warning/[0.04]",
              structured && !burst && "border-l-2 border-l-destructive/70"
            )}
          >
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full",
                incoming ? "bg-success/10 text-success" : outgoing ? "bg-info/10 text-info" : "bg-muted text-muted-foreground"
              )}
              aria-hidden="true"
            >
              {incoming ? <ArrowDownLeft className="size-4" /> : outgoing ? <ArrowUpRight className="size-4" /> : <ArrowRightLeft className="size-4" />}
            </span>

            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-1.5 text-[13px]">
                <span className="font-medium">{transaction.fromAccount}</span>
                <span className="text-muted-foreground" aria-hidden="true">
                  →
                </span>
                <span className="font-medium">{transaction.toAccount}</span>
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <Badge variant="muted" className="px-1.5 py-0 font-mono text-[10px]">
                  {transaction.channel}
                </Badge>
                <time dateTime={transaction.timestamp} title={formatDateTimeIst(transaction.timestamp)}>
                  {formatTimeIst(transaction.timestamp)} · {formatRelative(transaction.timestamp)}
                </time>
                {structured && (
                  <Badge variant="danger" className="px-1.5 py-0">
                    PAN threshold
                  </Badge>
                )}
                {burst && (
                  <Badge variant="warning" className="px-1.5 py-0">
                    Burst · {burst.size} txns · {formatInr(burst.total)}
                  </Badge>
                )}
              </div>
              {transaction.flagReason && (
                <p className="mt-1 flex items-start gap-1 text-[11px] leading-relaxed text-warning">
                  <ShieldAlert className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                  {transaction.flagReason}
                </p>
              )}
            </div>

            <div className="shrink-0 text-left sm:text-right">
              <p
                className={cn(
                  "text-sm font-semibold tabular",
                  incoming ? "text-success" : outgoing ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {incoming ? "+" : outgoing ? "−" : ""}
                {formatInr(transaction.amount)}
              </p>
              <p className="text-[10px] text-muted-foreground">{incoming ? "credit" : outgoing ? "debit" : "external"}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
