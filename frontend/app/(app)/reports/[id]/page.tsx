"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileJson,
  FileText,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
  XCircle
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { exportSar, fetchSarTimeline, performSarAction } from "@/lib/api";
import { findCaseBySarId } from "@/lib/journal";
import { formatDateTimeIst, formatInr, formatRelative, typologyLabel } from "@/lib/format";
import { downloadBlob } from "@/lib/download";
import type { Role, SarActionName, SarLifecycle } from "@/types/aml";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/risk-badge";
import { RiskGauge } from "@/components/risk/risk-gauge";
import { StatusStepper } from "@/components/sar/status-stepper";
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const ACTION_TARGET: Record<SarActionName, string> = {
  SUBMIT: "UNDER_REVIEW",
  ESCALATE: "ESCALATED",
  APPROVE: "APPROVED",
  REJECT: "REJECTED",
  FILE: "FILED"
};

const ACTION_LABEL: Record<SarActionName, string> = {
  SUBMIT: "Submit for review",
  ESCALATE: "Escalate",
  APPROVE: "Approve",
  REJECT: "Reject",
  FILE: "File with FIU-IND"
};

function requiredRoles(action: SarActionName): Role[] | null {
  if (action === "SUBMIT") return null;
  if (action === "ESCALATE") return ["SENIOR_ANALYST", "COMPLIANCE_OFFICER", "ADMIN"];
  return ["COMPLIANCE_OFFICER", "ADMIN"];
}

function isMakerChecked(action: SarActionName): boolean {
  return action === "APPROVE" || action === "REJECT" || action === "FILE";
}

export default function ReportDetailPage() {
  const params = useParams<{ id: string }>();
  const sarId = Number(decodeURIComponent(params.id));
  const validId = Number.isFinite(sarId) && sarId > 0;
  const { user, hasRole } = useAuth();
  const queryClient = useQueryClient();
  const journalEntry = validId ? findCaseBySarId(sarId) : undefined;

  const [pendingAction, setPendingAction] = React.useState<SarActionName | null>(null);
  const [comment, setComment] = React.useState("");
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = React.useState(false);
  const [downloading, setDownloading] = React.useState<"pdf" | "json" | null>(null);

  const lifecycleQuery = useQuery({
    queryKey: ["sar-lifecycle", sarId],
    queryFn: () => fetchSarTimeline(sarId),
    enabled: validId
  });

  const lifecycle = lifecycleQuery.data;

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mutation = useMutation({
    mutationFn: ({ action, note }: { action: SarActionName; note: string }) =>
      performSarAction(sarId, action, note.trim() || undefined),
    onMutate: async ({ action, note }) => {
      await queryClient.cancelQueries({ queryKey: ["sar-lifecycle", sarId] });
      const previous = queryClient.getQueryData<SarLifecycle>(["sar-lifecycle", sarId]);
      if (previous) {
        queryClient.setQueryData<SarLifecycle>(["sar-lifecycle", sarId], {
          ...previous,
          status: ACTION_TARGET[action],
          timeline: [
            ...previous.timeline,
            {
              id: -Date.now(),
              fromStatus: previous.status,
              toStatus: ACTION_TARGET[action],
              action,
              actor: user?.username ?? "you",
              comment: note.trim() || null,
              timestamp: new Date().toISOString()
            }
          ]
        });
      }
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["sar-lifecycle", sarId], context.previous);
      }
      toast({
        title: "SAR action failed",
        description: error instanceof Error ? error.message : "The transition was rejected.",
        variant: "destructive"
      });
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["sar-lifecycle", sarId], data);
      toast({
        title: "SAR updated",
        description: `${data.referenceNumber} is now ${data.status.replaceAll("_", " ").toLowerCase()}.`,
        variant: "success"
      });
      setPendingAction(null);
      setComment("");
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["sar-lifecycle", sarId] });
    }
  });

  const download = async (format: "pdf" | "json") => {
    setDownloading(format);
    try {
      const blob = await exportSar(sarId, format);
      downloadBlob(`finsar-sar-${sarId}.${format}`, blob);
      toast({ title: `SAR ${format.toUpperCase()} downloaded`, variant: "success" });
    } catch (error) {
      toast({
        title: "Export failed",
        description: error instanceof Error ? error.message : "Unable to export the SAR.",
        variant: "destructive"
      });
    } finally {
      setDownloading(null);
    }
  };

  const loadPreview = async () => {
    setPreviewLoading(true);
    try {
      const blob = await exportSar(sarId, "pdf");
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(blob));
    } catch (error) {
      toast({
        title: "Preview failed",
        description: error instanceof Error ? error.message : "Unable to render the PDF preview.",
        variant: "destructive"
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  if (!validId) {
    return (
      <EmptyState
        icon={FileText}
        title="Invalid report reference"
        description="The report id in the URL is not valid."
        action={
          <Button variant="outline" asChild>
            <Link href="/reports">Back to reports</Link>
          </Button>
        }
      />
    );
  }

  const status = lifecycle?.status ?? journalEntry?.result.sarReport.status ?? "UNKNOWN";
  const reference = lifecycle?.referenceNumber ?? journalEntry?.result.sarReport.referenceNumber ?? `SAR #${sarId}`;
  const terminal = status === "FILED" || status === "REJECTED";
  const actions = (lifecycle?.allowedActions ?? []) as SarActionName[];
  const makerBlocked = (action: SarActionName) =>
    isMakerChecked(action) && lifecycle?.createdBy === user?.username;
  const commentRequired = pendingAction === "REJECT" || pendingAction === "ESCALATE";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`SAR #${sarId}`}
        title={reference}
        description={
          journalEntry
            ? `${journalEntry.result.account.holderName} · Account #${journalEntry.result.accountNumber} · ${typologyLabel(journalEntry.result.sarReport.typology)}`
            : "SAR lifecycle record. Narrative and evidence are available when the originating case is in this browser's journal."
        }
        actions={
          <Button variant="outline" asChild>
            <Link href="/reports">All reports</Link>
          </Button>
        }
      />

      {lifecycleQuery.isLoading ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      ) : lifecycleQuery.isError ? (
        <ErrorState
          message={
            lifecycleQuery.error instanceof Error ? lifecycleQuery.error.message : "Unable to load the SAR lifecycle."
          }
          onRetry={() => void lifecycleQuery.refetch()}
        />
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <Card>
              <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
                {journalEntry && <RiskGauge score={journalEntry.result.sarReport.riskScore} size={116} />}
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={status} />
                    {journalEntry && (
                      <Badge variant="secondary">{typologyLabel(journalEntry.result.sarReport.typology)}</Badge>
                    )}
                    <Badge variant="outline" className="font-mono">
                      {reference}
                    </Badge>
                  </div>
                  <StatusStepper status={status} />
                  <dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Author</dt>
                      <dd className="font-medium">{lifecycle?.createdBy ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Your role</dt>
                      <dd className="font-medium">{user?.role.replaceAll("_", " ") ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Allowed actions</dt>
                      <dd className="font-medium">{actions.length ? actions.join(", ") : "None"}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Last update</dt>
                      <dd className="font-medium">
                        {lifecycle?.timeline.length
                          ? formatRelative(lifecycle.timeline[lifecycle.timeline.length - 1].timestamp)
                          : "No transitions"}
                      </dd>
                    </div>
                  </dl>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>Lifecycle timeline</CardTitle>
                <CardDescription>Every transition is attributed and immutable.</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {(lifecycle?.timeline.length ?? 0) === 0 ? (
                  <EmptyState
                    icon={Send}
                    title="No transitions recorded"
                    description="The SAR is still in its initial state. Submit it to start the review workflow."
                  />
                ) : (
                  <ol className="space-y-3">
                    {lifecycle?.timeline.map((transition) => (
                      <li key={transition.id} className="flex gap-3">
                        <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted">
                          {transition.toStatus === "REJECTED" ? (
                            <XCircle className="size-3 text-destructive" aria-hidden="true" />
                          ) : transition.toStatus === "FILED" ? (
                            <CheckCircle2 className="size-3 text-success" aria-hidden="true" />
                          ) : (
                            <ShieldCheck className="size-3 text-muted-foreground" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1 rounded-md border border-border p-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="secondary">{transition.action}</Badge>
                            <span className="text-xs text-muted-foreground">
                              {transition.fromStatus.replaceAll("_", " ")} → {transition.toStatus.replaceAll("_", " ")}
                            </span>
                          </div>
                          <p className="mt-1 text-xs">
                            <span className="font-medium">{transition.actor}</span> ·{" "}
                            <time title={formatDateTimeIst(transition.timestamp)}>
                              {formatDateTimeIst(transition.timestamp)}
                            </time>
                          </p>
                          {transition.comment && (
                            <p className="mt-1 rounded bg-muted/60 px-2 py-1 text-[11px]">“{transition.comment}”</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>

            {journalEntry && (
              <Card>
                <CardHeader className="border-b border-border">
                  <CardTitle>Narrative &amp; evidence</CardTitle>
                  <CardDescription>From the saved investigation response.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-4">
                  <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
                    {journalEntry.result.sarReport.narrativeReport}
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <EvidenceStat label="Inflow" value={formatInr(journalEntry.result.evidence.actualInflow)} />
                    <EvidenceStat label="Outflow" value={formatInr(journalEntry.result.evidence.actualOutflow)} />
                    <EvidenceStat label="Structured" value={String(journalEntry.result.evidence.structuredTransactionCount)} />
                    <EvidenceStat label="Retention" value={`${journalEntry.result.evidence.retentionPercent.toFixed(1)}%`} />
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/cases/${encodeURIComponent(journalEntry.caseId)}`}>
                      Open full case file
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-accent" aria-hidden="true" />
                  Approval panel
                </CardTitle>
                <CardDescription>Maker-checker applies to approve, reject and file.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                {terminal ? (
                  <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-3 text-sm">
                    <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <p>
                      This SAR is <span className="font-medium">{status.replaceAll("_", " ").toLowerCase()}</span> and is
                      read-only. No further transitions are permitted.
                    </p>
                  </div>
                ) : actions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No transitions are available from {status}.</p>
                ) : (
                  <div className="space-y-2">
                    {actions.some((action) => makerBlocked(action)) && (
                      <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
                        Maker-checker: you authored this SAR, so approve, reject and file are reserved for a second
                        authorised approver.
                      </p>
                    )}
                    {actions.map((action) => {
                      const roles = requiredRoles(action);
                      const roleAllowed = !roles || hasRole(...roles);
                      const blockedByMaker = makerBlocked(action);
                      const disabled = !roleAllowed || blockedByMaker;
                      return (
                        <div key={action}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="block">
                                <Button
                                  className="w-full justify-start"
                                  variant={
                                    action === "REJECT"
                                      ? "destructive"
                                      : action === "APPROVE" || action === "FILE"
                                        ? "default"
                                        : "outline"
                                  }
                                  disabled={disabled}
                                  onClick={() => {
                                    setPendingAction(action);
                                    setComment("");
                                  }}
                                >
                                  {ACTION_LABEL[action]}
                                </Button>
                              </span>
                            </TooltipTrigger>
                            {disabled && (
                              <TooltipContent>
                                {blockedByMaker
                                  ? "Maker-checker: you authored this SAR and cannot approve, reject or file it."
                                  : `Requires ${roles?.map((role) => role.replaceAll("_", " ").toLowerCase()).join(" or ")}.`}
                              </TooltipContent>
                            )}
                          </Tooltip>
                        </div>
                      );
                    })}
                  </div>
                )}
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Signed in as {user?.displayName} ({user?.role.replaceAll("_", " ")}). Decisions are attributed and
                  written to the audit chain.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>Export</CardTitle>
                <CardDescription>Regulator-ready PDF or structured JSON.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 pt-4">
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => void loadPreview()} disabled={previewLoading}>
                    {previewLoading ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
                    {previewUrl ? "Reload preview" : "Preview PDF"}
                  </Button>
                  <Button onClick={() => void download("pdf")} disabled={downloading !== null}>
                    {downloading === "pdf" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                    Download PDF
                  </Button>
                  <Button variant="outline" onClick={() => void download("json")} disabled={downloading !== null}>
                    {downloading === "json" ? <Loader2 className="size-4 animate-spin" /> : <FileJson className="size-4" />}
                    Download JSON
                  </Button>
                </div>
                {previewUrl ? (
                  <iframe
                    src={previewUrl}
                    title="SAR PDF preview"
                    className="h-[420px] w-full rounded-md border border-border bg-white"
                  />
                ) : (
                  <div className="flex h-[180px] flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border text-center text-xs text-muted-foreground">
                    <FileText className="size-6 opacity-40" aria-hidden="true" />
                    <p>PDF preview renders here after you load it.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {journalEntry && (
              <Card>
                <CardContent className="flex items-center gap-2 p-4 text-xs text-muted-foreground">
                  <Lock className="size-3.5" aria-hidden="true" />
                  Account-related freeze decisions are managed on the Reports → Freeze requests tab.
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      <Dialog open={Boolean(pendingAction)} onOpenChange={(open) => (!open ? setPendingAction(null) : undefined)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pendingAction ? ACTION_LABEL[pendingAction] : ""} · {reference}
            </DialogTitle>
            <DialogDescription>
              This moves the SAR from {lifecycle?.status.replaceAll("_", " ")} to{" "}
              {pendingAction ? ACTION_TARGET[pendingAction].replaceAll("_", " ") : ""}. The transition is attributed to
              you and cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {isMakerChecked(pendingAction ?? "APPROVE") && (
            <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
              Maker-checker: the backend rejects this action if you are the SAR author.
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="sar-comment">
              Comment {commentRequired ? <span className="text-destructive">(required)</span> : "(optional)"}
            </Label>
            <Textarea
              id="sar-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
              maxLength={2000}
              placeholder={
                pendingAction === "REJECT"
                  ? "Explain what is missing or why the SAR is rejected…"
                  : pendingAction === "FILE"
                    ? "Filing note for the compliance record…"
                    : "Add context for the next reviewer…"
              }
            />
            <p className="text-[11px] text-muted-foreground">{comment.length}/2000</p>
          </div>

          {mutation.isError && (
            <p role="alert" className="text-sm text-destructive">
              {mutation.error instanceof Error ? mutation.error.message : "The action failed."}
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingAction(null)} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button
              variant={pendingAction === "REJECT" ? "destructive" : "default"}
              disabled={mutation.isPending || (commentRequired && comment.trim().length === 0)}
              onClick={() => {
                if (!pendingAction) return;
                mutation.mutate({ action: pendingAction, note: comment });
              }}
            >
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
              {mutation.isPending ? "Recording…" : `Confirm ${pendingAction?.toLowerCase()}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EvidenceStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted/50 p-2">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-[13px] font-semibold tabular">{value}</p>
    </div>
  );
}
