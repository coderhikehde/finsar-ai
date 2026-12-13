"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  Download,
  FileSearch,
  Filter,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { queryAuditLog, verifyAuditChain, type AuditQuery } from "@/lib/api";
import { formatDateTimeIst, formatRelative } from "@/lib/format";
import { downloadCsv } from "@/lib/download";
import type { AuditLogEntry } from "@/types/aml";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pagination } from "@/components/ui/pagination";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

const PAGE_SIZE = 25;

export default function AuditPage() {
  const { hasRole } = useAuth();
  const authorised = hasRole("COMPLIANCE_OFFICER", "ADMIN");
  const [draft, setDraft] = React.useState<AuditQuery>({ page: 0, size: PAGE_SIZE });
  const [applied, setApplied] = React.useState<AuditQuery>({ page: 0, size: PAGE_SIZE });
  const [selected, setSelected] = React.useState<AuditLogEntry | null>(null);

  const auditQuery = useQuery({
    queryKey: ["audit", applied],
    queryFn: () => queryAuditLog(applied),
    enabled: authorised
  });

  const verifyQuery = useQuery({
    queryKey: ["audit-verify"],
    queryFn: verifyAuditChain,
    enabled: false
  });

  if (!authorised) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <EmptyState
          icon={Lock}
          title="Restricted to compliance and administrators"
          description="The tamper-evident audit log requires a Compliance Officer or Administrator role. Ask your administrator for access if you need it."
        />
      </div>
    );
  }

  const apply = () => setApplied({ ...draft, page: 0, size: PAGE_SIZE });
  const reset = () => {
    const cleared: AuditQuery = { page: 0, size: PAGE_SIZE };
    setDraft(cleared);
    setApplied(cleared);
  };

  const page = auditQuery.data;
  const verification = verifyQuery.data;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Governance"
        title="Audit log"
        description="Hash-chained record of every privileged action: SAR transitions, freeze decisions and configuration changes."
        actions={
          <>
            <Button variant="outline" onClick={() => void verifyQuery.refetch()} disabled={verifyQuery.isFetching}>
              {verifyQuery.isFetching ? <RefreshCw className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
              Verify chain
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                downloadCsv(
                  "finsar-audit-page.csv",
                  page?.content ?? [],
                  [
                    { header: "Timestamp", value: (row) => row.createdAt },
                    { header: "Actor", value: (row) => row.actor },
                    { header: "Action", value: (row) => row.action },
                    { header: "Entity type", value: (row) => row.entityType },
                    { header: "Entity id", value: (row) => row.entityId },
                    { header: "IP address", value: (row) => row.ipAddress },
                    { header: "Entry hash", value: (row) => row.entryHash }
                  ]
                )
              }
              disabled={!page || page.content.length === 0}
            >
              <Download className="size-4" />
              Export page
            </Button>
          </>
        }
      />

      {verification && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${
            verification.valid
              ? "border-success/30 bg-success/5 text-success"
              : "border-destructive/30 bg-destructive/5 text-destructive"
          }`}
        >
          {verification.valid ? (
            <BadgeCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          <div>
            <p className="font-medium">{verification.valid ? "Audit chain intact" : "Audit chain broken"}</p>
            <p className="text-xs opacity-90">
              {verification.message} · {verification.entries} entries
              {verification.brokenAtId ? ` · first break at #${verification.brokenAtId}` : ""}
            </p>
          </div>
        </div>
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 border-b border-border">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Filter className="size-4 text-accent" aria-hidden="true" />
              Filters
            </CardTitle>
            <CardDescription>Server-side query over the audit chain, newest first.</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={reset}>
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </CardHeader>
        <CardContent className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1">
            <Label htmlFor="audit-actor" className="text-xs">Actor</Label>
            <Input id="audit-actor" value={draft.actor ?? ""} onChange={(event) => setDraft({ ...draft, actor: event.target.value })} placeholder="e.g. compliance" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-action" className="text-xs">Action</Label>
            <Input id="audit-action" value={draft.action ?? ""} onChange={(event) => setDraft({ ...draft, action: event.target.value })} placeholder="e.g. SAR_FILE" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-entity" className="text-xs">Entity type</Label>
            <Input id="audit-entity" value={draft.entityType ?? ""} onChange={(event) => setDraft({ ...draft, entityType: event.target.value })} placeholder="e.g. SARReport" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-from" className="text-xs">From</Label>
            <Input id="audit-from" type="datetime-local" value={draft.from ?? ""} onChange={(event) => setDraft({ ...draft, from: event.target.value })} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-to" className="text-xs">To</Label>
            <Input id="audit-to" type="datetime-local" value={draft.to ?? ""} onChange={(event) => setDraft({ ...draft, to: event.target.value })} />
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <Button onClick={apply}>
              <FileSearch className="size-4" />
              Apply filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {auditQuery.isLoading ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : auditQuery.isError ? (
        <ErrorState
          message={auditQuery.error instanceof Error ? auditQuery.error.message : "Unable to load the audit log."}
          onRetry={() => void auditQuery.refetch()}
        />
      ) : !page || page.content.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title="No audit entries match"
          description="Widen the filters or reset the query. Entries appear as soon as privileged actions are recorded."
        />
      ) : (
        <>
          <div className="rounded-lg border border-border bg-card">
            <Table>
              <TableCaption className="sr-only">Hash-chained audit entries</TableCaption>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Timestamp (IST)</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead className="hidden md:table-cell">IP</TableHead>
                  <TableHead className="hidden lg:table-cell">Entry hash</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {page.content.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap text-xs" title={formatDateTimeIst(entry.createdAt)}>
                      <p>{formatDateTimeIst(entry.createdAt)}</p>
                      <p className="text-[11px] text-muted-foreground">{formatRelative(entry.createdAt)}</p>
                    </TableCell>
                    <TableCell className="text-xs font-medium">{entry.actor}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{entry.action}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      <p>{entry.entityType}</p>
                      <p className="text-[11px] text-muted-foreground">#{entry.entityId}</p>
                    </TableCell>
                    <TableCell className="hidden font-mono text-[11px] md:table-cell">{entry.ipAddress}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span className="font-mono text-[11px] text-muted-foreground" title={entry.entryHash}>
                        {entry.entryHash.slice(0, 14)}…
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => setSelected(entry)}>
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination
            page={page.number}
            pageCount={page.totalPages}
            total={page.totalElements}
            pageSize={page.size}
            onPageChange={(next) => setApplied({ ...applied, page: next })}
          />
        </>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => (!open ? setSelected(null) : undefined)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Audit entry #{selected?.id} · {selected?.action}
            </DialogTitle>
            <DialogDescription>
              {selected ? `${selected.actor} · ${formatDateTimeIst(selected.createdAt)} · ${selected.entityType} #${selected.entityId}` : ""}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">Before</p>
                <pre className="max-h-56 overflow-auto rounded-md bg-muted/50 p-3 font-mono text-[11px] scrollbar-thin">
                  {selected.beforeJson ?? "null"}
                </pre>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">After</p>
                <pre className="max-h-56 overflow-auto rounded-md bg-muted/50 p-3 font-mono text-[11px] scrollbar-thin">
                  {selected.afterJson ?? "null"}
                </pre>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <p className="text-xs font-semibold text-muted-foreground">Hash chain</p>
                <div className="space-y-1 rounded-md bg-muted/50 p-3 font-mono text-[11px]">
                  <p className="break-all">previous: {selected.previousHash}</p>
                  <p className="break-all">entry: {selected.entryHash}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
