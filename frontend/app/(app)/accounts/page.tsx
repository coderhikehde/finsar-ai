"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { FlaskConical, Landmark, Loader2, Pencil, Play, ShieldAlert, UserPlus } from "lucide-react";
import { useAccounts } from "@/lib/queries";
import { simulateScenario } from "@/lib/api";
import { useAuth } from "@/components/auth/auth-provider";
import { OnboardAccountDialog } from "@/components/accounts/onboard-account-dialog";
import { formatInr } from "@/lib/format";
import type { Account } from "@/types/aml";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/risk-badge";
import { DataTable } from "@/components/data/data-table";
import { RunInvestigationDialog } from "@/components/investigation/run-investigation-dialog";
import { toast } from "@/components/ui/toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export default function AccountsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const accountsQuery = useAccounts();
  const { hasRole } = useAuth();
  const canManageAccounts = hasRole("ADMIN", "SENIOR_ANALYST");
  const [investigateOpen, setInvestigateOpen] = React.useState(false);
  const [investigateAccount, setInvestigateAccount] = React.useState<string | undefined>(undefined);
  const [accountDialogOpen, setAccountDialogOpen] = React.useState(false);
  const [editingAccount, setEditingAccount] = React.useState<Account | null>(null);

  const simulation = useMutation({
    mutationFn: (scenario: "SMURFING" | "LAYERING") => simulateScenario(scenario),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      toast({
        title: "Simulation injected",
        description: result.message,
        variant: "success"
      });
      setInvestigateAccount(result.account.accountNumber);
      setInvestigateOpen(true);
    },
    onError: (error) => {
      toast({
        title: "Simulation failed",
        description: error instanceof Error ? error.message : "The AML engine rejected the request.",
        variant: "destructive"
      });
    }
  });

  const columns = React.useMemo<ColumnDef<Account, unknown>[]>(
    () => [
      {
        id: "customer",
        header: "Customer",
        accessorFn: (account) => `${account.holderName} ${account.accountNumber}`,
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary/5 text-primary">
              <Landmark className="size-3.5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[13px] font-medium">{row.original.holderName}</p>
              <p className="text-xs text-muted-foreground">#{row.original.accountNumber}</p>
            </div>
          </div>
        )
      },
      {
        accessorKey: "occupation",
        header: "Occupation",
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.occupation}</span>
      },
      {
        accessorKey: "declaredMonthlyIncome",
        header: "Declared / month",
        cell: ({ row }) => <span className="text-[13px] tabular">{formatInr(row.original.declaredMonthlyIncome)}</span>
      },
      {
        accessorKey: "currentBalance",
        header: "Balance",
        cell: ({ row }) => (
          <span className="text-[13px] font-medium tabular">{formatInr(row.original.currentBalance)}</span>
        )
      },
      {
        accessorKey: "riskStatus",
        header: "Risk status",
        cell: ({ row }) => <StatusBadge status={row.original.riskStatus} />
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            {canManageAccounts && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(event) => {
                  event.stopPropagation();
                  setEditingAccount(row.original);
                  setAccountDialogOpen(true);
                }}
              >
                <Pencil className="size-3.5" />
                Edit
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={(event) => {
                event.stopPropagation();
                setInvestigateAccount(row.original.accountNumber);
                setInvestigateOpen(true);
              }}
            >
              <Play className="size-3.5" />
              Investigate
            </Button>
          </div>
        )
      }
    ],
    [canManageAccounts]
  );

  const accounts = accountsQuery.data?.accounts ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Customers"
        title="Accounts"
        description="Monitored customer accounts with KYC income, balances and risk status from the FinSAR account feed."
        actions={
          <div className="flex flex-wrap gap-2">
            {canManageAccounts && (
              <Button
                variant="outline"
                onClick={() => {
                  setEditingAccount(null);
                  setAccountDialogOpen(true);
                }}
              >
                <UserPlus className="size-4" />
                Add account
              </Button>
            )}
            <Button onClick={() => { setInvestigateAccount(undefined); setInvestigateOpen(true); }}>
              <Play className="size-4" />
              Run investigation
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FlaskConical className="size-4 text-accent" aria-hidden="true" />
              Demo tools
            </CardTitle>
            <CardDescription>
              Inject a synthetic scenario into the running engine, then investigate the affected account. These actions
              write to the backend demo database.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => simulation.mutate("SMURFING")}
              disabled={simulation.isPending}
            >
              {simulation.isPending && simulation.variables === "SMURFING" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ShieldAlert className="size-4" />
              )}
              Simulate smurfing
            </Button>
            <Button
              variant="outline"
              onClick={() => simulation.mutate("LAYERING")}
              disabled={simulation.isPending}
            >
              {simulation.isPending && simulation.variables === "LAYERING" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <FlaskConical className="size-4" />
              )}
              Simulate layering
            </Button>
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0}>
                  <Badge variant="muted">deterministic engine</Badge>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                Simulations inject real transactions; the investigation then scores them with the configured rules.
              </TooltipContent>
            </Tooltip>
          </div>
        </CardHeader>
      </Card>

      {accountsQuery.isLoading ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : accountsQuery.isError ? (
        <ErrorState
          message={accountsQuery.error instanceof Error ? accountsQuery.error.message : "Unable to load accounts."}
          onRetry={() => void accountsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={accounts}
          caption="Monitored customer accounts"
          filterPlaceholder="Filter accounts…"
          csvFilename="finsar-accounts.csv"
          csvColumns={[
            { header: "Account", value: (account) => account.accountNumber },
            { header: "Holder", value: (account) => account.holderName },
            { header: "Occupation", value: (account) => account.occupation },
            { header: "Declared monthly income", value: (account) => account.declaredMonthlyIncome },
            { header: "Balance", value: (account) => account.currentBalance },
            { header: "Risk status", value: (account) => account.riskStatus }
          ]}
          onRowClick={(account) => router.push(`/accounts/${account.accountNumber}`)}
          emptyState={
            <EmptyState
              icon={Landmark}
              title="No accounts available"
              description="The account feed is empty. Confirm the backend database is seeded."
            />
          }
        />
      )}

      <RunInvestigationDialog
        open={investigateOpen}
        onOpenChange={setInvestigateOpen}
        defaultAccount={investigateAccount}
      />

      <OnboardAccountDialog
        open={accountDialogOpen}
        onOpenChange={setAccountDialogOpen}
        account={editingAccount}
      />

      <p className="text-xs text-muted-foreground">
        Need a full portfolio view?{" "}
        <Link href="/network" className="text-primary hover:underline">
          Open the network graph
        </Link>{" "}
        to explore connected counterparties.
      </p>
    </div>
  );
}
