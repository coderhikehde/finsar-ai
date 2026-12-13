"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowLeftRight, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { fetchAlerts, ingestTransaction } from "@/lib/api";
import { useAccounts } from "@/lib/queries";
import { formatInr } from "@/lib/format";
import type { Alert, IngestTransactionInput, IngestionAccepted } from "@/types/aml";

const CHANNELS: IngestTransactionInput["channel"][] = ["UPI", "IMPS", "NEFT", "RTGS", "SWIFT", "CASH", "CHEQUE"];

function localDateTimeValue(date = new Date()): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

interface SubmitResult {
  accepted: IngestionAccepted;
  newAlerts: Alert[];
  monitoredAccount: string;
}

export function NewTransactionDialog({
  open,
  onOpenChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const accountsQuery = useAccounts();
  const accounts = accountsQuery.data?.accounts ?? [];

  const [fromAccount, setFromAccount] = React.useState("");
  const [toAccount, setToAccount] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [channel, setChannel] = React.useState<IngestTransactionInput["channel"]>("UPI");
  const [timestamp, setTimestamp] = React.useState(localDateTimeValue);
  const [country, setCountry] = React.useState("India");
  const [remarks, setRemarks] = React.useState("");
  const [bank, setBank] = React.useState("");
  const [ifsc, setIfsc] = React.useState("");
  const [idempotencyKey, setIdempotencyKey] = React.useState(() => crypto.randomUUID());
  const [result, setResult] = React.useState<SubmitResult | null>(null);
  const [future, setFuture] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setFromAccount("");
    setToAccount("");
    setAmount("");
    setChannel("UPI");
    setTimestamp(localDateTimeValue());
    setCountry("India");
    setRemarks("");
    setBank("");
    setIfsc("");
    setResult(null);
    setFuture(false);
    setIdempotencyKey(crypto.randomUUID());
  }, [open]);

  const onTimestampChange = (value: string) => {
    setTimestamp(value);
    setFuture(new Date(value).getTime() > Date.now() + 60_000);
  };

  const sameAccount = fromAccount.trim().length > 0 && fromAccount.trim().toLowerCase() === toAccount.trim().toLowerCase();
  const amountValue = Number(amount);
  const valid =
    fromAccount.trim().length > 0 &&
    toAccount.trim().length > 0 &&
    !sameAccount &&
    Number.isFinite(amountValue) &&
    amountValue > 0 &&
    !future;

  const mutation = useMutation({
    mutationFn: async (): Promise<SubmitResult> => {
      const monitored =
        accounts.find((account) => account.accountNumber === fromAccount.trim()) ??
        accounts.find((account) => account.accountNumber === toAccount.trim());
      if (!monitored) {
        throw new Error("At least one side must match a monitored account number.");
      }
      const before = await fetchAlerts({ accountNumber: monitored.accountNumber, size: 100 });
      const beforeIds = new Set(before.content.map((alert) => alert.id));
      const details = [
        remarks.trim(),
        bank.trim() ? `Bank: ${bank.trim()}` : "",
        ifsc.trim() ? `IFSC: ${ifsc.trim()}` : ""
      ].filter(Boolean).join(" | ");

      const accepted = await ingestTransaction(
        {
          fromAccount: fromAccount.trim(),
          toAccount: toAccount.trim(),
          amount: amountValue,
          timestamp: timestamp.length === 16 ? `${timestamp}:00` : timestamp,
          channel,
          country: country.trim() || undefined,
          flagReason: details || undefined
        },
        idempotencyKey
      );

      let newAlerts: Alert[] = [];
      for (let attempt = 0; attempt < 4; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 900));
        const after = await fetchAlerts({ accountNumber: monitored.accountNumber, size: 100 });
        newAlerts = after.content.filter((alert) => !beforeIds.has(alert.id));
        if (newAlerts.length > 0) break;
      }
      return { accepted, newAlerts, monitoredAccount: monitored.accountNumber };
    },
    onSuccess: (submitResult) => {
      setResult(submitResult);
      setIdempotencyKey(crypto.randomUUID());
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      void queryClient.invalidateQueries({ queryKey: ["alerts"] });
      toast({
        title: submitResult.accepted.duplicate ? "Duplicate request replayed" : "Transaction queued",
        description: `${submitResult.accepted.accepted} transaction(s) accepted for detection.`,
        variant: "success"
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowLeftRight className="size-4 text-accent" aria-hidden="true" />
            New transaction
          </DialogTitle>
          <DialogDescription>
            Enter a bank transaction manually. At least one side must be a monitored account. Detection runs
            asynchronously after acceptance.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="txn-from">Sender account</Label>
            <Input
              id="txn-from"
              list="monitored-accounts"
              value={fromAccount}
              onChange={(event) => setFromAccount(event.target.value)}
              placeholder="Account number or external sender"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="txn-to">Receiver account</Label>
            <Input
              id="txn-to"
              list="monitored-accounts"
              value={toAccount}
              onChange={(event) => setToAccount(event.target.value)}
              placeholder="Account number or external beneficiary"
              aria-invalid={sameAccount}
            />
          </div>
          <datalist id="monitored-accounts">
            {accounts.map((account) => (
              <option key={account.accountNumber} value={account.accountNumber}>
                {account.holderName}
              </option>
            ))}
          </datalist>

          <div className="space-y-2">
            <Label htmlFor="txn-amount">Amount (₹)</Label>
            <Input
              id="txn-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="49500.00"
            />
            <p className="text-[11px] text-muted-foreground">
              {amount ? formatInr(Number(amount), true) : "Indian number format preview."}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="txn-channel">Channel</Label>
            <Select value={channel} onValueChange={(value) => setChannel(value as IngestTransactionInput["channel"])}>
              <SelectTrigger id="txn-channel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CHANNELS.map((value) => (
                  <SelectItem key={value} value={value}>{value}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="txn-time">Date and time (IST)</Label>
            <Input
              id="txn-time"
              type="datetime-local"
              value={timestamp}
              onChange={(event) => onTimestampChange(event.target.value)}
              aria-invalid={future}
            />
            {future && <p className="text-[11px] text-destructive">Timestamp cannot be in the future.</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="txn-country">Counterparty country</Label>
            <Input
              id="txn-country"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              placeholder="India"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="txn-bank">Counterparty bank (optional)</Label>
            <Input
              id="txn-bank"
              value={bank}
              onChange={(event) => setBank(event.target.value)}
              placeholder="e.g. HDFC Bank"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="txn-ifsc">IFSC (optional)</Label>
            <Input
              id="txn-ifsc"
              value={ifsc}
              onChange={(event) => setIfsc(event.target.value.toUpperCase())}
              placeholder="HDFC0001234"
              className="font-mono uppercase"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="txn-remarks">Remarks</Label>
            <Textarea
              id="txn-remarks"
              rows={2}
              maxLength={400}
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              placeholder="Purpose, narration or analyst note…"
            />
          </div>
        </div>

        {sameAccount && (
          <p role="alert" className="text-sm text-destructive">Sender and receiver must be different.</p>
        )}

        {mutation.isError && (
          <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {mutation.error instanceof Error ? mutation.error.message : "The transaction could not be submitted."}
          </p>
        )}

        {result && (
          <div className={`rounded-lg border px-4 py-3 text-sm ${
            result.newAlerts.length > 0
              ? "border-warning/30 bg-warning/5"
              : "border-success/30 bg-success/5"
          }`}>
            <div className="flex items-center gap-2 font-medium">
              {result.newAlerts.length > 0 ? (
                <AlertCircle className="size-4 text-warning" />
              ) : (
                <CheckCircle2 className="size-4 text-success" />
              )}
              {result.newAlerts.length > 0
                ? `${result.newAlerts.length} alert${result.newAlerts.length === 1 ? "" : "s"} raised`
                : "No alerts raised"}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Request {result.accepted.requestId.slice(0, 8)} · account #{result.monitoredAccount}
            </p>
            {result.newAlerts.length > 0 && (
              <Button variant="link" size="sm" className="mt-1 h-auto px-0" asChild>
                <Link href="/alerts">
                  Open alerts <ArrowRight className="size-3" />
                </Link>
              </Button>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            Close
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={!valid || mutation.isPending}>
            {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <ArrowLeftRight className="size-4" />}
            {mutation.isPending ? "Submitting…" : "Submit transaction"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
