"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  FileCheck2,
  FileClock,
  ShieldAlert,
  Timer,
  Landmark
} from "lucide-react";
import { useAccounts, useCaseJournal } from "@/lib/queries";
import {
  buildSignalSeries,
  dashboardMetrics,
  needsAttention,
  riskBands,
  typologyBreakdown
} from "@/lib/derive";
import { formatDuration, formatInr, formatRelative } from "@/lib/format";
import { RiskDistributionChart, SignalsAreaChart, TypologyDonut } from "@/components/charts/dashboard-charts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { RiskBadge } from "@/components/ui/risk-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function DashboardPage() {
  const accountsQuery = useAccounts();
  const cases = useCaseJournal();

  if (accountsQuery.isLoading) {
    return <DashboardSkeleton />;
  }

  if (accountsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load the account feed"
        message={
          accountsQuery.error instanceof Error
            ? accountsQuery.error.message
            : "The FinSAR API did not respond. Confirm the backend is running and retry."
        }
        onRetry={() => void accountsQuery.refetch()}
      />
    );
  }

  const accounts = accountsQuery.data?.accounts ?? [];
  const transactions = accountsQuery.data?.recentTransactions ?? [];
  const metrics = dashboardMetrics(accounts, cases);
  const series = buildSignalSeries(transactions, cases);
  const typologies = typologyBreakdown(cases);
  const bands = riskBands(cases);
  const attention = needsAttention(accounts, cases);
  const hasSignalData = series.some((point) => point.signals > 0 || point.investigations > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title="Compliance dashboard"
        description={`Portfolio posture for ${accounts.length} monitored accounts. Figures combine the live account feed with investigations saved in this browser.`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/reports">
                <FileCheck2 className="size-4" />
                Reports
              </Link>
            </Button>
            <Button asChild>
              <Link href="/accounts">
                <Landmark className="size-4" />
                Investigate an account
              </Link>
            </Button>
          </>
        }
      />

      <section aria-label="Key indicators" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          label="Open signals"
          value={String(metrics.openSignals)}
          hint={`${metrics.frozenAccounts} frozen account${metrics.frozenAccounts === 1 ? "" : "s"}`}
          icon={BellRing}
          tone="accent"
          href="/alerts"
        />
        <KpiCard
          label="High-risk accounts"
          value={String(metrics.highRiskAccounts)}
          hint="Score ≥ 70 or non-normal status"
          icon={ShieldAlert}
          tone="destructive"
          href="/accounts"
        />
        <KpiCard
          label="SARs pending approval"
          value={String(metrics.pendingSars)}
          hint="Draft, submitted or under review"
          icon={FileClock}
          tone="warning"
          href="/reports"
        />
        <KpiCard
          label="Filed this month"
          value={String(metrics.filedThisMonth)}
          hint="Filed SARs in the current month"
          icon={FileCheck2}
          tone="success"
          href="/reports"
        />
        <KpiCard
          label="Avg investigation time"
          value={metrics.averageInvestigationMs ? formatDuration(metrics.averageInvestigationMs) : "No runs yet"}
          hint="Measured end-to-end on this device"
          icon={Timer}
          tone="info"
          href="/cases"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Risk signals over time</CardTitle>
              <CardDescription>Flagged transactions and investigations, last 14 days (IST).</CardDescription>
            </div>
            <Badge variant="muted">Derived</Badge>
          </CardHeader>
          <CardContent>
            {hasSignalData ? (
              <>
                <SignalsAreaChart data={series} />
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-accent" aria-hidden="true" /> Risk signals
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-info" aria-hidden="true" /> Investigations
                  </span>
                  <span className="ml-auto">Structuring threshold and flagged credits counted as signals.</span>
                </div>
              </>
            ) : (
              <EmptyState
                icon={BellRing}
                title="No signals in the last 14 days"
                description="Run a simulation from the Accounts page or open a case to populate this trend."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Typology mix</CardTitle>
              <CardDescription>Classification of saved investigations.</CardDescription>
            </div>
            <Badge variant="muted">{cases.length} cases</Badge>
          </CardHeader>
          <CardContent>
            {typologies.length ? (
              <TypologyDonut data={typologies} />
            ) : (
              <EmptyState
                icon={FileClock}
                title="No investigations saved yet"
                description="Typology distribution appears after you run an investigation and it is saved to the case journal."
              />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Risk-score distribution</CardTitle>
            <CardDescription>Saved SAR risk bands across the case journal.</CardDescription>
          </CardHeader>
          <CardContent>
            {cases.length ? (
              <RiskDistributionChart data={bands} />
            ) : (
              <EmptyState
                icon={ShieldAlert}
                title="Nothing to distribute"
                description="Risk bands populate when investigations are saved."
              />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Needs attention</CardTitle>
              <CardDescription>Accounts ranked by derived risk and exposure.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/accounts">
                View all
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {attention.length ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Customer</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead className="hidden md:table-cell">Reason</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attention.map((row) => (
                    <TableRow key={row.account.accountNumber}>
                      <TableCell>
                        <Link href={`/accounts/${row.account.accountNumber}`} className="group block">
                          <span className="block text-[13px] font-medium group-hover:underline">
                            {row.account.holderName}
                          </span>
                          <span className="block text-xs text-muted-foreground">#{row.account.accountNumber}</span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <RiskBadge score={row.score} />
                      </TableCell>
                      <TableCell className="hidden max-w-[260px] truncate text-xs text-muted-foreground md:table-cell">
                        {row.reason}
                      </TableCell>
                      <TableCell className="text-right text-[13px] font-medium tabular">
                        {formatInr(row.account.currentBalance)}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" asChild>
                          <Link
                            href={row.caseId ? `/cases/${encodeURIComponent(row.caseId)}` : `/accounts/${row.account.accountNumber}`}
                            aria-label={`Open ${row.account.holderName}`}
                          >
                            <ArrowUpRight className="size-3.5" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                icon={Landmark}
                title="No accounts monitored"
                description="The account feed returned no records. Confirm the backend is seeded."
              />
            )}
          </CardContent>
        </Card>
      </div>

      {cases.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Latest saved case {formatRelative(cases[0].savedAt)} · {cases[0].caseId} · account #{cases[0].result.accountNumber}
        </p>
      )}
    </div>
  );
}

type Tone = "accent" | "destructive" | "warning" | "success" | "info";

const TONE_CLASSES: Record<Tone, string> = {
  accent: "bg-accent/10 text-accent",
  destructive: "bg-destructive/10 text-destructive",
  warning: "bg-warning/10 text-warning",
  success: "bg-success/10 text-success",
  info: "bg-info/10 text-info"
};

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  href
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone: Tone;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary/30"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <span className={`flex size-8 items-center justify-center rounded-lg ${TONE_CLASSES[tone]}`}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular">{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{hint}</p>
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <div className="space-y-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-7 w-60" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl lg:col-span-2" />
      </div>
      <span className="sr-only">Loading dashboard…</span>
    </div>
  );
}
