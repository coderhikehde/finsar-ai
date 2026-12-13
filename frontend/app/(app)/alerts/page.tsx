"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { BellRing, Bookmark, Info, Save, Trash2, UserPlus } from "lucide-react";
import { useAccounts, useAlerts } from "@/lib/queries";
import { formatDateTimeIst, formatRelative, typologyLabel } from "@/lib/format";
import { readSavedViews, writeSavedViews } from "@/lib/journal";
import type { SavedView } from "@/types/aml";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/data/data-table";
import { toast } from "@/components/ui/toast";
import { downloadCsv } from "@/lib/download";

interface AlertRow {
  id: string;
  accountNumber: string;
  holderName: string;
  source: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  score: number;
  status: string;
  reason: string;
  detectedAt: string;
  caseId?: string;
  typology?: string;
}

const SEVERITY_VARIANT = {
  Critical: "danger",
  High: "warning",
  Medium: "info",
  Low: "success"
} as const;

function severityFrom(value: string): AlertRow["severity"] {
  switch (value.toUpperCase()) {
    case "CRITICAL":
      return "Critical";
    case "HIGH":
      return "High";
    case "MEDIUM":
      return "Medium";
    default:
      return "Low";
  }
}

const DEFAULT_VIEW: SavedView = {
  id: "all",
  name: "All signals",
  query: "",
  status: "ALL",
  createdAt: ""
};

export default function AlertsPage() {
  const router = useRouter();
  const accountsQuery = useAccounts();
  const alertsQuery = useAlerts({ size: 100 });
  const [views, setViews] = React.useState<SavedView[]>([]);
  const [activeViewId, setActiveViewId] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [viewName, setViewName] = React.useState("");

  React.useEffect(() => {
    setViews(readSavedViews());
  }, []);

  const accountsByNumber = React.useMemo(
    () => new Map((accountsQuery.data?.accounts ?? []).map((account) => [account.accountNumber, account])),
    [accountsQuery.data]
  );

  const rows = React.useMemo<AlertRow[]>(
    () =>
      (alertsQuery.data?.content ?? []).map((alert) => ({
        id: `alert:${alert.id}`,
        accountNumber: alert.accountNumber,
        holderName: accountsByNumber.get(alert.accountNumber)?.holderName ?? "Monitored account",
        source: "Detection rule",
        severity: severityFrom(alert.severity),
        score: alert.scoreContribution,
        status: alert.status,
        reason: `${typologyLabel(alert.typology)} · ${alert.title}`,
        detectedAt: alert.createdAt,
        typology: alert.typology
      })),
    [alertsQuery.data, accountsByNumber]
  );

  const filteredRows = React.useMemo(() => {
    if (statusFilter === "ALL") return rows;
    return rows.filter((row) => row.status.toUpperCase().includes(statusFilter));
  }, [rows, statusFilter]);

  const columns = React.useMemo<ColumnDef<AlertRow, unknown>[]>(
    () => [
      {
        id: "select",
        header: () => (
          <Checkbox
            checked={filteredRows.length > 0 && filteredRows.every((row) => selected.has(row.id))}
            onCheckedChange={(value) => {
              setSelected((current) => {
                const next = new Set(current);
                if (value) filteredRows.forEach((row) => next.add(row.id));
                else filteredRows.forEach((row) => next.delete(row.id));
                return next;
              });
            }}
            aria-label="Select all alerts"
          />
        ),
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <Checkbox
            checked={selected.has(row.original.id)}
            onCheckedChange={(value) => {
              setSelected((current) => {
                const next = new Set(current);
                if (value) next.add(row.original.id);
                else next.delete(row.original.id);
                return next;
              });
            }}
            onClick={(event) => event.stopPropagation()}
            aria-label={`Select alert for account ${row.original.accountNumber}`}
          />
        )
      },
      {
        accessorKey: "severity",
        header: "Severity",
        cell: ({ row }) => (
          <Badge variant={SEVERITY_VARIANT[row.original.severity]}>{row.original.severity}</Badge>
        )
      },
      {
        id: "customer",
        header: "Customer",
        accessorFn: (row) => `${row.holderName} ${row.accountNumber}`,
        cell: ({ row }) => (
          <div>
            <p className="text-[13px] font-medium">{row.original.holderName}</p>
            <p className="text-xs text-muted-foreground">#{row.original.accountNumber}</p>
          </div>
        )
      },
      {
        accessorKey: "source",
        header: "Source",
        cell: ({ row }) => <Badge variant="muted">{row.original.source}</Badge>
      },
      {
        accessorKey: "reason",
        header: "Reason",
        cell: ({ row }) => (
          <span className="block max-w-[320px] truncate text-xs text-muted-foreground">{row.original.reason}</span>
        )
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge variant={row.original.status === "FROZEN" ? "danger" : "warning"}>
            {row.original.status.replaceAll("_", " ")}
          </Badge>
        )
      },
      {
        accessorKey: "detectedAt",
        header: "Detected",
        cell: ({ row }) =>
          row.original.detectedAt ? (
            <span title={formatDateTimeIst(row.original.detectedAt)} className="text-xs text-muted-foreground">
              {formatRelative(row.original.detectedAt)}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Live feed</span>
          )
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            asChild
            onClick={(event) => event.stopPropagation()}
          >
            <Link
              href={
                row.original.caseId
                  ? `/cases/${encodeURIComponent(row.original.caseId)}`
                  : `/accounts/${row.original.accountNumber}`
              }
            >
              Open
            </Link>
          </Button>
        )
      }
    ],
    [filteredRows, selected]
  );

  const applyView = (view: SavedView) => {
    setActiveViewId(view.id);
    setQuery(view.query);
    setStatusFilter(view.status);
  };

  const saveView = () => {
    const name = viewName.trim();
    if (!name) return;
    const view: SavedView = {
      id: `view-${Date.now()}`,
      name,
      query,
      status: statusFilter,
      createdAt: new Date().toISOString()
    };
    const next = [...views, view];
    setViews(next);
    writeSavedViews(next);
    setActiveViewId(view.id);
    setSaveOpen(false);
    setViewName("");
    toast({ title: "View saved", description: `“${name}” is available in this browser.`, variant: "success" });
  };

  const deleteView = (id: string) => {
    const next = views.filter((view) => view.id !== id);
    setViews(next);
    writeSavedViews(next);
    if (activeViewId === id) applyView(DEFAULT_VIEW);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Triage"
        title="Alerts"
        description="Risk signals across monitored accounts and open investigations."
        actions={
          <Button variant="outline" asChild>
            <Link href="/accounts">
              <BellRing className="size-4" />
              Run an investigation
            </Link>
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-lg border border-info/25 bg-info/5 px-4 py-3 text-sm text-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
        <p className="leading-relaxed">
          <span className="font-medium">Alerts are served by the FinSAR detection engine.</span> Each row is a
          persisted rule alert with its score contribution and structured evidence. Bulk assignment is not yet exposed
          by the backend.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label htmlFor="alert-view" className="text-xs text-muted-foreground">
            Saved view
          </Label>
          <Select value={activeViewId} onValueChange={(value) => {
            const view = value === "all" ? DEFAULT_VIEW : views.find((candidate) => candidate.id === value);
            if (view) applyView(view);
          }}>
            <SelectTrigger id="alert-view" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All signals</SelectItem>
              {views.map((view) => (
                <SelectItem key={view.id} value={view.id}>
                  {view.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="alert-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger id="alert-status" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              <SelectItem value="OPEN">Open</SelectItem>
              <SelectItem value="CLOSED">Closed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button variant="outline" onClick={() => setSaveOpen(true)}>
          <Save className="size-4" />
          Save view
        </Button>

        {views.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {views.map((view) => (
              <span
                key={view.id}
                className="flex items-center gap-1 rounded-full border border-border bg-card px-2 py-1 text-xs"
              >
                <Bookmark className="size-3 text-muted-foreground" aria-hidden="true" />
                <button type="button" onClick={() => applyView(view)} className="hover:underline">
                  {view.name}
                </button>
                <button
                  type="button"
                  onClick={() => deleteView(view.id)}
                  aria-label={`Delete saved view ${view.name}`}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0}>
                <Button variant="outline" size="sm" disabled>
                  <UserPlus className="size-3.5" />
                  Assign
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>Bulk assignment is not yet exposed by the backend.</TooltipContent>
          </Tooltip>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const rowsToExport = rows.filter((row) => selected.has(row.id));
              downloadCsv("finsar-alerts.csv", rowsToExport, [
                { header: "Severity", value: (row) => row.severity },
                { header: "Customer", value: (row) => row.holderName },
                { header: "Account", value: (row) => row.accountNumber },
                { header: "Source", value: (row) => row.source },
                { header: "Status", value: (row) => row.status },
                { header: "Reason", value: (row) => row.reason }
              ]);
              toast({ title: "Selected alerts exported", variant: "success" });
            }}
          >
            Export selected
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}

      {alertsQuery.isLoading ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : alertsQuery.isError ? (
        <ErrorState
          message={alertsQuery.error instanceof Error ? alertsQuery.error.message : "Unable to load alerts."}
          onRetry={() => void alertsQuery.refetch()}
        />
      ) : (
        <DataTable
          key={activeViewId}
          columns={columns}
          data={filteredRows}
          caption="Detection alerts persisted by the FinSAR rule engine"
          filterPlaceholder="Filter alerts…"
          initialFilter={query}
          onFilterChange={setQuery}
          csvFilename="finsar-alerts.csv"
          csvColumns={[
            { header: "Severity", value: (row) => row.severity },
            { header: "Customer", value: (row) => row.holderName },
            { header: "Account", value: (row) => row.accountNumber },
            { header: "Source", value: (row) => row.source },
            { header: "Status", value: (row) => row.status },
            { header: "Reason", value: (row) => row.reason }
          ]}
          onRowClick={(row) => router.push(`/accounts/${row.accountNumber}`)}
          emptyState={
            <EmptyState
              icon={BellRing}
              title="No alerts match this view"
              description="Adjust the status filter, or run a simulation and investigation to generate signals."
              action={
                <Button variant="outline" size="sm" asChild>
                  <Link href="/accounts">Go to accounts</Link>
                </Button>
              }
            />
          }
        />
      )}

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Save current view</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="view-name">View name</Label>
            <Input
              id="view-name"
              value={viewName}
              onChange={(event) => setViewName(event.target.value)}
              placeholder="e.g. Frozen accounts"
              autoFocus
              onKeyDown={(event) => {
                if (event.key === "Enter") saveView();
              }}
            />
            <p className="text-xs text-muted-foreground">
              Saves the current filter text and status filter in this browser.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveView} disabled={!viewName.trim()}>
              Save view
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
