import type { Account, CaseRecord, Transaction } from "@/types/aml";
import { formatInr, istDateKey, typologyLabel, toNumber } from "@/lib/format";

const OPEN_SAR_STATUSES = new Set(["DRAFT", "SUBMITTED", "ESCALATED", "UNDER_REVIEW", "PENDING"]);

export function isSarOpen(status: string): boolean {
  return OPEN_SAR_STATUSES.has(status.toUpperCase());
}

export function isFlaggedTransaction(transaction: Transaction): boolean {
  const amount = toNumber(transaction.amount);
  return Boolean(transaction.flagReason) || (amount >= 45_000 && amount < 50_000);
}

export function accountRiskScore(account: Account, cases: CaseRecord[]): number {
  if (account.riskStatus === "FROZEN") return 100;
  const caseScores = cases
    .filter((entry) => entry.result.accountNumber === account.accountNumber)
    .map((entry) => entry.result.sarReport.riskScore);
  const base = account.riskStatus === "UNDER_INVESTIGATION" ? 65 : 0;
  return Math.max(base, ...caseScores, 0);
}

export interface DashboardMetrics {
  openSignals: number;
  highRiskAccounts: number;
  pendingSars: number;
  filedThisMonth: number;
  averageInvestigationMs: number | null;
  frozenAccounts: number;
}

export function dashboardMetrics(accounts: Account[], cases: CaseRecord[]): DashboardMetrics {
  const flagged = accounts.filter((account) => account.riskStatus !== "NORMAL");
  const openCases = cases.filter((entry) => isSarOpen(entry.result.sarReport.status));
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const filedThisMonth = cases.filter(
    (entry) =>
      entry.result.sarReport.status.toUpperCase() === "FILED" &&
      istDateKey(entry.result.sarReport.createdAt).startsWith(monthKey)
  );
  const durations = cases.map((entry) => entry.durationMs).filter((value) => Number.isFinite(value) && value > 0);
  const highRisk = accounts.filter((account) => accountRiskScore(account, cases) >= 70);

  return {
    openSignals: flagged.length + openCases.length,
    highRiskAccounts: highRisk.length,
    pendingSars: openCases.length,
    filedThisMonth: filedThisMonth.length,
    averageInvestigationMs: durations.length ? durations.reduce((sum, value) => sum + value, 0) / durations.length : null,
    frozenAccounts: accounts.filter((account) => account.riskStatus === "FROZEN").length
  };
}

export interface DailySignal {
  date: string;
  signals: number;
  investigations: number;
}

export function buildSignalSeries(transactions: Transaction[], cases: CaseRecord[], days = 14): DailySignal[] {
  const buckets = new Map<string, { signals: number; investigations: number }>();
  const keys: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    const key = istDateKey(date);
    keys.push(key);
    buckets.set(key, { signals: 0, investigations: 0 });
  }
  for (const transaction of transactions) {
    if (!isFlaggedTransaction(transaction)) continue;
    const key = istDateKey(transaction.timestamp);
    const bucket = buckets.get(key);
    if (bucket) bucket.signals += 1;
  }
  for (const entry of cases) {
    const key = istDateKey(entry.savedAt);
    const bucket = buckets.get(key);
    if (bucket) bucket.investigations += 1;
  }
  return keys.map((key) => {
    const bucket = buckets.get(key) ?? { signals: 0, investigations: 0 };
    return {
      date: new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" }).format(
        new Date(`${key}T00:00:00+05:30`)
      ),
      ...bucket
    };
  });
}

export function typologyBreakdown(cases: CaseRecord[]): { name: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const entry of cases) {
    const label = typologyLabel(entry.result.sarReport.typology);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export function riskBands(cases: CaseRecord[]): { band: string; count: number }[] {
  const bands = [
    { band: "Low", count: 0, min: 0, max: 40 },
    { band: "Medium", count: 0, min: 40, max: 70 },
    { band: "High", count: 0, min: 70, max: 90 },
    { band: "Critical", count: 0, min: 90, max: 101 }
  ];
  for (const entry of cases) {
    const score = entry.result.sarReport.riskScore;
    const band = bands.find((candidate) => score >= candidate.min && score < candidate.max);
    if (band) band.count += 1;
  }
  return bands.map(({ band, count }) => ({ band, count }));
}

export interface AttentionRow {
  account: Account;
  score: number;
  reason: string;
  caseId?: string;
}

export function needsAttention(accounts: Account[], cases: CaseRecord[], limit = 5): AttentionRow[] {
  return accounts
    .map<AttentionRow>((account) => {
      const related = cases
        .filter((entry) => entry.result.accountNumber === account.accountNumber)
        .sort((a, b) => b.result.sarReport.riskScore - a.result.sarReport.riskScore)[0];
      const score = accountRiskScore(account, cases);
      const reason =
        account.riskStatus === "FROZEN"
          ? "Account frozen pending review"
          : account.riskStatus === "UNDER_INVESTIGATION"
            ? "Under investigation"
            : related
              ? `Latest SAR risk ${related.result.sarReport.riskScore} · ${typologyLabel(related.result.sarReport.typology)}`
              : "No open signal";
      return { account, score, reason, caseId: related?.caseId };
    })
    .sort((a, b) => b.score - a.score || toNumber(b.account.currentBalance) - toNumber(a.account.currentBalance))
    .slice(0, limit);
}

export interface CounterpartyRow {
  name: string;
  inflow: number;
  outflow: number;
  count: number;
}

export function counterpartiesFor(accountNumber: string, transactions: Transaction[]): CounterpartyRow[] {
  const rows = new Map<string, CounterpartyRow>();
  for (const transaction of transactions) {
    const incoming = transaction.toAccount === accountNumber;
    const outgoing = transaction.fromAccount === accountNumber;
    if (!incoming && !outgoing) continue;
    const name = incoming ? transaction.fromAccount : transaction.toAccount;
    const row = rows.get(name) ?? { name, inflow: 0, outflow: 0, count: 0 };
    if (incoming) row.inflow += toNumber(transaction.amount);
    if (outgoing) row.outflow += toNumber(transaction.amount);
    row.count += 1;
    rows.set(name, row);
  }
  return [...rows.values()].sort((a, b) => b.inflow + b.outflow - (a.inflow + a.outflow));
}

export function accountTransactions(accountNumber: string, transactions: Transaction[]): Transaction[] {
  return transactions
    .filter((transaction) => transaction.fromAccount === accountNumber || transaction.toAccount === accountNumber)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

/** Group transactions that occur within a rolling burst window (default 10 min). */
export function burstGroups(transactions: Transaction[], windowMinutes = 10): Transaction[][] {
  const sorted = [...transactions].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const groups: Transaction[][] = [];
  let current: Transaction[] = [];
  let windowStart = 0;
  for (const transaction of sorted) {
    const time = new Date(transaction.timestamp.replace(" ", "T")).getTime();
    if (current.length === 0) {
      current = [transaction];
      windowStart = time;
      continue;
    }
    if (time - windowStart <= windowMinutes * 60_000) {
      current.push(transaction);
    } else {
      if (current.length > 1) groups.push(current);
      current = [transaction];
      windowStart = time;
    }
  }
  if (current.length > 1) groups.push(current);
  return groups;
}

export function sumAmount(transactions: Transaction[]): number {
  return transactions.reduce((sum, transaction) => sum + toNumber(transaction.amount), 0);
}

export function compactMoney(value: number): string {
  return formatInr(value);
}
