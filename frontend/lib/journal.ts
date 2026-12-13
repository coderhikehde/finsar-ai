import type { CaseRecord, InvestigationResult, SavedView } from "@/types/aml";

const CASES_KEY = "finsar.case-journal.v1";
const VIEWS_KEY = "finsar.saved-views.v1";
const MAX_CASES = 30;

let caseCache: CaseRecord[] | null = null;
const caseListeners = new Set<() => void>();

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readJson<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown, onFailure?: () => void): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    onFailure?.();
  }
}

function loadCases(): CaseRecord[] {
  const stored = readJson<CaseRecord[]>(CASES_KEY, []);
  return Array.isArray(stored) ? stored.filter((entry) => entry?.result?.caseId) : [];
}

export function getCases(): CaseRecord[] {
  if (!caseCache) {
    caseCache = loadCases();
  }
  return caseCache;
}

export function subscribeToCases(listener: () => void): () => void {
  caseListeners.add(listener);
  return () => caseListeners.delete(listener);
}

function commitCases(next: CaseRecord[]): void {
  caseCache = next;
  writeJson(CASES_KEY, next, () => {
    // Quota exceeded: keep the newest half and retry once.
    const trimmed = next.slice(0, Math.max(1, Math.floor(next.length / 2)));
    caseCache = trimmed;
    writeJson(CASES_KEY, trimmed);
  });
  caseListeners.forEach((listener) => listener());
}

export function saveCase(result: InvestigationResult, durationMs: number): CaseRecord {
  const record: CaseRecord = {
    caseId: result.caseId,
    savedAt: new Date().toISOString(),
    durationMs,
    result
  };
  const next = [record, ...getCases().filter((entry) => entry.caseId !== record.caseId)].slice(0, MAX_CASES);
  commitCases(next);
  return record;
}

export function removeCase(caseId: string): void {
  commitCases(getCases().filter((entry) => entry.caseId !== caseId));
}

export function findCase(caseId: string): CaseRecord | undefined {
  return getCases().find((entry) => entry.caseId === caseId);
}

export function findCaseBySarId(sarId: number): CaseRecord | undefined {
  return getCases().find((entry) => entry.result.sarReport.id === sarId);
}

export function clearCases(): void {
  commitCases([]);
}

export function readSavedViews(): SavedView[] {
  return readJson<SavedView[]>(VIEWS_KEY, []);
}

export function writeSavedViews(views: SavedView[]): void {
  writeJson(VIEWS_KEY, views);
}
