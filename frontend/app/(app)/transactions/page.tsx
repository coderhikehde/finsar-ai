"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowLeftRight, Filter, Info, Plus, RotateCcw, Waves } from "lucide-react";
import { useAccounts } from "@/lib/queries";
import { burstGroups } from "@/lib/derive";
import { formatInr, formatDateTimeIst, istDateKey } from "@/lib/format";
import type { Transaction } from "@/types/aml";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { DataTable } from "@/components/data/data-table";
import { NewTransactionDialog } from "@/components/transactions/new-transaction-dialog";

interface TransactionRow extends Transaction {
  direction: "Credit" | "Debit" | "External";
  structured: boolean;
  burstSize: number | null;
  burstTotal: number | null;
}

export default function TransactionsPage() {
  const accountsQuery = useAccounts();
  const [newTransactionOpen, setNewTransactionOpen] = React.useState(false);
  const [accountFilter, setAccountFilter] = React.useState("ALL");
  const [direction, setDirection] = React.useState("ALL");
  const [channel, setChannel] = React.useState("ALL");
  const [minAmount, setMinAmount] = React.useState("");
  const [flaggedOnly, setFlaggedOnly] = React.useState(false);
  const [fromDate, setFromDate] = React.useState("");
  const [toDate, setToDate] = React.useState("");

  const accounts = React.useMemo(() => accountsQuery.data?.accounts ?? [], [accountsQuery.data]);
  const transactions = React.useMemo(() => accountsQuery.data?.recentTransactions ?? [], [accountsQuery.data]);
  const monitored = React.useMemo(() => new Set(accounts.map((account) => account.accountNumber)), [accounts]);
  const channels = React.useMemo(() => [...new Set(transactions.map((transaction) => transaction.channel))].sort(), [transactions]);

  const filtered = React.useMemo(() => {
    const minimum = Number(minAmount);
    return transactions.filter((transaction) => {
      if (accountFilter !== "ALL" && transaction.fromAccount !== accountFilter && transaction.toAccount !== accountFilter) {
        return false;
      }
      const directionOf = monitored.has(transaction.toAccount)
        ? "Credit"
        : monitored.has(transaction.fromAccount)
          ? "Debit"
          : "External";
      if (direction !== "ALL" && directionOf !== direction) return false;
      if (channel !== "ALL" && transaction.channel !== channel) return false;
      if (minAmount && Number(transaction.amount) < (Number.isFinite(minimum) ? minimum : 0)) return false;
      if (flaggedOnly && !transaction.flagReason) return false;
      const day = istDateKey(transaction.timestamp);
      if (fromDate && day < fromDate) return false;
      if (toDate && day > toDate) return false;
      return true;
    });
  }, [transactions, accountFilter, direction, channel, minAmount, flaggedOnly, fromDate, toDate, monitored]);

  const rows = React.useMemo<TransactionRow[]>(() => {
    const bursts = new Map<number, { size: number; total: number }>();
    for (const group of burstGroups(filtered)) {
      const total = group.reduce((sum, entry) => sum + Number(entry.amount), 0);
      group.forEach((entry) => bursts.set(entry.id, { size: group.length, total }));
    }
    return filtered.map((transaction) => {
      const burst = bursts.get(transaction.id);
      const amount = Number(transaction.amount);
      return {
        ...transaction,
        direction: monitored.has(transaction.toAccount)
          ? "Credit"
          : monitored.has(transaction.fromAccount)
            ? "Debit"
            : "External",
        structured: amount >= 45_000 && amount < 50_000 && monitored.has(transaction.toAccount),
        burstSize: burst?.size ?? null,
        burstTotal: burst?.total ?? null
      };
    });
  }, [filtered, monitored]);

  const burstWindowCount = React.useMemo(() => burstGroups(filtered).length, [filtered]);
  const totalAmount = rows.reduce((sum, row) => sum + Number(row.amount), 0);

  const columns = React.useMemo<ColumnDef<TransactionRow, unknown>[]>(
    () => [
      {
        accessorKey: "timestamp",
        header: "Timestamp (IST)",
        cell: ({ row }) => (
          <span title={formatDateTimeIst(row.original.timestamp)} className="whitespace-nowrap text-xs">
            {formatDateTimeIst(row.original.timestamp)}
          </span>
        )
      },
      {
        id: "flow",
        header: "Flow",
        accessorFn: (row) => `${row.fromAccount} ${row.toAccount}`,
        cell: ({ row }) => (
          <span className="font-mono text-[11px]">
            {row.original.fromAccount} <span className="text-muted-foreground">→</span> {row.original.toAccount}
          </span>
        )
      },
      {
        accessorKey: "channel",
        header: "Channel",
        cell: ({ row }) => <Badge variant="muted">{row.original.channel}</Badge>
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => (
          <span className={`text-[13px] font-medium tabular ${row.original.direction === "Credit" ? "text-success" : ""}`}>
            {row.original.direction === "Credit" ? "+" : row.original.direction === "Debit" ? "−" : ""}
            {formatInr(row.original.amount)}
          </span>
        )
      },
      {
        accessorKey: "direction",
        header: "Direction",
        cell: ({ row }) => <Badge variant="secondary">{row.original.direction}</Badge>
      },
      {
        id: "signals",
        header: "Signals",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.structured && <Badge variant="danger">Structured</Badge>}
            {row.original.burstSize && (
              <Badge variant="warning" className="gap-1">
                <Waves className="size-3" />
                Burst {row.original.burstSize}
              </Badge>
            )}
            {row.original.flagReason && <Badge variant="info">Flagged</Badge>}
            {!row.original.structured && !row.original.burstSize && !row.original.flagReason && (
              <span className="text-xs text-muted-foreground">—</span>
            )}
          </div>
        )
      },
      {
        accessorKey: "flagReason",
        header: "Flag reason",
        cell: ({ row }) => (
          <span className="block max-w-[260px] truncate text-xs text-muted-foreground">
            {row.original.flagReason ?? "—"}
          </span>
        )
      }
    ],
    []
  );

  const resetFilters = () => {
    setAccountFilter("ALL");
    setDirection("ALL");
    setChannel("ALL");
    setMinAmount("");
    setFlaggedOnly(false);
    setFromDate("");
    setToDate("");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Monitoring"
        title="Transactions"
        description="Explore the recent transaction feed with burst-window detection and structured-credit highlighting."
        actions={
          <Button onClick={() => setNewTransactionOpen(true)}>
            <Plus className="size-4" />
            New transaction
          </Button>
        }
      />

      <NewTransactionDialog open={newTransactionOpen} onOpenChange={setNewTransactionOpen} />

      <div className="flex items-start gap-2.5 rounded-lg border border-info/25 bg-info/5 px-4 py-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
        <p>
          This explorer reads the <span className="font-medium">recent transaction feed</span> returned by{" "}
          <code className="rounded bg-muted px-1 font-mono text-xs">/api/aml/accounts</code>. Account 360 uses the
          paginated per-account query endpoint for deeper history.
        </p>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 border-b border-border">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Filter className="size-4 text-accent" aria-hidden="true" />
              Filters
            </CardTitle>
            <CardDescription>Narrow the stream by account, direction, channel, amount and date.</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </CardHeader>
        <CardContent className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="txn-account" className="text-xs">Account</Label>
            <Select value={accountFilter} onValueChange={setAccountFilter}>
              <SelectTrigger id="txn-account"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All accounts</SelectItem>
                {accounts.map((account) => (
                  <SelectItem key={account.accountNumber} value={account.accountNumber}>
                    #{account.accountNumber} · {account.holderName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="txn-direction" className="text-xs">Direction</Label>
            <Select value={direction} onValueChange={setDirection}>
              <SelectTrigger id="txn-direction"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All directions</SelectItem>
                <SelectItem value="Credit">Credit</SelectItem>
                <SelectItem value="Debit">Debit</SelectItem>
                <SelectItem value="External">External</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="txn-channel" className="text-xs">Channel</Label>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger id="txn-channel"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All channels</SelectItem>
                {channels.map((value) => (
                  <SelectItem key={value} value={value}>{value}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="txn-min" className="text-xs">Minimum amount (₹)</Label>
            <Input id="txn-min" type="number" min={0} step={1000} value={minAmount} onChange={(event) => setMinAmount(event.target.value)} placeholder="e.g. 45000" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="txn-from" className="text-xs">From date</Label>
            <Input id="txn-from" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="txn-to" className="text-xs">To date</Label>
            <Input id="txn-to" type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
          </div>
          <div className="flex items-end pb-1.5">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={flaggedOnly} onCheckedChange={(value) => setFlaggedOnly(Boolean(value))} id="txn-flagged" />
              Flagged only
            </label>
          </div>
          <div className="flex items-end justify-end pb-1 text-xs text-muted-foreground">
            {rows.length} matched
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Transactions" value={String(rows.length)} hint="After filters" />
        <Stat label="Total amount" value={formatInr(totalAmount)} hint="Sum of filtered rows" />
        <Stat label="Burst windows" value={String(burstWindowCount)} hint="10-minute rolling window" />
        <Stat label="Structured credits" value={String(rows.filter((row) => row.structured).length)} hint="₹45,000–₹49,999 credits" />
      </div>

      {accountsQuery.isLoading ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : accountsQuery.isError ? (
        <ErrorState
          message={accountsQuery.error instanceof Error ? accountsQuery.error.message : "Unable to load transactions."}
          onRetry={() => void accountsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          caption="Recent transaction stream with burst and structuring signals"
          filterPlaceholder="Filter transactions…"
          csvFilename="finsar-transactions.csv"
          csvColumns={[
            { header: "Timestamp", value: (row) => row.timestamp },
            { header: "From", value: (row) => row.fromAccount },
            { header: "To", value: (row) => row.toAccount },
            { header: "Amount", value: (row) => row.amount },
            { header: "Channel", value: (row) => row.channel },
            { header: "Direction", value: (row) => row.direction },
            { header: "Structured", value: (row) => (row.structured ? "yes" : "no") },
            { header: "Burst size", value: (row) => row.burstSize ?? "" },
            { header: "Flag reason", value: (row) => row.flagReason ?? "" }
          ]}
          emptyState={
            <EmptyState
              icon={ArrowLeftRight}
              title="No transactions match these filters"
              description="Reset the filters or widen the amount and date ranges."
              action={<Button variant="outline" size="sm" onClick={resetFilters}>Reset filters</Button>}
            />
          }
        />
      )}
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3 shadow-card">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular">{value}</p>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}
