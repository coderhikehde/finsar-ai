import { apiClient } from "@/lib/openapi-client";
import type {
  AccountFeed,
  AccountGraph,
  AdminUser,
  Alert,
  AlertQuery,
  ApiAlert,
  ApiError,
  ApiRegulationDocument,
  ApiSarListItem,
  ApiTransaction,
  Account,
  AuditLogEntry,
  AuditVerification,
  AuthResponse,
  CreateAccountInput,
  DemoResetResponse,
  FreezeRequest,
  IngestTransactionInput,
  IngestionAccepted,
  InvestigationResult,
  InvestigationStep,
  InvestigationStreamComplete,
  PageDto,
  RegulationDocument,
  Role,
  SarActionName,
  SarLifecycle,
  SarListItem,
  SarQuery,
  ShortestPath,
  SimulationResult,
  SpringPage,
  Transaction,
  UpdateAccountInput
} from "@/types/aml";

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/$/, "");

export class ApiClientError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

interface AuthBridge {
  getToken: () => string | null;
  refresh: () => Promise<string | null>;
  onSessionExpired: () => void;
}

let authBridge: AuthBridge | null = null;

export function setAuthBridge(bridge: AuthBridge | null): void {
  authBridge = bridge;
}

interface RequestOptions {
  auth?: boolean;
  retryOnUnauthorized?: boolean;
  signal?: AbortSignal;
  headers?: HeadersInit;
}

async function parseError(response: Response): Promise<ApiClientError> {
  let message = `Request failed with HTTP ${response.status}`;
  try {
    const body = (await response.json()) as ApiError;
    message = body.detail || body.title || body.error || message;
  } catch {
    // The backend returned a non-JSON error; keep the HTTP status message.
  }
  return new ApiClientError(message, responseStatus(response));
}

async function request<T>(path: string, init: RequestInit = {}, options: RequestOptions = {}): Promise<T> {
  const { auth = true, retryOnUnauthorized = true, signal, headers } = options;
  const token = auth ? authBridge?.getToken() ?? null : null;
  const response = await fetch(`${API_BASE}${path}`, {
    cache: "no-store",
    ...init,
    signal,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {})
    }
  });

  if (response.status === 401 && auth && retryOnUnauthorized && authBridge) {
    const refreshed = await authBridge.refresh();
    if (refreshed) {
      return request<T>(path, init, { ...options, retryOnUnauthorized: false });
    }
    authBridge.onSessionExpired();
  }

  if (!response.ok) {
    throw await parseError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

async function requestBlob(
  path: string,
  options: { signal?: AbortSignal; retryOnUnauthorized?: boolean } = {}
): Promise<Blob> {
  const { signal, retryOnUnauthorized = true } = options;
  const token = authBridge?.getToken() ?? null;
  const response = await fetch(`${API_BASE}${path}`, {
    cache: "no-store",
    signal,
    headers: {
      Accept: "*/*",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  if (response.status === 401 && retryOnUnauthorized && authBridge) {
    const refreshed = await authBridge.refresh();
    if (refreshed) {
      return requestBlob(path, { signal, retryOnUnauthorized: false });
    }
    authBridge.onSessionExpired();
  }

  if (!response.ok) {
    throw await parseError(response);
  }
  return response.blob();
}

/* ------------------------------------------------------------------ */
/* Authentication                                                      */
/* ------------------------------------------------------------------ */

export function login(username: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>(
    "/api/auth/login",
    { method: "POST", body: JSON.stringify({ username, password }), credentials: "include" },
    { auth: false }
  );
}

export function refreshSession(): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/refresh", { method: "POST", credentials: "include" }, { auth: false });
}

export async function logoutSession(): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json" }
    });
  } catch {
    // Local session is cleared even when the network call fails.
  }
}

/* ------------------------------------------------------------------ */
/* AML accounts, simulation and investigation                          */
/* ------------------------------------------------------------------ */

export function fetchAccounts(): Promise<AccountFeed> {
  return request<AccountFeed>("/api/aml/accounts");
}

export function simulateScenario(scenario: "SMURFING" | "LAYERING"): Promise<SimulationResult> {
  return request<SimulationResult>(`/api/aml/simulate/${scenario}`, { method: "POST" });
}

export function createAccount(input: CreateAccountInput): Promise<Account> {
  return request<Account>("/api/v1/accounts", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export function ingestTransaction(
  input: IngestTransactionInput,
  idempotencyKey: string
): Promise<IngestionAccepted> {
  return request<IngestionAccepted>(
    "/api/v1/transactions",
    { method: "POST", body: JSON.stringify(input) },
    { headers: { "Idempotency-Key": idempotencyKey } }
  );
}

export function updateAccount(accountNumber: string, input: UpdateAccountInput): Promise<Account> {
  return request<Account>(`/api/v1/accounts/${encodeURIComponent(accountNumber)}`, {
    method: "PUT",
    body: JSON.stringify(input)
  });
}

export function deleteAccount(accountNumber: string): Promise<void> {
  return request<void>(`/api/v1/accounts/${encodeURIComponent(accountNumber)}`, {
    method: "DELETE"
  });
}

export function investigateAccount(accountNumber: string, signal?: AbortSignal): Promise<InvestigationResult> {
  return request<InvestigationResult>(
    `/api/aml/investigate/${encodeURIComponent(accountNumber)}`,
    { method: "POST" },
    { signal }
  );
}

/* ------------------------------------------------------------------ */
/* Graph                                                               */
/* ------------------------------------------------------------------ */

export function fetchAccountGraph(accountIdentifier: string, depth = 3): Promise<AccountGraph> {
  return request<AccountGraph>(
    `/api/v1/graph/account/${encodeURIComponent(accountIdentifier)}?depth=${depth}`
  );
}

export function fetchShortestPath(source: string, sink: string): Promise<ShortestPath> {
  return request<ShortestPath>(
    `/api/v1/graph/path?source=${encodeURIComponent(source)}&sink=${encodeURIComponent(sink)}`
  );
}

/* ------------------------------------------------------------------ */
/* Investigation SSE stream                                            */
/* ------------------------------------------------------------------ */

export interface InvestigationStreamHandlers {
  onStep?: (step: InvestigationStep) => void;
  onComplete?: (complete: InvestigationStreamComplete) => void;
  onConnected?: (complete: InvestigationStreamComplete) => void;
  onError?: (message: string) => void;
}

/**
 * Consume the server-sent event stream for an investigation. EventSource cannot
 * send the bearer token, so this uses fetch and parses the SSE frames manually.
 */
export async function streamInvestigation(
  investigationId: string,
  handlers: InvestigationStreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  const token = authBridge?.getToken() ?? null;
  const response = await fetch(`${API_BASE}/api/v1/investigations/${investigationId}/stream`, {
    headers: {
      Accept: "text/event-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    signal
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  if (!response.body) {
    throw new ApiClientError("The stream returned no body", 500);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let boundary = buffer.indexOf("\n\n");
      while (boundary >= 0) {
        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        handleFrame(frame, handlers);
        boundary = buffer.indexOf("\n\n");
      }
    }
  } finally {
    reader.releaseLock();
  }
}

function handleFrame(frame: string, handlers: InvestigationStreamHandlers): void {
  let event = "message";
  const dataLines: string[] = [];
  for (const line of frame.split(/\r?\n/)) {
    if (line.startsWith("event:")) {
      event = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trimStart());
    }
  }
  const data = dataLines.join("\n");
  if (!data) return;
  try {
    if (event === "step") {
      handlers.onStep?.(JSON.parse(data) as InvestigationStep);
    } else if (event === "complete") {
      handlers.onComplete?.(JSON.parse(data) as InvestigationStreamComplete);
    } else if (event === "connected") {
      handlers.onConnected?.(JSON.parse(data) as InvestigationStreamComplete);
    } else if (event === "error") {
      handlers.onError?.(data);
    }
  } catch {
    handlers.onError?.(`Unable to parse ${event} event`);
  }
}

/* ------------------------------------------------------------------ */
/* SAR lifecycle and export                                            */
/* ------------------------------------------------------------------ */

export function fetchSarTimeline(sarId: number): Promise<SarLifecycle> {
  return request<SarLifecycle>(`/api/v1/sars/${sarId}/timeline`);
}

export function performSarAction(sarId: number, action: SarActionName, comment?: string): Promise<SarLifecycle> {
  return request<SarLifecycle>(`/api/v1/sars/${sarId}/${action.toLowerCase()}`, {
    method: "POST",
    body: JSON.stringify({ comment: comment ?? null })
  });
}

export function exportSar(sarId: number, format: "pdf" | "json", signal?: AbortSignal): Promise<Blob> {
  return requestBlob(`/api/v1/sars/${sarId}/export?format=${format}`, { signal });
}

/* ------------------------------------------------------------------ */
/* Freeze requests                                                     */
/* ------------------------------------------------------------------ */

export function listFreezeRequests(): Promise<FreezeRequest[]> {
  return request<FreezeRequest[]>("/api/v1/freeze-requests");
}

export function createFreezeRequest(accountNumber: string, reason: string): Promise<FreezeRequest> {
  return request<FreezeRequest>("/api/v1/freeze-requests", {
    method: "POST",
    body: JSON.stringify({ accountNumber, reason })
  });
}

export function decideFreezeRequest(
  id: number,
  decision: "approve" | "reject",
  comment?: string
): Promise<FreezeRequest> {
  return request<FreezeRequest>(`/api/v1/freeze-requests/${id}/${decision}`, {
    method: "POST",
    body: JSON.stringify({ comment: comment ?? null })
  });
}

/* ------------------------------------------------------------------ */
/* Audit log                                                           */
/* ------------------------------------------------------------------ */

export interface AuditQuery {
  actor?: string;
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export function queryAuditLog(query: AuditQuery = {}): Promise<SpringPage<AuditLogEntry>> {
  const params = new URLSearchParams();
  if (query.actor) params.set("actor", query.actor);
  if (query.action) params.set("action", query.action);
  if (query.entityType) params.set("entityType", query.entityType);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  params.set("page", String(query.page ?? 0));
  params.set("size", String(query.size ?? 25));
  params.set("sort", "createdAt,desc");
  return request<SpringPage<AuditLogEntry>>(`/api/v1/audit?${params.toString()}`);
}

export function verifyAuditChain(): Promise<AuditVerification> {
  return request<AuditVerification>("/api/v1/audit/verify");
}

/* ------------------------------------------------------------------ */
/* User administration                                                 */
/* ------------------------------------------------------------------ */

export function listAdminUsers(): Promise<AdminUser[]> {
  return request<AdminUser[]>("/api/v1/admin/users");
}

export function createAdminUser(input: {
  username: string;
  password: string;
  displayName: string;
  role: Role;
}): Promise<AdminUser> {
  return request<AdminUser>("/api/v1/admin/users", { method: "POST", body: JSON.stringify(input) });
}

export function setAdminUserEnabled(id: number, enabled: boolean): Promise<AdminUser> {
  return request<AdminUser>(`/api/v1/admin/users/${id}/enabled`, {
    method: "PATCH",
    body: JSON.stringify({ enabled })
  });
}

export function resetDemoData(): Promise<DemoResetResponse> {
  return request<DemoResetResponse>("/api/v1/admin/demo/reset", { method: "POST" });
}

/* ------------------------------------------------------------------ */
/* Server-backed compliance queries (typed OpenAPI client)             */
/* ------------------------------------------------------------------ */

export async function fetchAlerts(query: AlertQuery = {}): Promise<PageDto<Alert>> {
  const { data, error, response } = await apiClient.GET("/api/v1/alerts", {
    params: {
      query: {
        severity: query.severity,
        typology: query.typology,
        status: query.status,
        accountNumber: query.accountNumber,
        pageable: { page: query.page ?? 0, size: query.size ?? 25 }
      }
    }
  });
  if (error || !data) {
    throw new ApiClientError(errorDetail(error, "Unable to load alerts"), responseStatus(response));
  }
  return {
    content: (data.content ?? []).map(toAlert),
    page: data.page ?? 0,
    size: data.size ?? 0,
    totalElements: data.totalElements ?? 0,
    totalPages: data.totalPages ?? 0,
    first: Boolean(data.first),
    last: Boolean(data.last)
  };
}

export async function fetchSars(query: SarQuery = {}): Promise<PageDto<SarListItem>> {
  const { data, error, response } = await apiClient.GET("/api/v1/sars", {
    params: {
      query: {
        status: query.status,
        typology: query.typology,
        accountNumber: query.accountNumber,
        pageable: { page: query.page ?? 0, size: query.size ?? 25 }
      }
    }
  });
  if (error || !data) {
    throw new ApiClientError(errorDetail(error, "Unable to load SARs"), responseStatus(response));
  }
  return {
    content: (data.content ?? []).map(toSarListItem),
    page: data.page ?? 0,
    size: data.size ?? 0,
    totalElements: data.totalElements ?? 0,
    totalPages: data.totalPages ?? 0,
    first: Boolean(data.first),
    last: Boolean(data.last)
  };
}

export async function fetchAccountTransactions(
  accountNumber: string,
  page = 0,
  size = 25
): Promise<PageDto<Transaction>> {
  const { data, error, response } = await apiClient.GET("/api/v1/accounts/{accountNumber}/transactions", {
    params: { path: { accountNumber }, query: { pageable: { page, size } } }
  });
  if (error || !data) {
    throw new ApiClientError(errorDetail(error, "Unable to load transactions"), responseStatus(response));
  }
  return {
    content: (data.content ?? []).map(toTransaction),
    page: data.page ?? 0,
    size: data.size ?? 0,
    totalElements: data.totalElements ?? 0,
    totalPages: data.totalPages ?? 0,
    first: Boolean(data.first),
    last: Boolean(data.last)
  };
}

export async function fetchRegulations(): Promise<RegulationDocument[]> {
  const { data, error, response } = await apiClient.GET("/api/v1/regulations");
  if (error || !data) {
    throw new ApiClientError(errorDetail(error, "Unable to load regulations"), responseStatus(response));
  }
  return data.map(toRegulation);
}

function responseStatus(response: unknown): number {
  return (response as { status?: number } | undefined)?.status ?? 500;
}

function errorDetail(error: unknown, fallback: string): string {
  return (error as ApiError | undefined)?.detail ?? fallback;
}

function toAlert(alert: ApiAlert): Alert {
  return {
    id: alert.id ?? 0,
    accountNumber: alert.accountNumber ?? "",
    ruleId: alert.ruleId ?? "",
    severity: alert.severity ?? "LOW",
    scoreContribution: alert.scoreContribution ?? 0,
    title: alert.title ?? "Detection alert",
    evidenceJson: alert.evidenceJson ?? "{}",
    typology: alert.typology ?? "",
    status: alert.status ?? "OPEN",
    createdAt: alert.createdAt ?? ""
  };
}

function toSarListItem(sar: ApiSarListItem): SarListItem {
  return {
    id: sar.id ?? 0,
    referenceNumber: sar.referenceNumber ?? "",
    accountNumber: sar.accountNumber ?? "",
    typology: sar.typology ?? "",
    riskScore: sar.riskScore ?? 0,
    status: sar.status ?? "",
    createdBy: sar.createdBy ?? "",
    createdAt: sar.createdAt ?? ""
  };
}

function toTransaction(transaction: ApiTransaction): Transaction {
  return {
    id: transaction.id ?? 0,
    fromAccount: transaction.fromAccount ?? "",
    toAccount: transaction.toAccount ?? "",
    amount: transaction.amount ?? 0,
    timestamp: transaction.timestamp ?? "",
    channel: transaction.channel ?? "",
    flagReason: transaction.flagReason ?? null
  };
}

function toRegulation(document: ApiRegulationDocument): RegulationDocument {
  return {
    chunkId: document.chunkId ?? "",
    source: document.source ?? "",
    section: document.section ?? "",
    version: document.version ?? "",
    effectiveDate: document.effectiveDate ?? "",
    title: document.title ?? "",
    content: document.content ?? ""
  };
}
