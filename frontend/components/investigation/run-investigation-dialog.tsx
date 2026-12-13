"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Landmark, Loader2, Play, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { useAccounts } from "@/lib/queries";
import { investigateAccount } from "@/lib/api";
import { saveCase } from "@/lib/journal";
import { formatDuration, formatInr } from "@/lib/format";

const ENGINE_STAGES = [
  "Loading the KYC profile and transaction history",
  "Scoring velocity, structuring and pass-through rules",
  "Analysing the counterparty graph for mule rings",
  "Retrieving RBI / PMLA / FATF regulatory clauses",
  "Synthesising the SAR narrative with grounding checks"
];

export function RunInvestigationDialog({
  open,
  onOpenChange,
  defaultAccount
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultAccount?: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const accountsQuery = useAccounts();
  const [accountNumber, setAccountNumber] = React.useState(defaultAccount ?? "");
  const [startedAt, setStartedAt] = React.useState<number | null>(null);
  const [elapsed, setElapsed] = React.useState(0);

  React.useEffect(() => {
    if (open) {
      setAccountNumber(defaultAccount ?? "");
      setStartedAt(null);
      setElapsed(0);
    }
  }, [open, defaultAccount]);

  React.useEffect(() => {
    if (startedAt === null) return;
    const timer = window.setInterval(() => setElapsed(Date.now() - startedAt), 250);
    return () => window.clearInterval(timer);
  }, [startedAt]);

  const mutation = useMutation({
    mutationFn: async (account: string) => {
      const start = performance.now();
      const result = await investigateAccount(account);
      return { result, durationMs: Math.round(performance.now() - start) };
    },
    onMutate: () => {
      setStartedAt(Date.now());
    },
    onSuccess: ({ result, durationMs }) => {
      saveCase(result, durationMs);
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      toast({
        title: "Investigation complete",
        description: `${result.caseId} · ${result.sarReport.referenceNumber} · risk ${result.sarReport.riskScore}/100`,
        variant: "success"
      });
      onOpenChange(false);
      router.push(`/cases/${encodeURIComponent(result.caseId)}`);
    },
    onError: () => {
      setStartedAt(null);
    }
  });

  const accounts = accountsQuery.data?.accounts ?? [];
  const running = mutation.isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!running) onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Play className="size-4 text-accent" aria-hidden="true" />
            Run AI investigation
          </DialogTitle>
          <DialogDescription>
            Executes the deterministic detection engine, graph analysis, regulatory retrieval and SAR generation for
            one account. The run is recorded in your case journal when it completes.
          </DialogDescription>
        </DialogHeader>

        {!running ? (
          <div className="space-y-2">
            <Label htmlFor="investigate-account">Account</Label>
            <Select value={accountNumber} onValueChange={setAccountNumber}>
              <SelectTrigger id="investigate-account">
                <SelectValue placeholder="Select an account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((account) => (
                  <SelectItem key={account.accountNumber} value={account.accountNumber}>
                    #{account.accountNumber} · {account.holderName} · {formatInr(account.currentBalance)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {accounts.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No accounts are available. Confirm the backend account feed is reachable.
              </p>
            )}
            <p className="flex items-start gap-1.5 pt-1 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" />
              The investigation persists a draft SAR on the server. Filing requires a compliance officer.
            </p>
          </div>
        ) : (
          <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-4" role="status" aria-live="polite">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-medium">
                <Loader2 className="size-4 animate-spin text-accent" aria-hidden="true" />
                Investigating account #{accountNumber}
              </span>
              <span className="tabular text-muted-foreground">{formatDuration(elapsed)}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              {ENGINE_STAGES.map((stage, index) => (
                <li key={stage} className="flex items-start gap-2">
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-accent/70" aria-hidden="true" />
                  <span className={index === ENGINE_STAGES.length - 1 ? "" : "opacity-80"}>{stage}</span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-muted-foreground">
              This can take a few seconds. Keep this window open; the result opens automatically.
            </p>
          </div>
        )}

        {mutation.isError && (
          <p role="alert" className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {mutation.error instanceof Error ? mutation.error.message : "The investigation failed."}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={running}>
            Cancel
          </Button>
          <Button
            onClick={() => mutation.mutate(accountNumber)}
            disabled={!accountNumber || running || accounts.length === 0}
          >
            {running ? <Loader2 className="size-4 animate-spin" /> : <Landmark className="size-4" />}
            {running ? "Running…" : "Run investigation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
