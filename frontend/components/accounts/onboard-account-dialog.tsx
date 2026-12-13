"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Landmark, Pencil, Plus } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { createAccount, updateAccount } from "@/lib/api";
import { formatInr } from "@/lib/format";
import type { Account, RiskStatus } from "@/types/aml";

interface AccountForm {
  accountNumber: string;
  holderName: string;
  occupation: string;
  declaredMonthlyIncome: string;
  currentBalance: string;
  riskStatus: RiskStatus;
  accountType: "SAVINGS" | "CURRENT" | "CORPORATE";
  pan: string;
  kycStatus: "PENDING" | "VERIFIED" | "REJECTED" | "EXPIRED";
}

const EMPTY: AccountForm = {
  accountNumber: "",
  holderName: "",
  occupation: "",
  declaredMonthlyIncome: "",
  currentBalance: "",
  riskStatus: "NORMAL",
  accountType: "SAVINGS",
  pan: "",
  kycStatus: "PENDING"
};

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const ACCOUNT_REGEX = /^[A-Za-z0-9-]{5,32}$/;

export function OnboardAccountDialog({
  open,
  onOpenChange,
  account
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account?: Account | null;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = React.useState<AccountForm>(EMPTY);
  const editing = Boolean(account);

  React.useEffect(() => {
    if (!open) return;
    setForm(
      account
        ? {
            accountNumber: account.accountNumber,
            holderName: account.holderName,
            occupation: account.occupation,
            declaredMonthlyIncome: String(account.declaredMonthlyIncome),
            currentBalance: String(account.currentBalance),
            riskStatus: account.riskStatus as RiskStatus,
            accountType: (account.accountType as AccountForm["accountType"]) ?? "SAVINGS",
            pan: account.pan ?? "",
            kycStatus: (account.kycStatus as AccountForm["kycStatus"]) ?? "PENDING"
          }
        : EMPTY
    );
  }, [open, account]);

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        holderName: form.holderName.trim(),
        occupation: form.occupation.trim(),
        declaredMonthlyIncome: Number(form.declaredMonthlyIncome),
        currentBalance: Number(form.currentBalance),
        riskStatus: form.riskStatus,
        accountType: form.accountType,
        pan: form.pan.trim().toUpperCase(),
        kycStatus: form.kycStatus
      };
      return account
        ? updateAccount(account.accountNumber, payload)
        : createAccount({ ...payload, accountNumber: form.accountNumber.trim() });
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      void queryClient.invalidateQueries({ queryKey: ["account-transactions"] });
      toast({
        title: editing ? "Account updated" : "Account onboarded",
        description: `#${saved.accountNumber} · ${saved.holderName}`,
        variant: "success"
      });
      onOpenChange(false);
    }
  });

  const panValid = form.pan.trim() === "" || PAN_REGEX.test(form.pan.trim().toUpperCase());
  const accountNumberValid = editing || ACCOUNT_REGEX.test(form.accountNumber.trim());
  const valid =
    accountNumberValid &&
    form.holderName.trim().length > 0 &&
    form.occupation.trim().length > 0 &&
    form.declaredMonthlyIncome !== "" &&
    Number(form.declaredMonthlyIncome) >= 0 &&
    form.currentBalance !== "" &&
    Number(form.currentBalance) >= 0 &&
    panValid;

  const update = <K extends keyof AccountForm>(field: K, value: AccountForm[K]) =>
    setForm((current) => ({ ...current, [field]: value }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {editing ? (
              <Pencil className="size-4 text-accent" aria-hidden="true" />
            ) : (
              <Landmark className="size-4 text-accent" aria-hidden="true" />
            )}
            {editing ? `Edit account #${account?.accountNumber}` : "Onboard a monitored account"}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? "Update the customer profile, KYC state and risk status."
              : "Add a customer account and its KYC details. Transactions can then be ingested against this account number."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="onboard-account-number">Account number</Label>
            <Input
              id="onboard-account-number"
              value={form.accountNumber}
              onChange={(event) => update("accountNumber", event.target.value)}
              maxLength={32}
              disabled={editing}
              aria-invalid={!accountNumberValid}
              placeholder="e.g. 55678"
            />
            <p className="text-[11px] text-muted-foreground">5–32 letters, digits or hyphens.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="onboard-holder">Customer / holder name</Label>
            <Input
              id="onboard-holder"
              value={form.holderName}
              onChange={(event) => update("holderName", event.target.value)}
              maxLength={255}
              placeholder="e.g. Meera Iyer"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="onboard-occupation">Occupation / profile</Label>
            <Input
              id="onboard-occupation"
              value={form.occupation}
              onChange={(event) => update("occupation", event.target.value)}
              maxLength={255}
              placeholder="e.g. Salaried Software Engineer"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="onboard-pan">PAN</Label>
            <Input
              id="onboard-pan"
              value={form.pan}
              onChange={(event) => update("pan", event.target.value.toUpperCase())}
              maxLength={10}
              aria-invalid={!panValid}
              placeholder="ABCDE1234F"
              className="font-mono uppercase"
            />
            <p className={`text-[11px] ${panValid ? "text-muted-foreground" : "text-destructive"}`}>
              {panValid ? "Optional. Format: 5 letters, 4 digits, 1 letter." : "Invalid PAN format."}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="onboard-type">Account type</Label>
            <Select value={form.accountType} onValueChange={(value) => update("accountType", value as AccountForm["accountType"])}>
              <SelectTrigger id="onboard-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SAVINGS">Savings</SelectItem>
                <SelectItem value="CURRENT">Current</SelectItem>
                <SelectItem value="CORPORATE">Corporate</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="onboard-kyc">KYC status</Label>
            <Select value={form.kycStatus} onValueChange={(value) => update("kycStatus", value as AccountForm["kycStatus"])}>
              <SelectTrigger id="onboard-kyc">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="VERIFIED">Verified</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="EXPIRED">Expired</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="onboard-risk">Risk status</Label>
            <Select value={form.riskStatus} onValueChange={(value) => update("riskStatus", value as RiskStatus)}>
              <SelectTrigger id="onboard-risk">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NORMAL">Normal</SelectItem>
                <SelectItem value="UNDER_INVESTIGATION">Under investigation</SelectItem>
                <SelectItem value="FROZEN">Frozen</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="onboard-income">Declared monthly income (₹)</Label>
            <Input
              id="onboard-income"
              type="number"
              min="0"
              step="0.01"
              value={form.declaredMonthlyIncome}
              onChange={(event) => update("declaredMonthlyIncome", event.target.value)}
              placeholder="50000.00"
            />
            <p className="text-[11px] text-muted-foreground">
              {form.declaredMonthlyIncome ? formatInr(Number(form.declaredMonthlyIncome), true) : "Shown in Indian format."}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="onboard-balance">Opening balance (₹)</Label>
            <Input
              id="onboard-balance"
              type="number"
              min="0"
              step="0.01"
              value={form.currentBalance}
              onChange={(event) => update("currentBalance", event.target.value)}
              placeholder="10000.00"
            />
            <p className="text-[11px] text-muted-foreground">
              {form.currentBalance ? formatInr(Number(form.currentBalance), true) : "Shown in Indian format."}
            </p>
          </div>
        </div>

        {mutation.isError && (
          <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {mutation.error instanceof Error ? mutation.error.message : "The account could not be saved."}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={!valid || mutation.isPending}>
            {editing ? <Pencil className="size-4" /> : <Plus className="size-4" />}
            {mutation.isPending ? "Saving…" : editing ? "Save changes" : "Create account"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
