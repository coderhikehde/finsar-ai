import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  fetchAccountTransactions,
  fetchAccounts,
  fetchAlerts,
  fetchRegulations,
  fetchSars,
  listFreezeRequests
} from "@/lib/api";
import { getCases, subscribeToCases } from "@/lib/journal";
import type {
  AlertQuery,
  CaseRecord,
  FreezeRequest,
  SarQuery
} from "@/types/aml";

const EMPTY_CASES: CaseRecord[] = [];

export function useAccounts() {
  return useQuery({ queryKey: ["accounts"], queryFn: fetchAccounts });
}

export function useCaseJournal(): CaseRecord[] {
  return React.useSyncExternalStore(subscribeToCases, getCases, () => EMPTY_CASES);
}

export function useFreezeRequests() {
  return useQuery<FreezeRequest[]>({
    queryKey: ["freeze-requests"],
    queryFn: listFreezeRequests
  });
}

export function useAlerts(query: AlertQuery) {
  return useQuery({
    queryKey: ["alerts", query],
    queryFn: () => fetchAlerts(query)
  });
}

export function useSars(query: SarQuery) {
  return useQuery({
    queryKey: ["sars", query],
    queryFn: () => fetchSars(query)
  });
}

export function useAccountTransactions(accountNumber: string, page = 0, size = 25) {
  return useQuery({
    queryKey: ["account-transactions", accountNumber, page, size],
    queryFn: () => fetchAccountTransactions(accountNumber, page, size),
    enabled: Boolean(accountNumber)
  });
}

export function useRegulations() {
  return useQuery({
    queryKey: ["regulations"],
    queryFn: fetchRegulations
  });
}
