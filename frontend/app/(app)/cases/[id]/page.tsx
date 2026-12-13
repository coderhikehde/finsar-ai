"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  FileText,
  FolderKanban,
  Landmark,
  Network,
  Play,
  Scale,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Waypoints
} from "lucide-react";
import { useAccounts, useCaseJournal } from "@/lib/queries";
import { fetchSarTimeline } from "@/lib/api";
import { accountTransactions } from "@/lib/derive";
import {
  formatDateTimeIst,
  formatDuration,
  formatInr,
  formatNumber,
  formatPercent,
  typologyLabel
} from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/ui/risk-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RiskGauge } from "@/components/risk/risk-gauge";
import { StatusStepper } from "@/components/sar/status-stepper";
import { TransactionList } from "@/components/transactions/transaction-list";
import { AccountNetwork } from "@/components/network/account-network";
import { InvestigationTrail } from "@/components/investigation/investigation-trail";
import { NarrativeReview } from "@/components/investigation/narrative-review";
import { RunInvestigationDialog } from "@/components/investigation/run-investigation-dialog";

export default function CaseDetailPage() {
  const params = useParams<{ id: string }>();
  const caseId = decodeURIComponent(params.id);
  const cases = useCaseJournal();
  const record = cases.find((entry) => entry.caseId === caseId);
  const accountsQuery = useAccounts();
  const [runOpen, setRunOpen] = React.useState(false);

  const sarId = record?.result.sarReport.id;
  const lifecycleQuery = useQuery({
    queryKey: ["sar-lifecycle", sarId],
    queryFn: () => fetchSarTimeline(sarId as number),
    enabled: Boolean(sarId)
  });

  if (!record) {
    return (
      <EmptyState
        icon={FolderKanban}
        title="Case not available in this browser"
        description={`The case journal has no entry for ${caseId}. Cases are persisted per browser; open it from the device where the investigation was run, or start a new investigation.`}
        action={
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/cases">All cases</Link>
            </Button>
            <Button asChild>
              <Link href="/accounts">Run investigation</Link>
            </Button>
          </div>
        }
      />
    );
  }

  const { result } = record;
  const status = lifecycleQuery.data?.status ?? result.sarReport.status;
  const accountTransactionsList = accountTransactions(
    result.accountNumber,
    accountsQuery.data?.recentTransactions ?? []
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Case ${record.caseId}`}
        title={result.account.holderName}
        description={`Account #${result.accountNumber} · ${typologyLabel(result.sarReport.typology)} · investigated ${formatDateTimeIst(result.generatedAt)}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href={`/accounts/${result.accountNumber}`}>
                <Landmark className="size-4" />
                Account 360
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`/reports/${result.sarReport.id}`}>
                <FileText className="size-4" />
                SAR report
              </Link>
            </Button>
            <Button onClick={() => setRunOpen(true)}>
              <Play className="size-4" />
              Investigate again
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center">
          <RiskGauge score={result.sarReport.riskScore} size={120} />
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={status} />
              <Badge variant="secondary">{typologyLabel(result.sarReport.typology)}</Badge>
              <Badge variant="muted" className="font-mono">
                {result.sarReport.referenceNumber}
              </Badge>
              <Badge variant="outline" className="gap-1">
                <Sparkles className="size-3" />
                {result.engineMode.replaceAll("_", " ").toLowerCase()}
              </Badge>
            </div>
            <StatusStepper status={status} />
            <dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-3">
              <Meta label="Investigation" value={`${result.investigationId.slice(0, 13)}…`} mono />
              <Meta label="SAR ID" value={`#${result.sarReport.id}`} />
              <Meta label="Saved" value={formatDateTimeIst(record.savedAt)} />
              <Meta label="Duration" value={formatDuration(record.durationMs)} />
              <Meta label="Author" value={lifecycleQuery.data?.createdBy ?? "—"} />
              <Meta label="Account status" value={result.account.riskStatus.replaceAll("_", " ")} />
            </dl>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="space-y-3">
        <div className="-mx-1 overflow-x-auto px-1 pb-1 scrollbar-thin">
          <TabsList className="w-max">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
            <TabsTrigger value="network">Network</TabsTrigger>
            <TabsTrigger value="evidence">Evidence</TabsTrigger>
            <TabsTrigger value="trail">Investigation Trail</TabsTrigger>
            <TabsTrigger value="narrative">Narrative</TabsTrigger>
            <TabsTrigger value="audit">Audit</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Risk score" value={`${result.sarReport.riskScore}/100`} hint="Additive rule engine" />
            <Metric label="Audited window" value={`${result.metrics.windowMinutes} min`} hint={result.metrics.windowDescription} />
            <Metric label="Structured credits" value={String(result.metrics.structuredTransactionCount)} hint={formatInr(result.metrics.structuredTotal)} />
            <Metric label="Income multiple" value={`${formatNumber(result.metrics.incomeMultiple, 2)}×`} hint={`Declared ${formatInr(result.metrics.declaredMonthlyIncome)}`} />
            <Metric label="Total inflow" value={formatInr(result.metrics.totalInflow)} hint="Within the window" />
            <Metric label="Total outflow" value={formatInr(result.metrics.totalOutflow)} hint="Within the window" />
            <Metric label="Retention" value={formatPercent(result.metrics.retentionPercent)} hint={`${formatNumber(result.metrics.timeToOutflowMinutes, 1)} min to outflow`} />
            <Metric label="Counterparties" value={String(result.metrics.uniqueCounterparties)} hint={`${result.metrics.crossBorderTransactions} cross-border`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>Customer &amp; KYC</CardTitle>
                <CardDescription>At the time of investigation.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 pt-4 text-sm">
                <Row label="Holder" value={result.account.holderName} />
                <Row label="Account" value={`#${result.account.accountNumber}`} />
                <Row label="Occupation" value={result.account.occupation} />
                <Row label="Declared income" value={formatInr(result.account.declaredMonthlyIncome)} />
                <Row label="Balance" value={formatInr(result.account.currentBalance)} />
                <div className="flex items-center justify-between border-t border-border pt-2">
                  <span className="text-xs text-muted-foreground">Status</span>
                  <StatusBadge status={result.account.riskStatus} />
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-start justify-between gap-2 border-b border-border">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Scale className="size-4 text-accent" aria-hidden="true" />
                    Regulatory basis
                  </CardTitle>
                  <CardDescription>Top retrieved clauses for this typology.</CardDescription>
                </div>
                <Badge variant="muted">{result.matchedRegulations.length} clauses</Badge>
              </CardHeader>
              <CardContent className="space-y-2 pt-4">
                {result.matchedRegulations.slice(0, 3).map((clause) => (
                  <div key={clause.id} className="rounded-md border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold">
                        {clause.source} · {clause.section}
                      </p>
                      <Badge variant="muted" className="tabular">
                        {(clause.similarity * 100).toFixed(0)}%
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs font-medium">{clause.title}</p>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{clause.text}</p>
                  </div>
                ))}
                <p className="text-[11px] text-muted-foreground">
                  Primary cited clause: {result.sarReport.citedRbiClause.split(":")[0]}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2 border-b border-border">
              <div>
                <CardTitle>Narrative summary</CardTitle>
                <CardDescription>Generated SAR narrative, editable in the Narrative tab.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/reports/${result.sarReport.id}`}>
                  Open report
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="pt-4">
              <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
                {result.sarReport.narrativeReport}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions">
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border">
              <CardTitle>Account transactions</CardTitle>
              <CardDescription>
                Recent feed for #{result.accountNumber}; burst windows and structured credits highlighted.
              </CardDescription>
            </CardHeader>
            <CardContent className="max-h-[600px] overflow-y-auto p-0 scrollbar-thin">
              <TransactionList
                transactions={accountTransactionsList}
                accountNumber={result.accountNumber}
                highlightBursts
                emptyHint="No recent transactions were returned for this account."
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="network">
          <Card>
            <CardHeader className="border-b border-border">
              <CardTitle className="flex items-center gap-2">
                <Network className="size-4 text-accent" aria-hidden="true" />
                Money-flow network
              </CardTitle>
              <CardDescription>Live graph service around the investigated account.</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <AccountNetwork defaultAccount={result.accountNumber} height="h-[520px]" compact />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="evidence" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>Deterministic evidence</CardTitle>
                <CardDescription>Values computed over the audited burst window.</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Measure</TableHead>
                      <TableHead className="text-right">Value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <EvidenceRow label="Declared monthly income" value={formatInr(result.evidence.declaredMonthlyIncome)} />
                    <EvidenceRow label="Actual inflow" value={formatInr(result.evidence.actualInflow)} />
                    <EvidenceRow label="Actual outflow" value={formatInr(result.evidence.actualOutflow)} />
                    <EvidenceRow label="Income multiple" value={`${formatNumber(result.evidence.incomeMultiple, 2)}×`} />
                    <EvidenceRow label="Structured transactions" value={String(result.evidence.structuredTransactionCount)} />
                    <EvidenceRow label="Retention minutes" value={formatNumber(result.evidence.retentionMinutes, 1)} />
                    <EvidenceRow label="Retention percent" value={formatPercent(result.evidence.retentionPercent)} />
                    <EvidenceRow label="Transaction count" value={String(result.evidence.transactionCount)} />
                    <EvidenceRow label="Audited window" value={result.evidence.auditedWindow} />
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle className="flex items-center gap-2">
                  <ScrollText className="size-4 text-accent" aria-hidden="true" />
                  Audited SQL
                </CardTitle>
                <CardDescription>Query used to reproduce the evidence.</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <pre className="max-h-72 overflow-auto rounded-md bg-muted/50 p-3 font-mono text-[11px] leading-relaxed scrollbar-thin">
                  {result.evidence.sqlQuery}
                </pre>
                <p className="mt-2 text-[11px] text-muted-foreground">{result.sarReport.sqlEvidenceSummary}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="border-b border-border">
              <CardTitle>Matched regulations</CardTitle>
              <CardDescription>Vector-retrieved clauses with similarity scores.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2 pt-4 md:grid-cols-2">
              {result.matchedRegulations.map((clause) => (
                <div key={clause.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">
                      {clause.source} · {clause.section}
                    </p>
                    <Badge variant="muted" className="tabular">
                      {(clause.similarity * 100).toFixed(0)}%
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs font-medium">{clause.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{clause.text}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trail">
          <InvestigationTrail investigationId={result.investigationId} fallbackLogs={result.agentExecutionLogs} />
        </TabsContent>

        <TabsContent value="narrative">
          <NarrativeReview
            draft={result.sarReport.narrativeReport}
            evidence={result.evidence}
            metrics={result.metrics}
            regulations={result.matchedRegulations}
            readOnly={status === "FILED"}
          />
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>Case provenance</CardTitle>
                <CardDescription>What was recorded locally when the case was saved.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 pt-4 text-sm">
                <Row label="Case ID" value={record.caseId} mono />
                <Row label="Investigation ID" value={result.investigationId} mono />
                <Row label="SAR ID" value={`#${result.sarReport.id}`} />
                <Row label="Reference" value={result.sarReport.referenceNumber} mono />
                <Row label="Engine mode" value={result.engineMode} />
                <Row label="Generated at" value={formatDateTimeIst(result.generatedAt)} />
                <Row label="Saved at" value={formatDateTimeIst(record.savedAt)} />
                <Row label="Investigation duration" value={formatDuration(record.durationMs)} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>SAR lifecycle trail</CardTitle>
                <CardDescription>Server-side transitions for SAR #{result.sarReport.id}.</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {lifecycleQuery.isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : lifecycleQuery.isError ? (
                  <ErrorState
                    compact
                    message={
                      lifecycleQuery.error instanceof Error
                        ? lifecycleQuery.error.message
                        : "Unable to load the SAR lifecycle."
                    }
                    onRetry={() => void lifecycleQuery.refetch()}
                  />
                ) : (lifecycleQuery.data?.timeline.length ?? 0) === 0 ? (
                  <EmptyState
                    icon={Waypoints}
                    title="No transitions yet"
                    description={`The SAR is ${status.replaceAll("_", " ").toLowerCase()}. Submit it from the report page to begin the maker-checker trail.`}
                    action={
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/reports/${result.sarReport.id}`}>Open report</Link>
                      </Button>
                    }
                  />
                ) : (
                  <ol className="space-y-3">
                    {lifecycleQuery.data?.timeline.map((transition) => (
                      <li key={transition.id} className="flex gap-3">
                        <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted">
                          <ShieldCheck className="size-3 text-muted-foreground" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1 rounded-md border border-border p-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="secondary">{transition.action}</Badge>
                            <span className="text-xs text-muted-foreground">
                              {transition.fromStatus} → {transition.toStatus}
                            </span>
                          </div>
                          <p className="mt-1 text-xs">
                            <span className="font-medium">{transition.actor}</span> ·{" "}
                            <time title={formatDateTimeIst(transition.timestamp)}>
                              {formatDateTimeIst(transition.timestamp)}
                            </time>
                          </p>
                          {transition.comment && (
                            <p className="mt-1 rounded bg-muted/60 px-2 py-1 text-[11px]">{transition.comment}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
          <p className="text-xs text-muted-foreground">
            The tamper-evident global audit log is available to compliance officers and administrators under{" "}
            <Link href="/audit" className="text-primary hover:underline">
              Audit Log
            </Link>
            .
          </p>
        </TabsContent>
      </Tabs>

      <RunInvestigationDialog open={runOpen} onOpenChange={setRunOpen} defaultAccount={result.accountNumber} />
    </div>
  );
}

function Meta({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <dt className="shrink-0 text-muted-foreground">{label}:</dt>
      <dd className={`min-w-0 truncate font-medium ${mono ? "font-mono text-[11px]" : ""}`}>{value}</dd>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3 shadow-card">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular">{value}</p>
      <p className="truncate text-[11px] text-muted-foreground" title={hint}>
        {hint}
      </p>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className={`min-w-0 truncate text-right text-[13px] font-medium ${mono ? "font-mono text-[11px]" : ""}`}>
        {value}
      </span>
    </div>
  );
}

function EvidenceRow({ label, value }: { label: string; value: string }) {
  return (
    <TableRow>
      <TableCell className="text-xs text-muted-foreground">{label}</TableCell>
      <TableCell className="text-right text-[13px] font-medium tabular">{value}</TableCell>
    </TableRow>
  );
}
