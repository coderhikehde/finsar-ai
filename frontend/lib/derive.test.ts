import { describe, expect, it } from "vitest";
import {
  accountRiskScore,
  burstGroups,
  counterpartiesFor,
  dashboardMetrics,
  isFlaggedTransaction,
  needsAttention,
  riskBands,
  typologyBreakdown
} from "@/lib/derive";
import type { CaseRecord } from "@/types/aml";
import { accountFeed, investigationResult } from "../test/fixtures";

const caseRecord: CaseRecord = {
  caseId: investigationResult.caseId,
  savedAt: "2026-12-12T11:00:00+05:30",
  durationMs: 4200,
  result: investigationResult
};

describe("dashboardMetrics", () => {
  it("aggregates account risk and case metrics", () => {
    const metrics = dashboardMetrics(accountFeed.accounts, [caseRecord]);
    expect(metrics.openSignals).toBe(3);
    expect(metrics.highRiskAccounts).toBe(2);
    expect(metrics.pendingSars).toBe(1);
    expect(metrics.filedThisMonth).toBe(0);
    expect(metrics.averageInvestigationMs).toBe(4200);
    expect(metrics.frozenAccounts).toBe(1);
  });

  it("returns null average when no investigation durations exist", () => {
    expect(dashboardMetrics(accountFeed.accounts, []).averageInvestigationMs).toBeNull();
  });
});

describe("case aggregations", () => {
  it("breaks down typologies", () => {
    expect(typologyBreakdown([caseRecord])).toEqual([{ name: "Structuring / Smurfing", value: 1 }]);
  });

  it("buckets risk scores", () => {
    const critical = riskBands([caseRecord]).find((band) => band.band === "Critical");
    expect(critical?.count).toBe(1);
  });

  it("ranks frozen accounts first in the attention list", () => {
    const rows = needsAttention(accountFeed.accounts, [caseRecord]);
    expect(rows[0].account.accountNumber).toBe("88310");
    expect(rows[0].score).toBe(100);
    expect(rows[0].reason).toMatch(/frozen/i);
  });

  it("derives an account score from the latest case", () => {
    const account = accountFeed.accounts[0];
    expect(accountRiskScore(account, [caseRecord])).toBe(92);
    expect(accountRiskScore(account, [])).toBe(65);
  });
});

describe("transaction utilities", () => {
  it("groups transactions inside a rolling burst window", () => {
    const groups = burstGroups(accountFeed.recentTransactions);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toHaveLength(4);
  });

  it("aggregates counterparties by direction", () => {
    const rows = counterpartiesFor("10294", accountFeed.recentTransactions);
    expect(rows[0].name).toBe("OFFSHORE-LLC");
    expect(rows[0].outflow).toBe(98000);
    const senderOne = rows.find((row) => row.name === "SENDER-ONE");
    expect(senderOne?.inflow).toBe(49500);
  });

  it("flags structured credits and explicit flag reasons", () => {
    const [canteen, structured, , , salary] = accountFeed.recentTransactions;
    expect(isFlaggedTransaction(canteen)).toBe(false);
    expect(isFlaggedTransaction(structured)).toBe(true);
    expect(isFlaggedTransaction(salary)).toBe(true);
  });
});
