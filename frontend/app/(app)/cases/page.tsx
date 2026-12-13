"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { FolderKanban, Info, Play, Scale, ShieldAlert } from "lucide-react";
import { useCaseJournal, useSars } from "@/lib/queries";
import { formatDuration, formatRelative, typologyLabel } from "@/lib/format";
import { isSarOpen } from "@/lib/derive";
import type { CaseRecord, SarListItem } from "@/types/aml";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { RiskBadge, StatusBadge } from "@/components/ui/risk-badge";
import { DataTable } from "@/components/data/data-table";
import { RunInvestigationDialog } from "@/components/investigation/run-investigation-dialog";

export default function CasesPage() {
  const router = useRouter();
  const cases = useCaseJournal();
  const sarsQuery = useSars({ size: 50 });
  const [runOpen, setRunOpen] = React.useState(false);
  const [presetAccount, setPresetAccount] = React.useState<string | undefined>(undefined);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const account = params.get("account");
    if (account) {
      setPresetAccount(account);
      setRunOpen(true);
    }
  }, []);

  const open = cases.filter((entry) => isSarOpen(entry.result.sarReport.status));
  const averageRisk = cases.length
    ? Math.round(cases.reduce((sum, entry) => sum + entry.result.sarReport.riskScore, 0) / cases.length)
    : 0;

  const serverColumns = React.useMemo<ColumnDef<SarListItem, unknown>[]>(
    () => [
      {
        accessorKey: "referenceNumber",
        header: "SAR",
        cell: ({ row }) => (
          <div>
            <p className="font-mono text-[13px] font-medium">{row.original.referenceNumber}</p>
            <p className="text-xs text-muted-foreground">#{row.original.accountNumber}</p>
          </div>
        )
      },
      {
        accessorKey: "typology",
        header: "Typology",
        cell: ({ row }) => <Badge variant="secondary">{typologyLabel(row.original.typology)}</Badge>
      },
      {
        accessorKey: "riskScore",
        header: "Risk",
        cell: ({ row }) => <RiskBadge score={row.original.riskScore} />
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />
      },
      {
        accessorKey: "createdBy",
        header: "Author",
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.createdBy}</span>
      },
      {
        accessorKey: "createdAt",
        header: "Created",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{formatRelative(row.original.createdAt)}</span>
        )
      }
    ],
    []
  );

  const columns = React.useMemo<ColumnDef<CaseRecord, unknown>[]>(
    () => [
      {
        accessorKey: "caseId",
        header: "Case",
        cell: ({ row }) => (
          <div>
            <p className="text-[13px] font-medium">{row.original.caseId}</p>
            <p className="text-xs text-muted-foreground">{row.original.result.sarReport.referenceNumber}</p>
          </div>
        )
      },
      {
        id: "customer",
        header: "Customer",
        accessorFn: (row) => `${row.result.account.holderName} ${row.result.accountNumber}`,
        cell: ({ row }) => (
          <div>
            <p className="text-[13px]">{row.original.result.account.holderName}</p>
            <p className="text-xs text-muted-foreground">#{row.original.result.accountNumber}</p>
          </div>
        )
      },
      {
        id: "typology",
        header: "Typology",
        accessorFn: (row) => row.result.sarReport.typology,
        cell: ({ row }) => <Badge variant="secondary">{typologyLabel(row.original.result.sarReport.typology)}</Badge>
      },
      {
        id: "risk",
        header: "Risk",
        accessorFn: (row) => row.result.sarReport.riskScore,
        cell: ({ row }) => <RiskBadge score={row.original.result.sarReport.riskScore} />
      },
      {
        id: "status",
        header: "SAR status",
        accessorFn: (row) => row.result.sarReport.status,
        cell: ({ row }) => <StatusBadge status={row.original.result.sarReport.status} />
      },
      {
        accessorKey: "savedAt",
        header: "Investigated",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{formatRelative(row.original.savedAt)}</span>
        )
      },
      {
        accessorKey: "durationMs",
        header: "Duration",
        cell: ({ row }) => (
          <span className="text-xs tabular text-muted-foreground">{formatDuration(row.original.durationMs)}</span>
        )
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <Button variant="ghost" size="sm" asChild onClick={(event) => event.stopPropagation()}>
            <Link href={`/cases/${encodeURIComponent(row.original.caseId)}`}>Open</Link>
          </Button>
        )
      }
    ],
    []
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Investigations"
        title="Cases"
        description="Investigation files produced by the FinSAR engine, with SAR drafts and regulatory evidence."
        actions={
          <Button onClick={() => { setPresetAccount(undefined); setRunOpen(true); }}>
            <Play className="size-4" />
            Run investigation
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-lg border border-info/25 bg-info/5 px-4 py-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
        <p>
          The <span className="font-medium">investigation files</span> below are the runs from this console. The
          <span className="font-medium"> server SAR register</span> is fetched live from the backend, and each SAR
          opens its maker-checker lifecycle page.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryStat icon={FolderKanban} label="Saved cases" value={String(cases.length)} hint="This browser" />
        <SummaryStat icon={Scale} label="Open for review" value={String(open.length)} hint="Not filed or rejected" />
        <SummaryStat icon={ShieldAlert} label="Average risk" value={cases.length ? `${averageRisk}/100` : "—"} hint="Across saved cases" />
        <SummaryStat
          icon={Play}
          label="Median duration"
          value={
            cases.length
              ? formatDuration(
                  [...cases].sort((a, b) => a.durationMs - b.durationMs)[Math.floor(cases.length / 2)].durationMs
                )
              : "—"
          }
          hint="End-to-end investigation"
        />
      </div>

      {cases.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No cases yet"
          description="Run your first investigation from an account. The engine will produce a draft SAR, agent trail and evidence you can review here."
          action={
            <Button onClick={() => setRunOpen(true)}>
              <Play className="size-4" />
              Run investigation
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={[...cases].sort((a, b) => b.savedAt.localeCompare(a.savedAt))}
          caption="Investigation cases saved in this browser"
          filterPlaceholder="Filter cases…"
          csvFilename="finsar-cases.csv"
          csvColumns={[
            { header: "Case", value: (row) => row.caseId },
            { header: "Account", value: (row) => row.result.accountNumber },
            { header: "Customer", value: (row) => row.result.account.holderName },
            { header: "Typology", value: (row) => row.result.sarReport.typology },
            { header: "Risk", value: (row) => row.result.sarReport.riskScore },
            { header: "SAR reference", value: (row) => row.result.sarReport.referenceNumber },
            { header: "SAR status", value: (row) => row.result.sarReport.status },
            { header: "Saved at", value: (row) => row.savedAt }
          ]}
          onRowClick={(row) => router.push(`/cases/${encodeURIComponent(row.caseId)}`)}
        />
      )}

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Server SAR register</h2>
          <p className="text-xs text-muted-foreground">
            Live `GET /api/v1/sars` results, including SARs created outside this browser.
          </p>
        </div>
        {sarsQuery.isLoading ? (
          <div className="h-48 animate-pulse rounded-lg bg-muted" />
        ) : sarsQuery.isError ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            Unable to load the SAR register.
          </div>
        ) : (
          <DataTable
            columns={serverColumns}
            data={sarsQuery.data?.content ?? []}
            caption="Server-side SAR register"
            filterPlaceholder="Filter SARs…"
            csvFilename="finsar-sar-register.csv"
            csvColumns={[
              { header: "Reference", value: (row) => row.referenceNumber },
              { header: "Account", value: (row) => row.accountNumber },
              { header: "Typology", value: (row) => row.typology },
              { header: "Risk", value: (row) => row.riskScore },
              { header: "Status", value: (row) => row.status },
              { header: "Author", value: (row) => row.createdBy }
            ]}
            onRowClick={(row) => router.push(`/reports/${row.id}`)}
            emptyState={
              <EmptyState
                icon={Scale}
                title="No SARs in the register"
                description="Run an investigation to create a draft SAR."
              />
            }
          />
        )}
      </section>

      <RunInvestigationDialog open={runOpen} onOpenChange={setRunOpen} defaultAccount={presetAccount} />
    </div>
  );
}

function SummaryStat({
  icon: Icon,
  label,
  value,
  hint
}: {
  icon: typeof FolderKanban;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{label}</p>
        <Icon className="size-4 text-muted-foreground/70" aria-hidden="true" />
      </div>
      <p className="mt-1.5 text-xl font-semibold tabular">{value}</p>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}
