"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, LockKeyhole, Snowflake } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { createFreezeRequest } from "@/lib/api";

export function RequestFreezeDialog({
  open,
  onOpenChange,
  accountNumber
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountNumber: string;
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = React.useState("");

  React.useEffect(() => {
    if (open) setReason("");
  }, [open]);

  const mutation = useMutation({
    mutationFn: () => createFreezeRequest(accountNumber, reason.trim()),
    onSuccess: (request) => {
      void queryClient.invalidateQueries({ queryKey: ["freeze-requests"] });
      toast({
        title: "Freeze request submitted",
        description: `Request #${request.id} for account #${request.accountNumber} awaits compliance approval.`,
        variant: "success"
      });
      onOpenChange(false);
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Snowflake className="size-4 text-info" aria-hidden="true" />
            Request account freeze
          </DialogTitle>
          <DialogDescription>
            Account <span className="font-medium text-foreground">#{accountNumber}</span> will be frozen only after a
            compliance officer or administrator approves this request. Maker-checker applies: you cannot approve your
            own request.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="freeze-reason">Reason for the request</Label>
          <Textarea
            id="freeze-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={1000}
            rows={4}
            placeholder="Describe the suspicion, supporting evidence and urgency…"
          />
          <p className="text-xs text-muted-foreground">{reason.length}/1000 characters</p>
        </div>

        <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <LockKeyhole className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          The decision and any comment are recorded in the audit trail.
        </div>

        {mutation.isError && (
          <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {mutation.error instanceof Error ? mutation.error.message : "The freeze request failed."}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={reason.trim().length < 5 || mutation.isPending}>
            {mutation.isPending ? "Submitting…" : "Submit request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
