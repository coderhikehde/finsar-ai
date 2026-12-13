"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CheckCircle2,
  FileText,
  Info,
  Lock,
  Snowflake,
  ThumbsDown,
  ThumbsUp,
  XCircle
} from "lucide-react";
import { useCaseJournal, useFreezeRequests } from "@/lib/queries";
import { decideFreezeRequest } from "@/lib/api";
import { formatDateTimeIst, formatRelative, typologyLabel } from "@/lib/format";
import { isSarOpen } from "@/lib/derive";
import type { CaseRecord, FreezeRequest } from "@/types/aml";
import { useAuth } from "@/components/auth/auth-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RiskBadge, StatusBadge } from "@/components/ui/risk-badge";
import { DataTable } from "@/components/data/data-table";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

export default function ReportsPage() {
  const cases = useCaseJournal();
  const freezeQuery = useFreezeRequests();
  const { hasRole } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState("sars");
  const [decision, setDecision] = React.useState<{ request: FreezeRequest; decision: "approve" | "reject" } | null>(null);
  const [comment, setComment] = React.useState("");

  React.useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested === "freeze" || requested === "sars") {
      setTab(requested);
    }
  }, []);

  const canDecide = hasRole("COMPLIANCE_OFFICER", "ADMIN");
  const pendingSars = cases.filter((entry) => isSarOpen(entry.result.sarReport.status));
  const pendingFreezes = (freezeQuery.data ?? []).filter((request) => request.status === "PENDING");

  const decisionMutation = useMutation({
    mutationFn: ({ request, decision: action, note }: { request: FreezeRequest; decision: "approve" | "reject"; note: string }) =>
      decideFreezeRequest(request.id, action, note.trim() || undefined),
    onSuccess: (updated, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["freeze-requests"] });
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      toast({
        title: variables.decision === "approve" ? "Freeze approved" : "Freeze rejected",
        description: `Request #${updated.id} for account #${updated.accountNumber} is now ${updated.status.toLowerCase()}.`,
        variant: variables.decision === "approve" ? "success" : "default"
      });
      setDecision(null);
      setComment("");
    },
    onError: (error) => {
      toast({
        title: "Decision failed",
        description: error instanceof Error ? error.message : "The freeze decision was rejected.",
        variant: "destructive"
      });
    }
  });

  const sarColumns = React.useMemo<ColumnDef<CaseRecord, unknown>[]>(
    () => [
      {
        id: "reference",
        header: "Reference",
        accessorFn: (row) => row.result.sarReport.referenceNumber,
        cell: ({ row }) => (
          <div>
            <p className="font-mono text-xs font-medium">{row.original.result.sarReport.referenceNumber}</p>
            <p className="text-[11px] text-muted-foreground">SAR #{row.original.result.sarReport.id}</p>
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
        header: "Status",
        accessorFn: (row) => row.result.sarReport.status,
        cell: ({ row }) => <StatusBadge status={row.original.result.sarReport.status} />
      },
      {
        id: "createdAt",
        header: "Created",
        accessorFn: (row) => row.result.sarReport.createdAt,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground" title={formatDateTimeIst(row.original.result.sarReport.createdAt)}>
            {formatRelative(row.original.result.sarReport.createdAt)}
          </span>
        )
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <Button variant="ghost" size="sm" asChild onClick={(event) => event.stopPropagation()}>
            <Link href={`/reports/${row.original.result.sarReport.id}`}>Review</Link>
          </Button>
        )
      }
    ],
    []
  );

  const freezeColumns = React.useMemo<ColumnDef<FreezeRequest, unknown>[]>(
    () => [
      {
        id: "request",
        header: "Request",
        accessorFn: (row) => String(row.id),
        cell: ({ row }) => (
          <div>
            <p className="text-[13px] font-medium">#{row.original.id}</p>
            <p className="text-xs text-muted-foreground">#{row.original.accountNumber}</p>
          </div>
        )
      },
      {
        accessorKey: "reason",
        header: "Reason",
        cell: ({ row }) => (
          <span className="block max-w-[320px] truncate text-xs text-muted-foreground" title={row.original.reason}>
            {row.original.reason}
          </span>
        )
      },
      {
        accessorKey: "requestedBy",
        header: "Requested by",
        cell: ({ row }) => (
          <div className="text-xs">
            <p>{row.original.requestedBy}</p>
            <p className="text-muted-foreground" title={formatDateTimeIst(row.original.requestedAt)}>
              {formatRelative(row.original.requestedAt)}
            </p>
          </div>
        )
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />
      },
      {
        id: "decided",
        header: "Decision",
        accessorFn: (row) => row.decidedBy ?? "",
        cell: ({ row }) =>
          row.original.decidedBy ? (
            <div className="text-xs">
              <p>{row.original.decidedBy}</p>
              <p className="text-muted-foreground">
                {row.original.decidedAt ? formatRelative(row.original.decidedAt) : ""}
              </p>
              {row.original.decisionComment && (
                <p className="mt-0.5 max-w-[220px] truncate text-[11px] text-muted-foreground">
                  “{row.original.decisionComment}”
                </p>
              )}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">Awaiting decision</span>
          )
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) =>
          row.original.status === "PENDING" ? (
            canDecide ? (
              <div className="flex justify-end gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(event) => {
                    event.stopPropagation();
                    setDecision({ request: row.original, decision: "approve" });
                    setComment("");
                  }}
                >
                  <ThumbsUp className="size-3.5" />
                  Approve
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(event) => {
                    event.stopPropagation();
                    setDecision({ request: row.original, decision: "reject" });
                    setComment("");
                  }}
                >
                  <ThumbsDown className="size-3.5" />
                  Reject
                </Button>
              </div>
            ) : (
              <span className="flex items-center justify-end gap-1 text-[11px] text-muted-foreground">
                <Lock className="size-3" />
                Compliance only
              </span>
            )
          ) : null
      }
    ],
    [canDecide]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Regulatory"
        title="Reports"
        description="SAR lifecycle, maker-checker approvals, freeze decisions and regulator-ready exports."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Summary icon={FileText} label="SARs pending action" value={String(pendingSars.length)} hint="Saved in this browser" />
        <Summary icon={CheckCircle2} label="SARs filed" value={String(cases.filter((entry) => entry.result.sarReport.status === "FILED").length)} hint="From the case journal" />
        <Summary icon={Snowflake} label="Freeze approvals pending" value={String(pendingFreezes.length)} hint="Live from the freeze API" />
      </div>

      {!canDecide && (
        <div className="flex items-start gap-2.5 rounded-lg border border-info/25 bg-info/5 px-4 py-3 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
          <p>
            You are signed in without approval authority. SAR approve/reject/file and freeze approvals require a
            Compliance Officer or Administrator.
          </p>
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="sars">
            SAR reports
            <Badge variant="muted" className="ml-2">{cases.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="freeze">
            Freeze requests
            <Badge variant="muted" className="ml-2">{freezeQuery.data?.length ?? 0}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sars">
          {cases.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No SAR reports in this browser"
              description="Reports are created by investigations. Run one from an account to produce a draft SAR you can submit and approve here."
              action={
                <Button asChild>
                  <Link href="/accounts">Go to accounts</Link>
                </Button>
              }
            />
          ) : (
            <DataTable
              columns={sarColumns}
              data={cases}
              caption="SAR reports saved in this browser"
              filterPlaceholder="Filter reports…"
              csvFilename="finsar-sar-reports.csv"
              csvColumns={[
                { header: "SAR ID", value: (row) => row.result.sarReport.id },
                { header: "Reference", value: (row) => row.result.sarReport.referenceNumber },
                { header: "Account", value: (row) => row.result.accountNumber },
                { header: "Typology", value: (row) => row.result.sarReport.typology },
                { header: "Risk", value: (row) => row.result.sarReport.riskScore },
                { header: "Status", value: (row) => row.result.sarReport.status }
              ]}
              emptyState={<p className="px-4 py-10 text-center text-sm text-muted-foreground">No reports match.</p>}
            />
          )}
        </TabsContent>

        <TabsContent value="freeze">
          {freezeQuery.isLoading ? (
            <Skeleton className="h-72 w-full rounded-xl" />
          ) : freezeQuery.isError ? (
            <ErrorState
              message={freezeQuery.error instanceof Error ? freezeQuery.error.message : "Unable to load freeze requests."}
              onRetry={() => void freezeQuery.refetch()}
            />
          ) : (freezeQuery.data?.length ?? 0) === 0 ? (
            <EmptyState
              icon={Snowflake}
              title="No freeze requests"
              description="Account freezes are requested from Account 360 and require a second authorised approver."
            />
          ) : (
            <DataTable
              columns={freezeColumns}
              data={freezeQuery.data ?? []}
              caption="Account freeze requests and maker-checker decisions"
              filterPlaceholder="Filter freeze requests…"
              csvFilename="finsar-freeze-requests.csv"
              csvColumns={[
                { header: "Request", value: (row) => row.id },
                { header: "Account", value: (row) => row.accountNumber },
                { header: "Reason", value: (row) => row.reason },
                { header: "Requested by", value: (row) => row.requestedBy },
                { header: "Requested at", value: (row) => row.requestedAt },
                { header: "Status", value: (row) => row.status },
                { header: "Decided by", value: (row) => row.decidedBy ?? "" },
                { header: "Decision comment", value: (row) => row.decisionComment ?? "" }
              ]}
            />
          )}
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="flex items-center gap-2">
            <Lock className="size-4 text-accent" aria-hidden="true" />
            Maker-checker policy
          </CardTitle>
          <CardDescription>
            The SAR author cannot approve, reject or file their own report. A freeze requester cannot approve their own
            request. Both rules are enforced by the backend and surfaced here before you act.
          </CardDescription>
        </CardHeader>
      </Card>

      <Dialog open={Boolean(decision)} onOpenChange={(open) => (!open ? setDecision(null) : undefined)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {decision?.decision === "approve" ? (
                <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
              ) : (
                <XCircle className="size-4 text-destructive" aria-hidden="true" />
              )}
              {decision?.decision === "approve" ? "Approve" : "Reject"} freeze request #{decision?.request.id}
            </DialogTitle>
            <DialogDescription>
              Account #{decision?.request.accountNumber}. This decision is final and recorded in the audit trail.
              {decision?.decision === "approve" && " Approving will freeze the account immediately."}
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-md border border-border bg-muted/40 p-3 text-xs">
            <p className="font-medium">Requested by {decision?.request.requestedBy}</p>
            <p className="mt-1 text-muted-foreground">{decision?.request.reason}</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="freeze-comment">Decision comment {decision?.decision === "reject" ? "(recommended)" : "(optional)"}</Label>
            <Textarea
              id="freeze-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Rationale for the decision…"
            />
          </div>

          {decisionMutation.isError && (
            <p role="alert" className="text-sm text-destructive">
              {decisionMutation.error instanceof Error ? decisionMutation.error.message : "Decision failed."}
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDecision(null)} disabled={decisionMutation.isPending}>
              Cancel
            </Button>
            <Button
              variant={decision?.decision === "approve" ? "default" : "destructive"}
              disabled={decisionMutation.isPending}
              onClick={() => {
                if (!decision) return;
                decisionMutation.mutate({ request: decision.request, decision: decision.decision, note: comment });
              }}
            >
              {decisionMutation.isPending
                ? "Recording…"
                : decision?.decision === "approve"
                  ? "Confirm approval"
                  : "Confirm rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Summary({
  icon: Icon,
  label,
  value,
  hint
}: {
  icon: typeof FileText;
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
