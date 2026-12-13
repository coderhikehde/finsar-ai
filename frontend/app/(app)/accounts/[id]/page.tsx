"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Landmark,
  Lock,
  Play,
  Snowflake,
  TrendingUp,
  Wallet
} from "lucide-react";
import { useAccountTransactions, useAccounts, useCaseJournal, useFreezeRequests } from "@/lib/queries";
import {
  accountRiskScore,
  accountTransactions,
  counterpartiesFor,
  sumAmount
} from "@/lib/derive";
import {
  formatDateTimeIst,
  formatInr,
  formatPercent,
  formatRelative,
  typologyLabel
} from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge, RiskBadge } from "@/components/ui/risk-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IncomeComparisonChart } from "@/components/charts/dashboard-charts";
import { TransactionList } from "@/components/transactions/transaction-list";
import { RunInvestigationDialog } from "@/components/investigation/run-investigation-dialog";
import { RequestFreezeDialog } from "@/components/accounts/request-freeze-dialog";
import { RiskGauge } from "@/components/risk/risk-gauge";

export default function AccountDetailPage() {
  const params = useParams<{ id: string }>();
  const accountNumber = decodeURIComponent(params.id);
  const accountsQuery = useAccounts();
  const cases = useCaseJournal();
  const freezeQuery = useFreezeRequests();
  const transactionQuery = useAccountTransactions(accountNumber, 0, 100);
  const [investigateOpen, setInvestigateOpen] = React.useState(false);
  const [freezeOpen, setFreezeOpen] = React.useState(false);

  if (accountsQuery.isLoading) {
    return <AccountSkeleton />;
  }

  if (accountsQuery.isError) {
    return (
      <ErrorState
        message={accountsQuery.error instanceof Error ? accountsQuery.error.message : "Unable to load the account."}
        onRetry={() => void accountsQuery.refetch()}
      />
    );
  }

  const feed = accountsQuery.data;
  const account = feed?.accounts.find((entry) => entry.accountNumber === accountNumber);

  if (!account) {
    return (
      <EmptyState
        icon={Landmark}
        title="Account not found"
        description={`No monitored account has the number #${accountNumber}. It may have been removed or the link is stale.`}
        action={
          <Button variant="outline" asChild>
            <Link href="/accounts">
              <ArrowLeft className="size-4" />
              Back to accounts
            </Link>
          </Button>
        }
      />
    );
  }

  const transactions = transactionQuery.data?.content
    ?? accountTransactions(accountNumber, feed?.recentTransactions ?? []);
  const counterparties = counterpartiesFor(accountNumber, transactions);
  const relatedCases = cases.filter((entry) => entry.result.accountNumber === accountNumber);
  const latestCase = [...relatedCases].sort(
    (a, b) => b.result.sarReport.riskScore - a.result.sarReport.riskScore
  )[0];
  const score = accountRiskScore(account, cases);
  const observedInflow = transactions
    .filter((transaction) => transaction.toAccount === accountNumber)
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const relatedFreezes = (freezeQuery.data ?? []).filter((request) => request.accountNumber === accountNumber);
  const pendingFreeze = relatedFreezes.some((request) => request.status === "PENDING");

  const incomeData = [
    { name: "Declared / month", amount: Number(account.declaredMonthlyIncome), tone: "declared" as const },
    { name: "Observed inflow", amount: observedInflow, tone: "observed" as const },
    ...(latestCase
      ? [{ name: "Investigated inflow", amount: Number(latestCase.result.metrics.totalInflow), tone: "investigated" as const }]
      : [])
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Account #${account.accountNumber}`}
        title={account.holderName}
        description={`${account.occupation} · KYC profile sourced from the live account feed.`}
        actions={
          <>
            <Button variant="outline" onClick={() => setFreezeOpen(true)} disabled={account.riskStatus === "FROZEN" || pendingFreeze}>
              <Snowflake className="size-4" />
              {account.riskStatus === "FROZEN" ? "Frozen" : pendingFreeze ? "Freeze pending" : "Request freeze"}
            </Button>
            <Button onClick={() => setInvestigateOpen(true)}>
              <Play className="size-4" />
              Run investigation
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <BriefcaseBusiness className="size-4 text-accent" aria-hidden="true" />
              KYC profile
            </CardTitle>
            <CardDescription>Customer attributes as recorded by the bank.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-4 text-sm">
            <Field label="Holder" value={account.holderName} />
            <Field label="Account number" value={`#${account.accountNumber}`} mono />
            <Field label="Occupation" value={account.occupation} />
            <Field label="Declared monthly income" value={formatInr(account.declaredMonthlyIncome)} />
            <Field label="Current balance" value={formatInr(account.currentBalance)} />
            <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
              <span className="text-xs text-muted-foreground">Risk status</span>
              <StatusBadge status={account.riskStatus} />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-2 border-b border-border">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="size-4 text-accent" aria-hidden="true" />
                Declared income vs actual inflow
              </CardTitle>
              <CardDescription>
                Observed inflow covers the recent transaction feed, not a full month. Investigated inflow comes from the
                highest-risk saved case.
              </CardDescription>
            </div>
            {latestCase && <Badge variant="warning">{latestCase.result.sarReport.riskScore} risk</Badge>}
          </CardHeader>
          <CardContent className="pt-4">
            <IncomeComparisonChart data={incomeData} />
            <p className="mt-1 text-[11px] text-muted-foreground">
              {latestCase
                ? `Income multiple in the latest case: ${latestCase.result.metrics.incomeMultiple.toFixed(2)}× · retention ${formatPercent(latestCase.result.metrics.retentionPercent)}`
                : "Run an investigation to compute the income multiple and retention over the audited window."}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle>Risk posture</CardTitle>
            <CardDescription>Derived from account status and saved investigations.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-3 pt-5">
            <RiskGauge score={score} />
            <div className="flex flex-wrap justify-center gap-1.5">
              <StatusBadge status={account.riskStatus} />
              {account.riskStatus === "FROZEN" && (
                <Badge variant="danger" className="gap-1">
                  <Lock className="size-3" /> Funds locked
                </Badge>
              )}
              <Badge variant="muted">{relatedCases.length} saved cases</Badge>
            </div>
            {latestCase && (
              <Button variant="outline" size="sm" asChild className="w-full">
                <Link href={`/cases/${encodeURIComponent(latestCase.caseId)}`}>
                  Open latest case
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-2 border-b border-border">
            <div>
              <CardTitle>Counterparties</CardTitle>
              <CardDescription>Aggregated from the recent transaction feed.</CardDescription>
            </div>
            <Badge variant="muted">{counterparties.length}</Badge>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {counterparties.length === 0 ? (
              <EmptyState icon={Wallet} title="No counterparties" description="No recent transactions touch this account." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Counterparty</TableHead>
                    <TableHead className="text-right">Inflow</TableHead>
                    <TableHead className="text-right">Outflow</TableHead>
                    <TableHead className="text-right">Txns</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {counterparties.slice(0, 8).map((row) => (
                    <TableRow key={row.name}>
                      <TableCell className="font-mono text-xs">{row.name}</TableCell>
                      <TableCell className="text-right text-xs text-success tabular">
                        {row.inflow ? formatInr(row.inflow) : "—"}
                      </TableCell>
                      <TableCell className="text-right text-xs tabular">
                        {row.outflow ? formatInr(row.outflow) : "—"}
                      </TableCell>
                      <TableCell className="text-right text-xs tabular">{row.count}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <CardHeader className="flex-row items-center justify-between gap-2 border-b border-border">
            <div>
              <CardTitle>Transaction timeline</CardTitle>
              <CardDescription>Burst windows and structured credits are highlighted.</CardDescription>
            </div>
            <Badge variant="muted">{transactions.length} txns</Badge>
          </CardHeader>
          <CardContent className="max-h-[520px] overflow-y-auto p-0 scrollbar-thin">
            <TransactionList
              transactions={transactions}
              accountNumber={accountNumber}
              highlightBursts
              emptyHint="No recent transactions for this account."
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="border-b border-border">
              <CardTitle>Previous alerts &amp; SARs</CardTitle>
              <CardDescription>Saved investigations for this customer.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {relatedCases.length === 0 ? (
                <EmptyState
                  icon={Play}
                  title="No saved investigations"
                  description="Run an investigation to produce a draft SAR for this account."
                  action={
                    <Button size="sm" variant="outline" onClick={() => setInvestigateOpen(true)}>
                      Investigate now
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-border">
                  {relatedCases.map((entry) => (
                    <li key={entry.caseId}>
                      <Link
                        href={`/cases/${encodeURIComponent(entry.caseId)}`}
                        className="flex items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-muted/50"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium">{entry.result.sarReport.referenceNumber}</span>
                          <span className="block text-xs text-muted-foreground">
                            {typologyLabel(entry.result.sarReport.typology)} · {formatRelative(entry.savedAt)}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <RiskBadge score={entry.result.sarReport.riskScore} />
                          <ArrowUpRight className="size-3.5 text-muted-foreground" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border">
              <CardTitle>Freeze requests</CardTitle>
              <CardDescription>Maker-checker decisions for this account.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {relatedFreezes.length === 0 ? (
                <EmptyState
                  icon={Snowflake}
                  title="No freeze requests"
                  description="Requesting a freeze routes the decision to a compliance officer."
                />
              ) : (
                <ul className="divide-y divide-border">
                  {relatedFreezes.map((request) => (
                    <li key={request.id} className="space-y-1 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-medium">Request #{request.id}</span>
                        <StatusBadge status={request.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">{request.reason}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {request.requestedBy} · <time title={formatDateTimeIst(request.requestedAt)}>{formatRelative(request.requestedAt)}</time>
                      </p>
                      {request.decisionComment && (
                        <p className="rounded bg-muted/60 px-2 py-1 text-[11px]">
                          Decision: {request.decisionComment}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Net flow in the recent window: inflow {formatInr(sumAmount(transactions.filter((t) => t.toAccount === accountNumber)))} ·
        outflow {formatInr(sumAmount(transactions.filter((t) => t.fromAccount === accountNumber)))}.
      </p>

      <RunInvestigationDialog open={investigateOpen} onOpenChange={setInvestigateOpen} defaultAccount={accountNumber} />
      <RequestFreezeDialog open={freezeOpen} onOpenChange={setFreezeOpen} accountNumber={accountNumber} />
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className={`min-w-0 truncate text-right text-[13px] font-medium ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading account">
      <div className="space-y-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-7 w-60" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl lg:col-span-2" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl lg:col-span-2" />
      </div>
      <span className="sr-only">Loading account…</span>
    </div>
  );
}
